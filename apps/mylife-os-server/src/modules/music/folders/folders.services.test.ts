import { afterEach, describe, expect, it, mock } from "bun:test";
import { createPatcher, errorOf } from "@/server/utils/util.testHelpers";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ MusicFoldersServices: Folders }, { MusicFoldersRepository: Repo }, { prisma }] = await Promise.all([
    import("./folders.services"),
    import("./folders.repository"),
    import("@/server/config/config.db"),
]);

const { patch, restore } = createPatcher();
afterEach(restore);

const actor = { userId: "u", locale: "en" as const };
const row = (id: string, name: string, songs = 0) => ({ id, name, _count: { songs } });
const uniqueViolation = async () => {
    throw Object.assign(new Error("Unique constraint failed"), { code: "P2002" });
};

/** The caller's folder "f" named "Pop" with 3 songs; `taken` is the folder that has the wanted name. */
const stub = ({ taken = null as { id: string } | null, own = true } = {}) => {
    const create = mock(async (_userId: string, name: string) => row("new", name));
    const rename = mock(async () => ({ count: 1 }));
    const findById = mock(async () => (own ? row("f", "Pop", 3) : null));
    const findByName = mock(async () => taken);
    patch(Repo, "create", create);
    patch(Repo, "rename", rename);
    patch(Repo, "findById", findById);
    patch(Repo, "findByName", findByName);
    return { create, rename, findById, findByName };
};

describe("list", () => {
    it("gives the caller's folders with how many songs are in each", async () => {
        const findAll = mock(async () => [row("a", "Ballad", 2), row("b", "Pop")]);
        patch(Repo, "findAll", findAll);
        expect(await Folders.list(actor)).toEqual([{ id: "a", name: "Ballad", songCount: 2 }, { id: "b", name: "Pop", songCount: 0 }]);
        expect(findAll.mock.calls[0] as unknown).toEqual(["u"]);
    });
});

describe("create", () => {
    it("makes an empty folder for the caller", async () => {
        const { create, findByName } = stub();
        expect(await Folders.create(actor, { name: "Pop" })).toEqual({ id: "new", name: "Pop", songCount: 0 });
        expect(findByName.mock.calls[0] as unknown).toEqual(["u", "Pop"]);
        expect(create.mock.calls[0]).toEqual(["u", "Pop"]);
    });

    it("refuses a name the caller already has, in their language", async () => {
        const { create } = stub({ taken: { id: "f" } });
        expect(await errorOf(Folders.create({ ...actor, locale: "lo" as never }, { name: "pop" }))).toMatchObject({
            code: "CONFLICT", message: "ມີໂຟນເດີຊື່ນີ້ແລ້ວ.",
        });
        expect(create).not.toHaveBeenCalled();
    });

    it("refuses the name also when it was saved at the same moment", async () => {
        stub();
        patch(Repo, "create", uniqueViolation);
        expect(await errorOf(Folders.create(actor, { name: "Pop" }))).toMatchObject({ code: "CONFLICT" });
    });
});

describe("rename", () => {
    it("changes the name and keeps the songs", async () => {
        const { rename, findById } = stub();
        expect(await Folders.update(actor, { id: "f", name: "Pop hits" })).toEqual({ id: "f", name: "Pop hits", songCount: 3 });
        expect(findById.mock.calls[0] as unknown).toEqual(["u", "f"]);
        expect(rename.mock.calls[0] as unknown).toEqual(["u", "f", "Pop hits"]);
    });

    it("lets a folder keep its own name in other letters, but not take the one of another", async () => {
        const { rename } = stub({ taken: { id: "f" } });
        expect(await Folders.update(actor, { id: "f", name: "POP" })).toMatchObject({ name: "POP" });
        expect(rename).toHaveBeenCalledTimes(1);

        const other = stub({ taken: { id: "other" } });
        expect(await errorOf(Folders.update(actor, { id: "f", name: "Ballad" }))).toMatchObject({ code: "CONFLICT" });
        expect(other.rename).not.toHaveBeenCalled();
    });

    it("refuses the name also when it was saved at the same moment", async () => {
        stub();
        patch(Repo, "rename", uniqueViolation);
        expect(await errorOf(Folders.update(actor, { id: "f", name: "Ballad" }))).toMatchObject({ code: "CONFLICT" });
    });

    it("answers NOT_FOUND for a folder that is missing, someone else's, or deleted meanwhile", async () => {
        const { rename } = stub({ own: false });
        expect(await errorOf(Folders.update(actor, { id: "f", name: "x" }))).toMatchObject({ code: "NOT_FOUND", message: "Folder was not found." });
        expect(rename).not.toHaveBeenCalled();

        stub();
        patch(Repo, "rename", async () => ({ count: 0 }));
        expect(await errorOf(Folders.update(actor, { id: "f", name: "x" }))).toMatchObject({ code: "NOT_FOUND" });
    });
});

describe("remove", () => {
    it("deletes the caller's folder, and answers NOT_FOUND for any other", async () => {
        const remove = mock(async () => ({ count: 1 }));
        patch(Repo, "delete", remove);
        expect(await Folders.remove(actor, "f")).toEqual({ id: "f" });
        expect(remove.mock.calls[0] as unknown).toEqual(["u", "f"]);

        patch(Repo, "delete", async () => ({ count: 0 }));
        expect(await errorOf(Folders.remove(actor, "f"))).toMatchObject({ code: "NOT_FOUND" });
    });
});

describe("MusicFoldersRepository", () => {
    it("reads, renames and deletes only folders of the caller; names are compared without upper and lower case", async () => {
        const wheres: unknown[] = [];
        for (const method of ["findFirst", "findMany", "updateMany", "deleteMany"] as const) {
            patch(prisma.songFolder, method, (async ({ where }: { where: unknown }) => void wheres.push(where)) as never);
        }
        await Repo.findAll("u");
        await Repo.findById("u", "f");
        await Repo.findByName("u", "Pop");
        await Repo.rename("u", "f", "Pop");
        await Repo.delete("u", "f");
        expect(wheres).toEqual([
            { userId: "u" },
            { id: "f", userId: "u" },
            { userId: "u", name: { equals: "Pop", mode: "insensitive" } },
            { id: "f", userId: "u" },
            { id: "f", userId: "u" },
        ]);
    });
});
