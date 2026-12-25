import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";
import { createPatcher } from "@/server/utils/util.testHelpers";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ JournalServices: Journal }, { JournalRepository: Repo }] = await Promise.all([
    import("./journal.services"),
    import("./journal.repository"),
]);

const USER = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";
const DAY = "2026-12-20";
const actor = (userId = USER) => ({ userId, locale: "en" as const });
const at = new Date("2026-12-20T08:00:00.000Z");

const { patch, restore } = createPatcher();

/** Moods and entries in memory, one per user and day like the database's unique keys. */
let moods: Map<string, string>;
let entries: Map<string, Record<string, unknown>>;
const keyOf = (userId: string, date: Date) => `${userId}|${date.toISOString()}`;
const moodRow = (key: string) => {
    const mood = moods.get(key);
    return mood ? { date: new Date(key.split("|")[1]!), mood } : null;
};

beforeEach(() => {
    moods = new Map();
    entries = new Map();
    patch(Repo, "transaction", async (handler: (db: unknown) => unknown) => handler({}));
    patch(Repo, "findMoodByDate", async (userId: string, date: Date) => moodRow(keyOf(userId, date)));
    patch(Repo, "upsertMood", async (userId: string, date: Date, mood: string) => {
        moods.set(keyOf(userId, date), mood);
        return moodRow(keyOf(userId, date));
    });
    patch(Repo, "deleteMood", async (userId: string, date: Date) => void moods.delete(keyOf(userId, date)));
    patch(Repo, "findByDate", async (userId: string, date: Date) => entries.get(keyOf(userId, date)) ?? null);
    patch(Repo, "upsert", async (userId: string, date: Date, data: object) => {
        const row = { id: "j1", date, createdAt: at, updatedAt: at, ...data };
        entries.set(keyOf(userId, date), row);
        return row;
    });
});
afterEach(restore);

describe("saveMood", () => {
    it("saves the mood of a day that has no entry", async () => {
        expect(await Journal.saveMood(actor(), { date: DAY, mood: "RELIEVED" })).toEqual({ date: DAY, mood: "RELIEVED" });
        expect(await Journal.getMood(actor(), DAY)).toEqual({ date: DAY, mood: "RELIEVED" });
        expect(entries.size).toBe(0);
    });

    it("replaces the mood picked before on the same day", async () => {
        await Journal.saveMood(actor(), { date: DAY, mood: "VERY_HAPPY" });
        await Journal.saveMood(actor(), { date: DAY, mood: "CRYING" });
        expect(moods.size).toBe(1);
        expect((await Journal.getMood(actor(), DAY)).mood).toBe("CRYING");
    });

    it("does not touch the entry of the day, which then shows the new mood", async () => {
        await Journal.save(actor(), { date: DAY, title: "A good day", content: "Walked by the Mekong.", mood: "VERY_HAPPY" });
        const upsert = mock(async () => undefined);
        patch(Repo, "upsert", upsert);

        await Journal.saveMood(actor(), { date: DAY, mood: "SLEEPING" });

        expect(upsert).not.toHaveBeenCalled();
        expect(await Journal.getByDate(actor(), DAY)).toMatchObject({
            title: "A good day", content: "Walked by the Mekong.", mood: "SLEEPING",
        });
    });
});

describe("getMood", () => {
    it("answers null for a day without a mood", async () => {
        await Journal.saveMood(actor(), { date: DAY, mood: "CRYING" });
        expect(await Journal.getMood(actor(), "2026-12-19")).toEqual({ date: "2026-12-19", mood: null });
    });

    it("never shows or changes another user's mood", async () => {
        await Journal.saveMood(actor(OTHER), { date: DAY, mood: "ENRAGED" });
        expect((await Journal.getMood(actor(), DAY)).mood).toBeNull();

        await Journal.saveMood(actor(), { date: DAY, mood: "VERY_HAPPY" });
        expect((await Journal.getMood(actor(OTHER), DAY)).mood).toBe("ENRAGED");
    });
});

describe("save", () => {
    it("keeps a mood picked before when the editor sends it along, and removes it when it is cleared", async () => {
        await Journal.saveMood(actor(), { date: DAY, mood: "RELIEVED" });
        const { mood } = await Journal.getMood(actor(), DAY);

        expect((await Journal.save(actor(), { date: DAY, content: "Text", mood })).mood).toBe("RELIEVED");
        expect((await Journal.getMood(actor(), DAY)).mood).toBe("RELIEVED");

        await Journal.save(actor(), { date: DAY, content: "Text", mood: null });
        expect((await Journal.getMood(actor(), DAY)).mood).toBeNull();
    });
});
