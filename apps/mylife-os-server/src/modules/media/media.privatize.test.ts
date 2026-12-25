import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { createPatcher } from "@/server/utils/util.testHelpers";

await import("@/server/config/config.env");
const [{ privatizeContactPhotos }, { MediaRepository: Repo }, { MediaStorage }] = await Promise.all([
    import("./media.privatize"),
    import("./media.repository"),
    import("./media.storage"),
]);

const { patch, restore } = createPatcher();
let table: { id: string; storageKey: string; isPrivate: boolean }[];
let makePrivate: ReturnType<typeof mock<(key: string) => Promise<boolean>>>;
let prefixes: string[];

beforeEach(() => {
    prefixes = [];
    table = Array.from({ length: 250 }, (_, i) => ({ id: String(i).padStart(3, "0"), storageKey: `k${i}`, isPrivate: false }));
    patch(Repo, "findPublicImages", async (prefix: string, take: number, afterId = "") => {
        prefixes.push(prefix);
        return table.filter((row) => !row.isPrivate && row.id > afterId).slice(0, take);
    });
    patch(Repo, "markPrivate", async (id: string) => { table.find((row) => row.id === id)!.isPrivate = true; });
    makePrivate = mock<(key: string) => Promise<boolean>>(async () => true);
    patch(MediaStorage, "makeImagePrivate", makePrivate);
    patch(console, "error", () => undefined);
    patch(console, "warn", () => undefined);
});
afterEach(restore);

describe("privatizeContactPhotos", () => {
    it("only counts without apply", async () => {
        expect(await privatizeContactPhotos({ apply: false })).toEqual({ found: 250, changed: 0, missing: 0, failed: 0 });
        expect(makePrivate).not.toHaveBeenCalled();
        expect(table.some((row) => row.isPrivate)).toBe(false);
        expect(prefixes[0]).toBe(`${process.env.CLOUDINARY_FOLDER}/contacts/`);
    });

    it("changes every photo in batches, and finds nothing the second time", async () => {
        expect(await privatizeContactPhotos({ apply: true })).toEqual({ found: 250, changed: 250, missing: 0, failed: 0 });
        expect(await privatizeContactPhotos({ apply: true })).toEqual({ found: 0, changed: 0, missing: 0, failed: 0 });
        expect(makePrivate).toHaveBeenCalledTimes(250);
    });

    it("goes on after an error and leaves that row for the next run", async () => {
        makePrivate.mockImplementation(async (key) => {
            if (key === "k5") throw new Error("storage down");
            return key !== "k7";
        });
        expect(await privatizeContactPhotos({ apply: true })).toEqual({ found: 250, changed: 248, missing: 1, failed: 1 });
        expect(table.filter((row) => !row.isPrivate).map((row) => row.storageKey)).toEqual(["k5", "k7"]);

        makePrivate.mockImplementation(async () => true);
        expect(await privatizeContactPhotos({ apply: true })).toMatchObject({ found: 2, changed: 2 });
    });
});
