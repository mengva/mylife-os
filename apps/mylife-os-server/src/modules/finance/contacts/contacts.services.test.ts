import { afterEach, describe, expect, it, mock } from "bun:test";
import { createPatcher, errorOf } from "@/server/utils/util.testHelpers";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [
    { FinanceContactsServices: Contacts },
    { FinanceContactsRepository: Repo },
    { MediaServices },
    { MediaStorage },
    { CONTACT_AVATAR_SIZE },
    { getFinanceContactsValidation },
] = await Promise.all([
    import("./contacts.services"),
    import("./contacts.repository"),
    import("@/server/modules/media/media.services"),
    import("@/server/modules/media/media.storage"),
    import("@/server/modules/media/media.avatar"),
    import("@workspace/shared/schema/finance"),
]);

const USER = "11111111-1111-4111-8111-111111111111";
const CONTACT = "22222222-2222-4222-8222-222222222222";
const OTHER = "33333333-3333-4333-8333-333333333333";
const ASSET = "66666666-6666-4666-8666-666666666666";
const OLD_ASSET = "77777777-7777-4777-8777-777777777777";
const actor = { userId: USER, locale: "en" as const };
const DB = { db: true };
const at = new Date("2026-12-01T00:00:00.000Z");

type Row = {
    id: string; name: string; nickname: string | null; phone: string | null; email: string | null; note: string | null;
    isActive: boolean; createdAt: Date; updatedAt: Date;
    avatarAsset: { id: string; storageKey: string } | null;
    _count: { debts: number };
};

const row = (extra: Partial<Row> = {}): Row => ({
    id: CONTACT, name: "Noy", nickname: null, phone: null, email: null, note: null, isActive: true,
    createdAt: at, updatedAt: at, avatarAsset: null, _count: { debts: 2 },
    ...extra,
});

const uniqueViolation = () => Object.assign(new Error("Unique constraint failed"), { code: "P2002" });

const { patch, restore } = createPatcher();
afterEach(restore);

describe("shared contact rules", () => {
    const create = getFinanceContactsValidation("en").zodValidationCreateContact;
    const createLo = getFinanceContactsValidation("lo").zodValidationCreateContact;
    const messages = (input: unknown, schema = create) => {
        const result = schema.safeParse(input);
        return result.success ? [] : result.error.issues.map((issue) => issue.message);
    };

    it("needs a name and accepts blank optional fields", () => {
        expect(messages({ name: "" })).toEqual(["Name is required"]);
        expect(create.parse({ name: " Noy ", phone: "", email: "  ", nickname: "" })).toEqual({
            name: "Noy", phone: "", email: "", nickname: "",
        });
    });

    it("saves a Lao mobile number in one form and checks the email", () => {
        expect(create.parse({ name: "Noy", phone: "020 1234 5678", email: "noy@example.com" })).toMatchObject({
            phone: "+8562012345678", email: "noy@example.com",
        });
    });

    it("shows the auth message for a wrong phone or email, in the user's language", () => {
        expect(messages({ name: "Noy", phone: "abc" })[0]).toContain("valid Lao mobile number");
        expect(messages({ name: "Noy", email: "nope" })).toEqual(["Invalid email format"]);
        expect(messages({ name: "Noy", email: "nope" }, createLo)).toEqual(["ຮູບແບບອີເມວບໍ່ຖືກຕ້ອງ"]);
        expect(messages({ name: "Noy", email: `${"a".repeat(250)}@x.com` })).toEqual(["Email is too long"]);
    });

    it("refuses HTML in the name and unknown keys on update", () => {
        expect(messages({ name: "<b>Noy</b>" }).length).toBeGreaterThan(0);
        const update = getFinanceContactsValidation("en").zodValidationUpdateContact;
        expect(update.safeParse({ contactId: CONTACT, userId: OTHER }).success).toBe(false);
    });
});

