import { afterEach, describe, expect, it, mock } from "bun:test";
import { createPatcher, errorOf } from "@/server/utils/util.testHelpers";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ ProfileServices: Profile }, { ProfileRepository: Repo }, { ActivityHistoryRepository: Audit }, { MediaServices }, { MediaStorage }, { PROFILE_AVATAR_SIZE }, { prisma }] =
    await Promise.all([
        import("./profile.services"),
        import("./profile.repository"),
        import("../activity-history/activity-history.repository"),
        import("@/server/modules/media/media.services"),
        import("@/server/modules/media/media.storage"),
        import("@/server/modules/media/media.avatar"),
        import("@/server/config/config.db"),
    ]);

const USER = "11111111-1111-4111-8111-111111111111";
const ASSET = "66666666-6666-4666-8666-666666666666";
const OLD_ASSET = "77777777-7777-4777-8777-777777777777";
const actor = { userId: USER, locale: "en" as const, ipAddress: "127.0.0.1", userAgent: "test" };
const DB = { db: true };

const { patch, restore } = createPatcher();
afterEach(restore);

type Avatar = { avatarAsset: { id: string; storageKey: string } | null };
const row = (avatar: Partial<Avatar> | null = { avatarAsset: null }) => ({
    id: USER, email: "a@example.test", phone: "020", role: "USER", firstName: "Ana", lastName: "B",
    englishFirstName: null, englishLastName: null, nationality: null, ethnicGroup: null, religion: null,
    countryName: null, provinceName: null, districtName: null, villageName: null,
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    profile: avatar && { dateOfBirth: null, gender: null, bio: null, avatarAsset: null, ...avatar },
});

describe("profile avatar URL", () => {
    it("is the uploaded image at profile size", async () => {
        patch(MediaStorage, "imageUrl", (key: string, size: number) => `img:${key}:${size}`);
        patch(Repo, "findById", async () => row({ avatarAsset: { id: ASSET, storageKey: "k" } }) as never);
        patch(Repo, "findSecurity", async () => ({ activeSessions: 1, trustedDevices: 0, lastSignInAt: null }));
        expect((await Profile.get(actor)).profile.avatar).toBe(`img:k:${PROFILE_AVATAR_SIZE}`);
    });
});

describe("devices", () => {
    const DEVICE = "88888888-8888-4888-8888-888888888888";
    const CURRENT = "99999999-9999-4999-8999-999999999999";
    const CHROME_ON_MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";

    it("names each device and marks the one that asks", async () => {
        patch(prisma.userDevice, "findMany", async () => [
            { id: CURRENT, userAgent: CHROME_ON_MAC, lastUsedAt: new Date("2026-12-29T08:00:00.000Z") },
            { id: DEVICE, userAgent: null, lastUsedAt: null },
        ]);
        expect(await Profile.devices(actor, CURRENT)).toEqual([
            { id: CURRENT, browser: "Chrome", system: "Mac", lastUsedAt: "2026-12-29T08:00:00.000Z", isCurrent: true },
            { id: DEVICE, browser: null, system: null, lastUsedAt: null, isCurrent: false },
        ]);
    });

    it("sends no key, fingerprint, address or raw browser text, also when the row has them", async () => {
        patch(prisma.userDevice, "findMany", async () => [
            { id: DEVICE, userAgent: CHROME_ON_MAC, lastUsedAt: null, publicKey: "key", deviceFingerprint: "print", ipAddress: "127.0.0.1" },
        ]);
        const [device] = await Profile.devices(actor, CURRENT);
        expect(Object.keys(device!).sort()).toEqual(["browser", "id", "isCurrent", "lastUsedAt", "system"]);
    });

    it("asks only for trusted devices of this user that were not removed, with a maximum", async () => {
        const findMany = mock<(query: Record<string, unknown>) => Promise<unknown[]>>(async () => []);
        patch(prisma.userDevice, "findMany", findMany);
        expect(await Profile.devices(actor, CURRENT)).toEqual([]);
        expect(findMany.mock.calls[0]![0]).toMatchObject({
            where: { userId: USER, isTrusted: true, revokedAt: null },
            take: 50,
            select: { id: true, userAgent: true, lastUsedAt: true },
        });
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
    it("creates the profile row when missing", async () => {
        const upsert = mock<(args: Record<string, unknown>) => Promise<unknown>>(async () => ({ id: "p" }));
        await Repo.setAvatar(USER, ASSET, { userProfile: { upsert } } as never);
        expect(upsert.mock.calls[0]![0]).toEqual({
            where: { userId: USER },
            create: { userId: USER, avatarAssetId: ASSET },
            update: { avatarAssetId: ASSET },
            select: { id: true },
        });
    });
});
