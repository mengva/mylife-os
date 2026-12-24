import type {
    ZodValidationCreateContact,
    ZodValidationDeleteContact,
    ZodValidationGetContact,
    ZodValidationListContacts,
    ZodValidationSetContactAvatar,
    ZodValidationUpdateContact,
} from "@workspace/shared/schema/finance";
import { MediaServices } from "@/server/modules/media/media.services";
import { MediaStorage } from "@/server/modules/media/media.storage";
import { CONTACT_AVATAR_SIZE } from "@/server/modules/media/media.avatar";
import { emptyToNull, financeError, type FinanceActor } from "../finance.utils";
import { FinanceContactsRepository as Repo, type ContactRow } from "./contacts.repository";
import type { ContactDto, ContactListDto } from "./contacts.type";

/** Prisma unique violation: here only (user_id, name), when two saves race. */
const isUniqueViolation = (error: unknown): boolean =>
    typeof error === "object" && error !== null && (error as { code?: string }).code === "P2002";

const toContactDto = (row: ContactRow): ContactDto => ({
    id: row.id,
    name: row.name,
    nickname: row.nickname,
    phone: row.phone,
    email: row.email,
    note: row.note,
    isActive: row.isActive,
    avatar: row.avatarAsset
        ? { assetId: row.avatarAsset.id, url: MediaStorage.imageUrl(row.avatarAsset.storageKey, CONTACT_AVATAR_SIZE) }
        : null,
    debtCount: row._count.debts,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
});

export class FinanceContactsServices {
    static async list(actor: FinanceActor, input: ZodValidationListContacts): Promise<ContactListDto> {
        const [rows, total] = await Repo.findPage(
            actor.userId,
            { search: input.search, includeInactive: input.includeInactive },
            (input.page - 1) * input.limit,
            input.limit
        );
        return { items: rows.map(toContactDto), total, page: input.page, limit: input.limit };
    }

    static async get(actor: FinanceActor, input: ZodValidationGetContact): Promise<ContactDto> {
        const row = await Repo.findById(actor.userId, input.contactId);
        if (!row) return financeError(actor, "contactNotFound", "NOT_FOUND");
        return toContactDto(row);
    }

    static async create(actor: FinanceActor, input: ZodValidationCreateContact): Promise<ContactDto> {
        if (await Repo.findByName(actor.userId, input.name)) return financeError(actor, "contactNameTaken", "CONFLICT");
        try {
            const row = await Repo.create(actor.userId, {
                name: input.name,
                nickname: emptyToNull(input.nickname) ?? null,
                phone: emptyToNull(input.phone) ?? null,
                email: emptyToNull(input.email) ?? null,
                note: emptyToNull(input.note) ?? null,
            });
            return toContactDto(row);
        } catch (error) {
            if (isUniqueViolation(error)) return financeError(actor, "contactNameTaken", "CONFLICT");
            throw error;
        }
    }

    /** Fields left out stay as they are; isActive archives or restores the contact. */
    static async update(actor: FinanceActor, input: ZodValidationUpdateContact): Promise<ContactDto> {
        const current = await Repo.findById(actor.userId, input.contactId);
        if (!current) return financeError(actor, "contactNotFound", "NOT_FOUND");
        if (input.name !== undefined && input.name !== current.name && (await Repo.findByName(actor.userId, input.name, current.id))) {
            return financeError(actor, "contactNameTaken", "CONFLICT");
        }
        try {
            const row = await Repo.update(current.id, {
                name: input.name,
                nickname: emptyToNull(input.nickname),
                phone: emptyToNull(input.phone),
                email: emptyToNull(input.email),
                note: emptyToNull(input.note),
                isActive: input.isActive,
            });
            return toContactDto(row);
        } catch (error) {
            if (isUniqueViolation(error)) return financeError(actor, "contactNameTaken", "CONFLICT");
            throw error;
        }
    }

    /**
     * Deletes the contact for good (no trash). Its debts stay, with the person's name; the
     * photo is released for the media clean-up.
     */
    static remove(actor: FinanceActor, input: ZodValidationDeleteContact): Promise<{ id: string }> {
        return Repo.transaction(async (db) => {
            const current = await Repo.findById(actor.userId, input.contactId, db);
            if (!current) return financeError(actor, "contactNotFound", "NOT_FOUND");
            if (current.avatarAsset) await MediaServices.release([current.avatarAsset.id], db);
            return Repo.delete(current.id, db);
        });
    }

    /**
     * Sets the photo to an image uploaded for CONTACT_AVATAR (checked with storage first), or
     * removes it with null. The previous photo is released for the media clean-up.
     */
    static async setAvatar(actor: FinanceActor, input: ZodValidationSetContactAvatar): Promise<ContactDto> {
        const contact = await Repo.findById(actor.userId, input.contactId);
        if (!contact) return financeError(actor, "contactNotFound", "NOT_FOUND");
        if ((contact.avatarAsset?.id ?? null) === input.assetId) return toContactDto(contact);

        // Network call to storage: done before the transaction, so no row stays locked meanwhile.
        const ready = input.assetId
            ? await MediaServices.verifyUpload(actor, input.assetId, "CONTACT_AVATAR", { contactId: contact.id })
            : null;

        return Repo.transaction(async (db) => {
            const current = await Repo.findById(actor.userId, input.contactId, db);
            if (!current) return financeError(actor, "contactNotFound", "NOT_FOUND");
            if (input.assetId) await MediaServices.markReady(input.assetId, ready, db);
            if (current.avatarAsset && current.avatarAsset.id !== input.assetId) {
                await MediaServices.release([current.avatarAsset.id], db);
            }
            return toContactDto(await Repo.setAvatar(current.id, input.assetId, db));
        });
    }
}