describe("list and get", () => {
    it("pages the caller's contacts and sizes the photo", async () => {
        const findPage = mock<(...args: unknown[]) => Promise<[Row[], number]>>(async () => [
            [row({ avatarAsset: { id: ASSET, storageKey: "k" } })], 41,
        ]);
        patch(Repo, "findPage", findPage);
        patch(MediaStorage, "imageUrl", (key: string, size: number) => `img:${key}:${size}`);

        const result = await Contacts.list(actor, { search: "no", includeInactive: true, page: 3, limit: 20 });
        expect(findPage.mock.calls[0]).toEqual([USER, { search: "no", includeInactive: true }, 40, 20] as never);
        expect(result).toMatchObject({ total: 41, page: 3, limit: 20 });
        expect(result.items[0]).toMatchObject({
            id: CONTACT, avatar: { assetId: ASSET, url: `img:k:${CONTACT_AVATAR_SIZE}` }, debtCount: 2, createdAt: at.toISOString(),
        });
    });

    it("says not found for a contact that is not the caller's", async () => {
        patch(Repo, "findById", async () => null);
        expect(await errorOf(Contacts.get(actor, { contactId: CONTACT }))).toMatchObject({ code: "NOT_FOUND", message: "Contact was not found." });
    });
});

describe("create", () => {
    it("saves blank optional fields as null", async () => {
        patch(Repo, "findByName", async () => null);
        const create = mock<(...args: unknown[]) => Promise<Row>>(async () => row());
        patch(Repo, "create", create);
        await Contacts.create(actor, { name: "Noy", nickname: "", phone: "+8562012345678", email: "  ", note: "Friend" });
        expect(create.mock.calls[0]).toEqual([USER, { name: "Noy", nickname: null, phone: "+8562012345678", email: null, note: "Friend" }] as never);
    });

    it("refuses a name the caller already uses, also when two saves race", async () => {
        patch(Repo, "findByName", async () => ({ id: OTHER }));
        expect(await errorOf(Contacts.create(actor, { name: "noy" }))).toMatchObject({ code: "CONFLICT" });

        patch(Repo, "findByName", async () => null);
        patch(Repo, "create", async () => { throw uniqueViolation(); });
        expect(await errorOf(Contacts.create(actor, { name: "Noy" }))).toMatchObject({
            code: "CONFLICT", message: "You already have a contact with this name.",
        });
    });
});

describe("update", () => {
    it("changes only the fields sent; an empty string clears one; isActive archives", async () => {
        patch(Repo, "findById", async () => row({ phone: "+8562012345678" }));
        const update = mock<(...args: unknown[]) => Promise<Row>>(async () => row());
        patch(Repo, "update", update);
        await Contacts.update(actor, { contactId: CONTACT, phone: "", isActive: false });
        expect(update.mock.calls[0]).toEqual([CONTACT, {
            name: undefined, nickname: undefined, phone: null, email: undefined, note: undefined, isActive: false,
        }] as never);
    });

    it("checks the name only when it changes, leaving this contact out", async () => {
        patch(Repo, "findById", async () => row());
        patch(Repo, "update", async () => row());
        const findByName = mock<(...args: unknown[]) => Promise<{ id: string } | null>>(async () => null);
        patch(Repo, "findByName", findByName);
        await Contacts.update(actor, { contactId: CONTACT, name: "Noy" });
        expect(findByName).not.toHaveBeenCalled();
        await Contacts.update(actor, { contactId: CONTACT, name: "Noy K." });
        expect(findByName.mock.calls[0]).toEqual([USER, "Noy K.", CONTACT] as never);

        findByName.mockImplementation(async () => ({ id: OTHER }));
        expect((await errorOf(Contacts.update(actor, { contactId: CONTACT, name: "Kham" })))?.code).toBe("CONFLICT");
    });

    it("says not found for another user's contact", async () => {
        patch(Repo, "findById", async () => null);
        const update = mock(async () => row());
        patch(Repo, "update", update);
        expect((await errorOf(Contacts.update(actor, { contactId: CONTACT, name: "X" })))?.code).toBe("NOT_FOUND");
        expect(update).not.toHaveBeenCalled();
    });
});

describe("remove", () => {
    const removing = (current: Row | null) => {
        patch(Repo, "transaction", async (handler: (db: unknown) => unknown) => handler(DB));
        patch(Repo, "findById", async () => current);
        const release = mock<(ids: string[], db?: unknown) => Promise<void>>(async () => undefined);
        const remove = mock<(id: string, db?: unknown) => Promise<{ id: string }>>(async (id) => ({ id }));
        patch(MediaServices, "release", release);
        patch(Repo, "delete", remove);
        return { release, remove };
    };

    it("deletes the contact for good and releases its photo in the same transaction", async () => {
        const { release, remove } = removing(row({ avatarAsset: { id: OLD_ASSET, storageKey: "k" } }));
        expect(await Contacts.remove(actor, { contactId: CONTACT })).toEqual({ id: CONTACT });
        expect(release.mock.calls[0]).toEqual([[OLD_ASSET], DB] as never);
        expect(remove.mock.calls[0]).toEqual([CONTACT, DB] as never);
    });

    it("releases nothing for a contact without a photo, and refuses another user's contact", async () => {
        const { release } = removing(row());
        await Contacts.remove(actor, { contactId: CONTACT });
        expect(release).not.toHaveBeenCalled();

        const second = removing(null);
        expect((await errorOf(Contacts.remove(actor, { contactId: CONTACT })))?.code).toBe("NOT_FOUND");
        expect(second.remove).not.toHaveBeenCalled();
    });
});

