// Everything is imported after the env is loaded, so mark the file as a module for top-level await.
export {};

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ describeProcedures }, { getMusicMessage }, { MusicHistoryServices: History }] = await Promise.all([
    import("@/server/server/trpc/trpc.test.utils"),
    import("@/server/locales/music/locale.music"),
    import("../history.services"),
]);

const ENTRY = "55555555-5555-4555-8555-555555555555";

describeProcedures(
    "music history router",
    [
        {
            path: "music.history.list", service: History, method: "list",
            input: { range: "WEEK", status: "COMPLETED", search: "love", timezoneOffset: -420, page: 1, limit: 20 },
            invalid: { range: "YEAR" },
        },
        {
            path: "music.history.summary", service: History, method: "summary",
            input: { range: "TODAY", timezoneOffset: -420 }, invalid: { timezoneOffset: 5000 },
        },
        {
            path: "music.history.remove", service: History, method: "remove", message: "historyRemoved",
            input: { id: ENTRY }, invalid: { id: "x" }, args: (input) => [input.id],
        },
        { path: "music.history.clear", service: History, method: "clear", message: "historyCleared" },
    ],
    { get: getMusicMessage as never, logTag: "[music]" }
);

const { describe, expect, it } = await import("bun:test");
const { getMusicHistoryValidation } = await import("@workspace/shared/schema/music");

describe("shared history schemas", () => {
    it("shows everything from the first page by default", () => {
        expect(getMusicHistoryValidation().zodValidationListHistory.parse({})).toEqual({
            range: "ALL", timezoneOffset: 0, page: 1, limit: 20,
        });
    });

    it("explains a wrong period in Lao", () => {
        const result = getMusicHistoryValidation("lo").zodValidationHistorySummary.safeParse({ range: "YEAR" });
        expect(result.error?.issues[0]?.message).toBe("ກະລຸນາເລືອກ ຊ່ວງເວລາ ທີ່ຖືກຕ້ອງ");
    });
});
