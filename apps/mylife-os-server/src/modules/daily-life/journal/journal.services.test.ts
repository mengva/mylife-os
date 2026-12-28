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
let moods: Map<string, { mood: string; moods: string[] }>;
let entries: Map<string, Record<string, unknown>>;
const keyOf = (userId: string, date: Date) => `${userId}|${date.toISOString()}`;
const moodRow = (key: string) => {
    const row = moods.get(key);
    return row ? { date: new Date(key.split("|")[1]!), ...row } : null;
};

beforeEach(() => {
    moods = new Map();
    entries = new Map();
    patch(Repo, "transaction", async (handler: (db: unknown) => unknown) => handler({}));
    patch(Repo, "findMoodByDate", async (userId: string, date: Date) => moodRow(keyOf(userId, date)));
    patch(Repo, "findMoods", async (userId: string, dates: Date[]) => dates.map((date) => moodRow(keyOf(userId, date))).filter(Boolean));
    patch(Repo, "findRecent", async (userId: string) => [...entries].filter(([key]) => key.startsWith(userId)).map(([, row]) => row));
    patch(Repo, "upsertMoods", async (userId: string, date: Date, picked: string[]) => {
        moods.set(keyOf(userId, date), { mood: picked[0]!, moods: picked });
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
        const saved = { date: DAY, mood: "RELIEVED" as const, moods: ["RELIEVED" as const] };
        expect(await Journal.saveMood(actor(), { date: DAY, mood: "RELIEVED" })).toEqual(saved);
        expect(await Journal.getMood(actor(), DAY)).toEqual(saved);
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
        expect(await Journal.getMood(actor(), "2026-12-19")).toEqual({ date: "2026-12-19", mood: null, moods: [] });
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

describe("several moods for one day", () => {
    const picked = ["ROLLING_LAUGH", "SLEEPING", "CRYING"] as const;

    it("saves every mood in the order they were picked, the first one as the main mood", async () => {
        const saved = await Journal.save(actor(), { date: DAY, content: "Text", moods: [...picked] });
        expect(saved).toMatchObject({ mood: "ROLLING_LAUGH", moods: [...picked] });

        const day = { mood: "ROLLING_LAUGH", moods: [...picked] };
        expect(await Journal.getMood(actor(), DAY)).toMatchObject(day);
        expect(await Journal.getByDate(actor(), DAY)).toMatchObject(day);
        expect(await Journal.list(actor())).toMatchObject([day]);
    });

    it("replaces the list on the next save, and an empty list removes the moods", async () => {
        await Journal.save(actor(), { date: DAY, content: "Text", moods: [...picked] });
        await Journal.save(actor(), { date: DAY, content: "Text", moods: ["SLEEPING"] });
        expect(await Journal.getMood(actor(), DAY)).toMatchObject({ mood: "SLEEPING", moods: ["SLEEPING"] });

        expect(await Journal.save(actor(), { date: DAY, content: "Text", moods: [] })).toMatchObject({ mood: null, moods: [] });
        expect(moods.size).toBe(0);
        expect(await Journal.list(actor())).toMatchObject([{ mood: null, moods: [] }]);
    });

    it("uses the list when a client sends one mood as well", async () => {
        await Journal.save(actor(), { date: DAY, content: "Text", mood: "CRYING", moods: ["SLEEPING", "ROLLING_LAUGH"] });
        expect((await Journal.getMood(actor(), DAY)).moods).toEqual(["SLEEPING", "ROLLING_LAUGH"]);
    });

    it("shows the one mood of a day saved without a list, or changed without it", async () => {
        const key = keyOf(USER, new Date(`${DAY}T00:00:00.000Z`));
        moods.set(key, { mood: "CRYING", moods: [] });
        expect(await Journal.getMood(actor(), DAY)).toEqual({ date: DAY, mood: "CRYING", moods: ["CRYING"] });
        moods.set(key, { mood: "CRYING", moods: ["SLEEPING", "ROLLING_LAUGH"] });
        expect(await Journal.getMood(actor(), DAY)).toEqual({ date: DAY, mood: "CRYING", moods: ["CRYING"] });
    });

    it("never shows or changes another user's moods", async () => {
        await Journal.save(actor(OTHER), { date: DAY, content: "Theirs", moods: [...picked] });
        expect((await Journal.getMood(actor(), DAY)).moods).toEqual([]);
        await Journal.save(actor(), { date: DAY, content: "Mine", moods: ["SLEEPING"] });
        expect((await Journal.getMood(actor(OTHER), DAY)).moods).toEqual([...picked]);
    });
});

describe("the migration that adds the list", () => {
    it("keeps the mood of a day already saved, and makes it the only one in the list", async () => {
        const [{ createTestDatabase }, { readMigrations }] = await Promise.all([
            import("@/server/utils/util.testDatabase"),
            import("@/server/utils/util.databaseRules"),
        ]);
        const migrations = readMigrations();
        const index = migrations.findIndex((sql) => sql.includes('"daily_moods" ADD COLUMN     "moods"'));
        expect(index).toBeGreaterThan(0);

        const db = await createTestDatabase(migrations.slice(0, index));
        try {
            await db.exec("SET session_replication_role = replica;"); // the user of the row is not needed here
            const insert = (id: string, date: string) =>
                db.query(
                    `INSERT INTO "daily_moods" ("id", "user_id", "date", "mood", "updated_at") VALUES ($1, $2, $3, 'CRYING', now())`,
                    [id, USER, date]
                );
            await insert(USER, "2026-12-19");
            await db.exec(migrations[index]!);
            await insert(OTHER, DAY);
            const { rows } = await db.query('SELECT "mood"::text, "moods"::text FROM "daily_moods" ORDER BY "date"');
            expect(rows).toEqual([{ mood: "CRYING", moods: "{CRYING}" }, { mood: "CRYING", moods: "{}" }]);
        } finally {
            await db.close();
        }
    }, 60_000);
});