describe("setAvatar", () => {
    const photos = (current: Row | null = row()) => {
        const order: string[] = [];
        const transaction = mock(async (handler: (db: unknown) => unknown) => {
            order.push("transaction");
            return handler(DB);
        });
        patch(Repo, "transaction", transaction);
        patch(Repo, "findById", async () => current);
        const verifyUpload = mock<(...args: unknown[]) => Promise<unknown>>(async () => {
            order.push("verify");
            return { format: "jpg", sizeBytes: 1000, width: 10, height: 10 };
        });
        const markReady = mock<(id: string, data: unknown, db?: unknown) => Promise<void>>(async () => undefined);
        const release = mock<(ids: string[], db?: unknown) => Promise<void>>(async () => undefined);
        const setAvatar = mock<(id: string, assetId: string | null, db?: unknown) => Promise<Row>>(async () => row());
        patch(MediaServices, "verifyUpload", verifyUpload);
        patch(MediaServices, "markReady", markReady);
        patch(MediaServices, "release", release);
        patch(Repo, "setAvatar", setAvatar);
        return { order, verifyUpload, markReady, release, setAvatar, transaction };
    };

    it("checks the upload with storage before the transaction, then saves it and links it", async () => {
        const { order, verifyUpload, markReady, setAvatar, release } = photos();
        await Contacts.setAvatar(actor, { contactId: CONTACT, assetId: ASSET });
        expect(order).toEqual(["verify", "transaction"]);
        expect(verifyUpload.mock.calls[0]).toEqual([actor, ASSET, "CONTACT_AVATAR", { contactId: CONTACT }] as never);
        expect(markReady.mock.calls[0]).toEqual([ASSET, { format: "jpg", sizeBytes: 1000, width: 10, height: 10 }, DB] as never);
        expect(setAvatar.mock.calls[0]).toEqual([CONTACT, ASSET, DB] as never);
        expect(release).not.toHaveBeenCalled();
    });

    it("releases the previous photo when it is replaced or removed", async () => {
        const replaced = photos(row({ avatarAsset: { id: OLD_ASSET, storageKey: "k" } }));
        await Contacts.setAvatar(actor, { contactId: CONTACT, assetId: ASSET });
        expect(replaced.release.mock.calls[0]).toEqual([[OLD_ASSET], DB] as never);

        const removed = photos(row({ avatarAsset: { id: OLD_ASSET, storageKey: "k" } }));
        await Contacts.setAvatar(actor, { contactId: CONTACT, assetId: null });
        expect(removed.verifyUpload).not.toHaveBeenCalled();
        expect(removed.release.mock.calls[0]).toEqual([[OLD_ASSET], DB] as never);
        expect(removed.setAvatar.mock.calls[0]).toEqual([CONTACT, null, DB] as never);
    });

    it("does nothing when the photo is already that image", async () => {
        const { verifyUpload, transaction } = photos(row({ avatarAsset: { id: ASSET, storageKey: "k" } }));
        await Contacts.setAvatar(actor, { contactId: CONTACT, assetId: ASSET });
        expect(verifyUpload).not.toHaveBeenCalled();
        expect(transaction).not.toHaveBeenCalled();
    });

    it("refuses another user's contact before touching the upload, and links nothing when the upload is refused", async () => {
        const missing = photos(null);
        expect((await errorOf(Contacts.setAvatar(actor, { contactId: CONTACT, assetId: ASSET })))?.code).toBe("NOT_FOUND");
        expect(missing.verifyUpload).not.toHaveBeenCalled();

        const refused = photos();
        refused.verifyUpload.mockImplementation(async () => {
            throw Object.assign(new Error("The uploaded file is not an accepted image or is too large."), { code: "BAD_REQUEST" });
        });
        expect((await errorOf(Contacts.setAvatar(actor, { contactId: CONTACT, assetId: ASSET })))?.code).toBe("BAD_REQUEST");
        expect(refused.setAvatar).not.toHaveBeenCalled();
    });
});
