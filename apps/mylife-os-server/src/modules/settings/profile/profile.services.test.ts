import { afterEach, describe, expect, it, mock } from "bun:test";
import { createPatcher, errorOf } from "@/server/utils/util.testHelpers";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ ProfileServices: Profile }, { ProfileRepository: Repo }, { ActivityHistoryRepository: Audit }, { MediaServices }, { MediaStorage }, { PROFILE_AVATAR_SIZE }] =
    await Promise.all([
        import("./profile.services"),
        import("./profile.repository"),
        import("../activity-history/activity-history.repository"),
        import("@/server/modules/media/media.services"),
        import("@/server/modules/media/media.storage"),
        import("@/server/modules/media/media.avatar"),
    ]);

const USER = "11111111-1111-4111-8111-111111111111";
const ASSET = "66666666-6666-4666-8666-666666666666";
const OLD_ASSET = "77777777-7777-4777-8777-777777777777";
const actor = { userId: USER, locale: "en" as const, ipAddress: "127.0.0.1", userAgent: "test" };
const DB = { db: true };

const { patch, restore } = createPatcher();
afterEach(restore);

type Avatar = { avatar: string | null; avatarAsset: { id: string; storageKey: string } | null };
const row = (avatar: Partial<Avatar> | null = { avatar: null, avatarAsset: null }) => ({
    id: USER, email: "a@example.test", phone: "020", role: "USER", firstName: "Ana", lastName: "B",
    englishFirstName: null, englishLastName: null, nationality: null, ethnicGroup: null, religion: null,
    countryName: null, provinceName: null, districtName: null, villageName: null,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    profile: avatar && { dateOfBirth: null, gender: null, bio: null, avatar: null, avatarAsset: null, ...avatar },
});

describe("profile avatar URL", () => {
    it("is the uploaded image at profile size", async () => {
        patch(MediaStorage, "imageUrl", (key: string, size: number) => `img:${key}:${size}`);
        patch(Repo, "findById", async () => row({ avatarAsset: { id: ASSET, storageKey: "k" } }) as never);
        patch(Repo, "findSecurity", async () => ({ activeSessions: 1, trustedDevices: 0, lastSignInAt: null }));
        expect((await Profile.get(actor)).profile.avatar).toBe(`img:k:${PROFILE_AVATAR_SIZE}`);
    });
});

