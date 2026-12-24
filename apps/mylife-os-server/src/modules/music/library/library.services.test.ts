import { afterEach, describe, expect, it } from "bun:test";
import { createPatcher } from "@/server/utils/util.testHelpers";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ MusicLibraryServices: Library }, { MusicLibraryRepository: Repo }] = await Promise.all([
    import("./library.services"),
    import("./library.repository"),
]);

const { patch, restore } = createPatcher();
afterEach(restore);

const audio = {
    id: "a1", kind: "DEMO", title: null, isPrimary: false, createdAt: new Date(0), versionId: null,
    asset: { fileName: "demo.mp3", storageKey: "app/audio/u/a1", mimeType: "audio/mpeg", sizeBytes: 10n, durationSeconds: 60 },
    song: { id: "s1", title: "Song", genre: null }, version: null,
};

describe("library audio", () => {
    it("takes the file facts and the playback URL from the media asset", async () => {
        patch(Repo, "findAudios", async () => [[audio], 1] as never);
        const { items } = await Library.list({ userId: "u", locale: "en" }, { page: 1, limit: 20, sort: "newest" } as never);
        expect(items[0]).toMatchObject({ title: "demo.mp3", fileName: "demo.mp3", mimeType: "audio/mpeg", sizeBytes: 10, durationSeconds: 60 });
        expect(items[0]!.streamUrl).toContain("/test-cloud/video/upload/");
        expect(items[0]!.streamUrl).toContain("app/audio/u/a1");
    });

    it("sums the duration over the files of the user's song audios", async () => {
        const { prisma } = await import("@/server/config/config.db");
        const aggregate = (async () => ({ _sum: { durationSeconds: 90 } })) as unknown;
        const calls: unknown[] = [];
        patch(prisma.mediaAsset, "aggregate", (async (args: unknown) => {
            calls.push(args);
            return (aggregate as () => Promise<unknown>)();
        }) as never);
        await Repo.sumDuration("u");
        expect(calls[0]).toEqual({ where: { songAudio: { is: { userId: "u" } } }, _sum: { durationSeconds: true } });
    });
});
