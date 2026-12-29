import type { ZodValidationSetAvatar, ZodValidationUpdateProfile } from "@workspace/shared/schema/settings";
import { PROFILE_AVATAR_SIZE, toAvatarUrl } from "@/server/modules/media/media.avatar";
import { MediaServices } from "@/server/modules/media/media.services";
import { describeUserAgent } from "@/server/utils/util.userAgent";
import { getSettingsMessage } from "@/server/locales/settings/locale.settings";
import { ActivityHistoryRepository } from "../activity-history/activity-history.repository";
import {
    dateOnlyToDate,
    diffRecords,
    emptyToNull,
    settingsError,
    toOptionalDateOnly,
    type SettingsActor,
} from "../settings.utils";
import { ProfileRepository as Repo, type ProfileRow } from "./profile.repository";
import type { ProfileDeviceDto, ProfileDto, ProfileOverviewDto } from "./profile.type";

export const toProfileDto = (row: ProfileRow): ProfileDto => ({
    id: row.id,
    email: row.email,
    phone: row.phone,
    role: row.role,
    firstName: row.firstName,
    lastName: row.lastName,
    englishFirstName: row.englishFirstName,
    englishLastName: row.englishLastName,
    nationality: row.nationality,
    ethnicGroup: row.ethnicGroup,
    religion: row.religion,
    countryName: row.countryName,
    provinceName: row.provinceName,
    districtName: row.districtName,
    villageName: row.villageName,
    dateOfBirth: toOptionalDateOnly(row.profile?.dateOfBirth),
    gender: row.profile?.gender ?? null,
    bio: row.profile?.bio ?? null,
    avatar: toAvatarUrl(row.profile, PROFILE_AVATAR_SIZE),
    memberSince: row.createdAt.toISOString(),
});

/** The editable part of a profile, in API form (used for the audit diff). */
const editableFields = (profile: ProfileDto) => ({
    firstName: profile.firstName,
    lastName: profile.lastName,
    englishFirstName: profile.englishFirstName,
    englishLastName: profile.englishLastName,
    nationality: profile.nationality,
    ethnicGroup: profile.ethnicGroup,
    religion: profile.religion,
    countryName: profile.countryName,
    provinceName: profile.provinceName,
    districtName: profile.districtName,
    villageName: profile.villageName,
    dateOfBirth: profile.dateOfBirth,
    gender: profile.gender,
    bio: profile.bio,
});

export class ProfileServices {
    static async get(actor: SettingsActor): Promise<ProfileOverviewDto> {
        const [row, security] = await Promise.all([Repo.findById(actor.userId), Repo.findSecurity(actor.userId)]);
        if (!row) return settingsError(actor, "profileNotFound", "NOT_FOUND");
        return {
            profile: toProfileDto(row),
            security: { ...security, lastSignInAt: security.lastSignInAt?.toISOString() ?? null },
        };
    }

    /** The user's trusted devices. Removing one is `auth.revokeDevice`. */
    static async devices(actor: SettingsActor, currentDeviceId: string | undefined): Promise<ProfileDeviceDto[]> {
        const rows = await Repo.findTrustedDevices(actor.userId);
        return rows.map((row) => ({
            id: row.id,
            ...describeUserAgent(row.userAgent),
            lastUsedAt: row.lastUsedAt?.toISOString() ?? null,
            isCurrent: row.id === currentDeviceId,
        }));
    }

    /** Saves the user and profile rows and the audit entry in one transaction. */
    static async update(actor: SettingsActor, input: ZodValidationUpdateProfile): Promise<ProfileDto> {
        return Repo.transaction(async (db) => {
            const current = await Repo.findById(actor.userId, db);
            if (!current) return settingsError(actor, "profileNotFound", "NOT_FOUND");

            const dateOfBirth = emptyToNull(input.dateOfBirth);
            await Repo.updateUser(
                actor.userId,
                {
                    firstName: input.firstName,
                    lastName: input.lastName,
                    englishFirstName: emptyToNull(input.englishFirstName),
                    englishLastName: emptyToNull(input.englishLastName),
                    nationality: emptyToNull(input.nationality),
                    ethnicGroup: emptyToNull(input.ethnicGroup),
                    religion: emptyToNull(input.religion),
                    countryName: emptyToNull(input.countryName),
                    provinceName: emptyToNull(input.provinceName),
                    districtName: emptyToNull(input.districtName),
                    villageName: emptyToNull(input.villageName),
                },
                db
            );
            await Repo.upsertDetails(
                actor.userId,
                {
                    dateOfBirth: dateOfBirth ? dateOnlyToDate(dateOfBirth) : null,
                    gender: input.gender ?? null,
                    bio: emptyToNull(input.bio),
                },
                db
            );

            const updated = await Repo.findById(actor.userId, db);
            if (!updated) return settingsError(actor, "profileNotFound", "NOT_FOUND");
            const before = toProfileDto(current);
            const after = toProfileDto(updated);

            const diff = diffRecords(editableFields(before), editableFields(after));
            if (diff.changedFields.length > 0) {
                await ActivityHistoryRepository.create(
                    {
                        userId: actor.userId,
                        action: "UPDATE",
                        entity: "profile",
                        entityId: actor.userId,
                        ...diff,
                        description: getSettingsMessage(actor.locale, "auditProfileUpdated"),
                        ipAddress: actor.ipAddress,
                        userAgent: actor.userAgent,
                    },
                    db
                );
            }
            return after;
        });
    }

    /**
     * Sets the avatar to an image uploaded for PROFILE_AVATAR (checked with storage first),
     * or removes it with null. The previous image is released for the media clean-up.
     */
    static async setAvatar(actor: SettingsActor, input: ZodValidationSetAvatar): Promise<ProfileDto> {
        const row = await Repo.findById(actor.userId);
        if (!row) return settingsError(actor, "profileNotFound", "NOT_FOUND");
        if ((row.profile?.avatarAsset?.id ?? null) === input.assetId) {
            return toProfileDto(row);
        }

        // Network call to storage: done before the transaction, so no row stays locked meanwhile.
        const ready = input.assetId
            ? await MediaServices.verifyUpload(actor, input.assetId, "PROFILE_AVATAR", { avatarOfUserId: actor.userId })
            : null;

        return Repo.transaction(async (db) => {
            const current = await Repo.findById(actor.userId, db);
            if (!current) return settingsError(actor, "profileNotFound", "NOT_FOUND");
            const previousId = current.profile?.avatarAsset?.id ?? null;

            if (input.assetId) await MediaServices.markReady(input.assetId, ready, db);
            if (previousId && previousId !== input.assetId) await MediaServices.release([previousId], db);
            await Repo.setAvatar(actor.userId, input.assetId, db);

            // Asset ids, not URLs: URLs change with the storage settings.
            await ActivityHistoryRepository.create(
                {
                    userId: actor.userId,
                    action: "UPDATE",
                    entity: "profile",
                    entityId: actor.userId,
                    changedFields: ["avatar"],
                    oldData: { avatar: previousId },
                    newData: { avatar: input.assetId },
                    description: getSettingsMessage(actor.locale, input.assetId ? "auditAvatarUpdated" : "auditAvatarRemoved"),
                    ipAddress: actor.ipAddress,
                    userAgent: actor.userAgent,
                },
                db
            );

            const updated = await Repo.findById(actor.userId, db);
            if (!updated) return settingsError(actor, "profileNotFound", "NOT_FOUND");
            return toProfileDto(updated);
        });
    }
}