describe("setAvatar", () => {
    const sets = (current: ReturnType<typeof row> | null = row()) => {
        const order: string[] = [];
        patch(Repo, "transaction", (async (handler: (db: unknown) => unknown) => {
            order.push("transaction");
            return handler(DB);
        }) as never);
        patch(Repo, "findById", async () => current as never);
        const verifyUpload = mock<(...args: unknown[]) => Promise<unknown>>(async () => {
            order.push("verify");
            return { format: "png", sizeBytes: 100, width: 10, height: 10 };
        });
        const markReady = mock<(id: string, data: unknown, db?: unknown) => Promise<void>>(async () => undefined);
        const release = mock<(ids: string[], db?: unknown) => Promise<void>>(async () => undefined);
        const setAvatar = mock<(userId: string, assetId: string | null, db?: unknown) => Promise<{ id: string }>>(async () => ({ id: "p" }));
        const audit = mock<(data: Record<string, unknown>, db?: unknown) => Promise<{ id: string }>>(async () => ({ id: "log" }));
        patch(MediaServices, "verifyUpload", verifyUpload);
        patch(MediaServices, "markReady", markReady);
        patch(MediaServices, "release", release);
        patch(Repo, "setAvatar", setAvatar);
        patch(Audit, "create", audit);
        return { order, verifyUpload, markReady, release, setAvatar, audit };
    };

    it("checks the upload with storage first, then saves, links and records it in one transaction", async () => {
        const { order, verifyUpload, markReady, setAvatar, release, audit } = sets();
        await Profile.setAvatar(actor, { assetId: ASSET });
        expect(order).toEqual(["verify", "transaction"]);
        expect(verifyUpload.mock.calls[0]).toEqual([actor, ASSET, "PROFILE_AVATAR", { avatarOfUserId: USER }] as never);
        expect(markReady.mock.calls[0]).toEqual([ASSET, { format: "png", sizeBytes: 100, width: 10, height: 10 }, DB] as never);
        expect(setAvatar.mock.calls[0]).toEqual([USER, ASSET, DB] as never);
        expect(release).not.toHaveBeenCalled();
        expect(audit.mock.calls[0]![0]).toMatchObject({
            userId: USER, action: "UPDATE", entity: "profile", changedFields: ["avatar"],
            oldData: { avatar: null }, newData: { avatar: ASSET }, description: "Changed profile photo", ipAddress: "127.0.0.1",
        });
        expect(audit.mock.calls[0]![1]).toBe(DB as never);
    });

    it("works for a user without a profile row yet", async () => {
        const { setAvatar } = sets(row(null));
        await Profile.setAvatar(actor, { assetId: ASSET });
        expect(setAvatar.mock.calls[0]).toEqual([USER, ASSET, DB] as never);
    });

    it("releases the previous image when it is replaced", async () => {
        const { release, audit } = sets(row({ avatarAsset: { id: OLD_ASSET, storageKey: "k" } }));
        await Profile.setAvatar(actor, { assetId: ASSET });
        expect(release.mock.calls[0]).toEqual([[OLD_ASSET], DB] as never);
        expect(audit.mock.calls[0]![0]).toMatchObject({ oldData: { avatar: OLD_ASSET }, newData: { avatar: ASSET } });
    });

    it("removes the avatar with null, without asking storage", async () => {
        const { verifyUpload, release, setAvatar, audit } = sets(row({ avatarAsset: { id: OLD_ASSET, storageKey: "k" } }));
        await Profile.setAvatar(actor, { assetId: null });
        expect(verifyUpload).not.toHaveBeenCalled();
        expect(release.mock.calls[0]).toEqual([[OLD_ASSET], DB] as never);
        expect(setAvatar.mock.calls[0]).toEqual([USER, null, DB] as never);
        expect(audit.mock.calls[0]![0]).toMatchObject({ description: "Removed profile photo" });
    });

    it("also clears a legacy avatar URL on remove", async () => {
        const { setAvatar } = sets(row({ avatar: "https://old.example/a.png" }));
        await Profile.setAvatar(actor, { assetId: null });
        expect(setAvatar.mock.calls[0]).toEqual([USER, null, DB] as never);
    });

    it("does nothing when nothing would change", async () => {
        for (const current of [row({ avatarAsset: { id: ASSET, storageKey: "k" } }), row()]) {
            const { verifyUpload, order, audit } = sets(current);
            await Profile.setAvatar(actor, { assetId: current.profile?.avatarAsset ? ASSET : null });
            expect(verifyUpload).not.toHaveBeenCalled();
            expect(order).toEqual([]);
            expect(audit).not.toHaveBeenCalled();
        }
    });

    it("refuses a deleted account before touching the upload", async () => {
        const { verifyUpload } = sets(null);
        expect((await errorOf(Profile.setAvatar(actor, { assetId: ASSET })))?.code).toBe("NOT_FOUND");
        expect(verifyUpload).not.toHaveBeenCalled();
    });

    it("links nothing when the upload is refused", async () => {
        const { verifyUpload, setAvatar, audit } = sets();
        verifyUpload.mockImplementation(async () => {
            throw Object.assign(new Error("refused"), { code: "BAD_REQUEST" });
        });
        expect((await errorOf(Profile.setAvatar(actor, { assetId: ASSET })))?.code).toBe("BAD_REQUEST");
        expect(setAvatar).not.toHaveBeenCalled();
        expect(audit).not.toHaveBeenCalled();
    });
});

describe("ProfileRepository.setAvatar", () => {
    it("creates the profile row when missing and clears the legacy URL on update", async () => {
        const upsert = mock<(args: Record<string, unknown>) => Promise<unknown>>(async () => ({ id: "p" }));
        await Repo.setAvatar(USER, ASSET, { userProfile: { upsert } } as never);
        expect(upsert.mock.calls[0]![0]).toEqual({
            where: { userId: USER },
            create: { userId: USER, avatarAssetId: ASSET },
            update: { avatarAssetId: ASSET, avatar: null },
            select: { id: true },
        });
    });
});
