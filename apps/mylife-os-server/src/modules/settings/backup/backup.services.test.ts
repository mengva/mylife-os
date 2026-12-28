import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { createPatcher, errorOf } from "@/server/utils/util.testHelpers";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [
    { BackupServices: Backup },
    { prisma },
    { Prisma },
    { BACKUP_SECTIONS, getSettingsBackupValidation },
] = await Promise.all([
    import("./backup.services"),
    import("@/server/config/config.db"),
    import("@/server/generated/client"),
    import("@workspace/shared/schema/settings"),
]);

// BackupServices keeps references to the repository methods from when it was loaded, so patching
// the repository would not change `export`. The Prisma models are replaced instead, which also
// tests the repository's queries. Nothing here reaches a database.

const USER = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";
const actorOf = (userId: string) => ({ userId, locale: "en" as const, ipAddress: null, userAgent: "test" });
const actor = actorOf(USER);

/** Larger than Number.MAX_SAFE_INTEGER: it would lose its last digits as a number. */
const BIG = 9_007_199_254_740_993n;
const EARLY = new Date("2026-01-05T08:00:00.000Z");
const LATE = new Date("2026-11-20T08:00:00.000Z");

/** The models each section is made of, by their name in the exported file. */
const SECTION_MODELS = {
    dailyLife: { activityCategories: "activityCategory", activities: "activity", journals: "dailyJournal", moods: "dailyMood" },
    personalGrowth: { goals: "goal", habits: "habit", learningRecords: "learningRecord" },
    finance: {
        accounts: "financeAccount", categories: "category", monthlyBudgets: "monthlyBudget", transactions: "transaction",
        transfers: "transfer", recurringExpenses: "recurringExpense", savingsGoals: "savingsGoal", debts: "debt", contacts: "contact",
    },
    music: { songs: "song", playlists: "playlist", folders: "songFolder" },
} as const;
const LIST_MODELS: string[] = Object.values(SECTION_MODELS).flatMap((models) => Object.values(models));

/** Child records that are only reachable through their parent, so they must be included with it. */
const CHILDREN: Record<string, string[]> = {
    dailyJournal: ["journalSongs"], goal: ["progressLogs"], habit: ["logs"], monthlyBudget: ["categoryBudgets"],
    recurringExpense: ["logs"], savingsGoal: ["contributions"], debt: ["payments"], song: ["versions", "audios"],
    playlist: ["items"], transaction: ["attachments"],
};

/** The date each ordered list is sorted by (oldest first). */
const DATE_FIELD: Record<string, string> = {
    activity: "startAt", dailyJournal: "date", dailyMood: "date", learningRecord: "learnedAt",
    transaction: "transactionAt", transfer: "transferredAt",
};

/** Models that hold credentials, sessions, devices or the audit trail. */
const SENSITIVE_MODELS = [
    "userCredentials", "userSession", "userDevice", "deviceVerification", "account", "verification", "auditLog",
];

type Row = Record<string, unknown>;
type Include = Record<string, boolean | { select?: Row; include?: Include }>;
type Args = {
    where: Row;
    select?: Row;
    include?: Include;
    orderBy?: Record<string, "asc" | "desc">;
};

const { patch, restore } = createPatcher();
let tables: Record<string, Row[]>;
let queried: string[];

/** One child record. Songs, their audios, playlist items and journal links point at each other. */
const seedChild = (child: string, userId: string, index: number): Row => {
    const id = `${child}-${userId}-${index}`;
    const songId = `song-${userId}-${index}`;
    if (child === "journalSongs") return { journalId: `dailyJournal-${userId}-${index}`, songId, createdAt: EARLY };
    if (child === "items") return { id, audioId: `audios-${userId}-${index}`, position: 0 };
    if (child === "attachments") {
        return {
            id, userId, transactionId: `transaction-${userId}-${index}`, assetId: "PRIVATE-asset", createdAt: EARLY,
            asset: { fileName: "ໃບບິນ.jpg", mimeType: "image/jpeg", sizeBytes: 2048n, storageKey: "PRIVATE/receipt-key" },
        };
    }
    if (child !== "audios") return { id };
    return {
        id, userId, songId, versionId: null, kind: "DEMO", title: null, isPrimary: true, createdAt: EARLY,
        asset: {
            fileName: "ດອກຈຳປາ.mp3", mimeType: "audio/mpeg", sizeBytes: 5_242_880n, durationSeconds: 215,
            storageKey: "PRIVATE/audio-key",
        },
    };
};

/** Two records per model and user, stored newest first, each with one record per kind of child. */
const seedRows = (model: string, userId: string): Row[] =>
    [LATE, EARLY].map((date, index) => ({
        id: `${model}-${userId}-${index}`,
        userId,
        createdAt: date,
        ...(DATE_FIELD[model] ? { [DATE_FIELD[model]]: date } : {}),
        ...Object.fromEntries((CHILDREN[model] ?? []).map((child) => [child, [seedChild(child, userId, index)]])),
    }));

const seedUser = (id: string): Row => ({
    id,
    email: `${id}@example.test`,
    firstName: "Noy",
    deletedAt: null,
    profile: { bio: "ສະບາຍດີ", dateOfBirth: EARLY, internalNote: "PRIVATE" },
    credentials: { passwordHash: "PRIVATE" },
    sessions: [{ tokenHash: "PRIVATE" }],
});

/** Applies a Prisma `select`, so a field the query does not ask for is not returned. */
const pick = (row: Row, select: Row): Row =>
    Object.fromEntries(
        Object.entries(select).map(([key, wanted]) => {
            const value = row[key] ?? null;
            const nested = (wanted as { select?: Row }).select;
            return [key, nested && value ? pick(value as Row, nested) : value];
        })
    );

/** Applies `include`: a relation (a list, or an audio's file) is only returned when the query asks for it. */
const RELATIONS = new Set([...Object.values(CHILDREN).flat(), "asset"]);
const withIncluded = (row: Row, include: Include = {}): Row =>
    Object.fromEntries(
        Object.entries(row).flatMap(([key, value]) => {
            if (!RELATIONS.has(key)) return [[key, value]];
            const wanted = include[key];
            if (!wanted) return [];
            const shape = (child: Row) => {
                const args = wanted === true ? {} : wanted;
                return args.select ? pick(child, args.select) : withIncluded(child, args.include);
            };
            return [[key, Array.isArray(value) ? value.map(shape) : shape(value as Row)]];
        })
    );

const matching = (model: string, where: Row) =>
    (tables[model] ?? []).filter((row) => Object.entries(where).every(([key, value]) => row[key] === value));

/** A small in-memory Prisma model: filters by `where`, sorts, and returns children only when included. */
const fakeModel = (model: string) => {
    const findOne = async ({ where, select }: Args) => {
        queried.push(model);
        const row = matching(model, where)[0];
        return row ? pick(row, select ?? row) : null;
    };
    return {
        findFirst: findOne,
        findUnique: findOne,
        findMany: async ({ where, include, orderBy }: Args) => {
            queried.push(model);
            const rows = matching(model, where).map((row) => withIncluded(row, include));
            const [field, direction] = Object.entries(orderBy ?? {})[0] ?? [];
            if (!field) return rows;
            const sign = direction === "desc" ? -1 : 1;
            return rows.sort((a, b) => sign * ((a[field] as Date).getTime() - (b[field] as Date).getTime()));
        },
        count: async ({ where }: Args) => {
            queried.push(model);
            return matching(model, where).length;
        },
    };
};

const exportAll = (userId = USER) => Backup.export(actorOf(userId), { sections: [...BACKUP_SECTIONS] });
type Sections = Record<string, Record<string, Row[]>>;

beforeEach(() => {
    queried = [];
    tables = {
        user: [seedUser(OTHER), seedUser(USER)],
        userSetting: [OTHER, USER].map((userId) => ({ id: "setting", userId, currencyCode: "LAK", locale: "lo", theme: "dark" })),
        ...Object.fromEntries(LIST_MODELS.map((model) => [model, [...seedRows(model, OTHER), ...seedRows(model, USER)]])),
    };
    for (const model of ["user", "userSetting", ...LIST_MODELS, ...SENSITIVE_MODELS]) patch(prisma, model, fakeModel(model));
    patch(prisma, "$transaction", (queries: Promise<unknown>[]) => Promise.all(queries));
});
afterEach(restore);

describe("summary", () => {
    it("adds up every model of a section, and only in that section", async () => {
        // A different power of two per model: a missing, doubled or misplaced model changes a total.
        const size = Object.fromEntries(LIST_MODELS.map((model, index) => [model, 2 ** index]));
        for (const model of LIST_MODELS) {
            patch(prisma, model, { count: async ({ where }: Args) => (where.userId === USER ? size[model] : 0) });
        }
        const total = (models: Record<string, string>) => Object.values(models).reduce((sum, model) => sum + size[model]!, 0);

        expect(await Backup.summary(actor)).toEqual({
            profile: 1,
            dailyLife: total(SECTION_MODELS.dailyLife),
            personalGrowth: total(SECTION_MODELS.personalGrowth),
            finance: total(SECTION_MODELS.finance),
            music: total(SECTION_MODELS.music),
        });
    });

    it("does not count another user's records", async () => {
        // Two records per model for each of the two users.
        expect(await Backup.summary(actor)).toEqual({ profile: 1, dailyLife: 8, personalGrowth: 6, finance: 18, music: 6 });
    });

    it("shows zero for a user without records", async () => {
        expect(await Backup.summary(actorOf("33333333-3333-4333-8333-333333333333"))).toEqual({
            profile: 1, dailyLife: 0, personalGrowth: 0, finance: 0, music: 0,
        });
    });
});

describe("export", () => {
    it("labels the file with the app, the format version and the time of the export", async () => {
        const before = Date.now();
        const backup = await Backup.export(actor, { sections: ["music"] });

        expect(backup).toMatchObject({ app: "mylife-OS", version: 2 });
        expect(new Date(backup.exportedAt).toISOString()).toBe(backup.exportedAt);
        expect(Date.parse(backup.exportedAt)).toBeGreaterThanOrEqual(before);
        expect(Date.parse(backup.exportedAt)).toBeLessThanOrEqual(Date.now());
    });

    for (const [section, models] of Object.entries(SECTION_MODELS)) {
        it(`exports all of ${section}, and reads nothing else, when only that is chosen`, async () => {
            const { sections } = await Backup.export(actor, { sections: [section as keyof typeof SECTION_MODELS] });

            expect(Object.keys(sections)).toEqual([section]);
            expect(queried.sort()).toEqual(Object.values(models).sort());
            const lists = (sections as Sections)[section]!;
            expect(Object.keys(lists).sort()).toEqual(Object.keys(models).sort());
            for (const [name, model] of Object.entries(models)) {
                expect({ name, ids: lists[name]!.map((row) => row.id).sort() }).toEqual({
                    name, ids: [`${model}-${USER}-0`, `${model}-${USER}-1`],
                });
            }
        });
    }

    it("exports the profile and preferences, and reads nothing else, when only that is chosen", async () => {
        const { sections } = await Backup.export(actor, { sections: ["profile"] });

        expect(Object.keys(sections)).toEqual(["profile"]);
        expect(queried.sort()).toEqual(["user", "userSetting"]);
        expect(sections.profile).toMatchObject({
            user: { id: USER, email: `${USER}@example.test`, firstName: "Noy", profile: { bio: "ສະບາຍດີ" } },
            preferences: { currencyCode: "LAK", locale: "lo", theme: "dark" },
        });
    });

    it("includes the child records that exist only inside their parent", async () => {
        const sections = (await exportAll()).sections as Sections;

        for (const [section, models] of Object.entries(SECTION_MODELS)) {
            for (const [name, model] of Object.entries(models)) {
                for (const child of CHILDREN[model] ?? []) {
                    const counts = sections[section]![name]!.map((row) => (row[child] as Row[] | undefined)?.length);
                    expect({ name, child, counts }).toEqual({ name, child, counts: [1, 1] });
                }
            }
        }
    });

    it("lists the receipts of a transaction without the image or its storage key", async () => {
        const { finance } = (await exportAll()).sections as Sections;
        expect(finance!.transactions!.find((row) => row.id === `transaction-${USER}-0`)!.attachments).toEqual([{
            id: `attachments-${USER}-0`, createdAt: EARLY.toISOString(),
            asset: { fileName: "ໃບບິນ.jpg", mimeType: "image/jpeg", sizeBytes: "2048" },
        }]);
    });

    it("describes the audio files of a song without the file or its storage key", async () => {
        const { music } = (await Backup.export(actor, { sections: ["music"] })).sections as Sections;

        expect(music!.songs!.find((song) => song.id === `song-${USER}-0`)!.audios).toEqual([{
            id: `audios-${USER}-0`, userId: USER, songId: `song-${USER}-0`, versionId: null, kind: "DEMO", title: null,
            isPrimary: true, createdAt: EARLY.toISOString(),
            asset: { fileName: "ດອກຈຳປາ.mp3", mimeType: "audio/mpeg", sizeBytes: "5242880", durationSeconds: 215 },
        }]);
    });

    it("lets every playlist item be traced to its song inside the file", async () => {
        const { music } = (await Backup.export(actor, { sections: ["music"] })).sections as Sections;
        const songOfAudio = new Map(
            music!.songs!.flatMap((song) => ((song.audios as Row[] | undefined) ?? []).map((audio) => [audio.id, song.id] as const))
        );

        const songs = music!.playlists!.flatMap((list) => list.items as Row[]).map((item) => songOfAudio.get(item.audioId));
        expect(songs.sort()).toEqual([`song-${USER}-0`, `song-${USER}-1`]);
    });

    it("keeps the songs linked to a journal entry", async () => {
        const sections = (await exportAll()).sections as Sections;
        const entry = sections.dailyLife!.journals!.find((journal) => journal.id === `dailyJournal-${USER}-0`)!;

        expect(entry.journalSongs).toEqual([{ songId: `song-${USER}-0`, createdAt: EARLY.toISOString() }]);
        expect(sections.music!.songs!.map((song) => song.id)).toContain(`song-${USER}-0`);
    });

    it("sorts the dated lists from oldest to newest", async () => {
        const sections = (await exportAll()).sections as Sections;

        for (const [section, models] of Object.entries(SECTION_MODELS)) {
            for (const [name, model] of Object.entries(models)) {
                const field = DATE_FIELD[model];
                if (!field) continue;
                expect({ name, dates: sections[section]![name]!.map((row) => row[field]) }).toEqual({
                    name, dates: [EARLY.toISOString(), LATE.toISOString()],
                });
            }
        }
    });

    it("never contains another user's data", async () => {
        const text = JSON.stringify(await exportAll());
        expect(text).toContain(USER);
        expect(text).not.toContain(OTHER);
    });

    it("never reads or contains passwords, sessions, devices or the audit log", async () => {
        const text = JSON.stringify(await exportAll());
        expect(queried.filter((model) => SENSITIVE_MODELS.includes(model))).toEqual([]);
        expect(text).not.toContain("PRIVATE");
        expect(text).not.toMatch(/password|tokenHash/i);
    });

    it("does not export the profile of a deleted account", async () => {
        tables.user = [{ ...seedUser(USER), deletedAt: LATE }];
        const { sections } = await Backup.export(actor, { sections: ["profile"] });
        expect(sections.profile).toMatchObject({ user: null });
    });

    it("keeps money amounts, exchange rates and dates exact, also in child records", async () => {
        tables.transfer = [{
            id: "t", userId: USER, amount: BIG, toAmount: null, exchangeRate: new Prisma.Decimal("21500.12345678"), transferredAt: EARLY,
        }];
        tables.debt = [{ id: "d", userId: USER, principalAmount: -BIG, payments: [{ id: "p", amount: BIG, paidAt: LATE }] }];

        const { finance } = (await Backup.export(actor, { sections: ["finance"] })).sections as Sections;

        expect(finance!.transfers).toEqual([{
            id: "t", userId: USER, amount: "9007199254740993", toAmount: null, exchangeRate: "21500.12345678",
            transferredAt: "2026-01-05T08:00:00.000Z",
        }]);
        expect(finance!.debts).toEqual([{
            id: "d", userId: USER, principalAmount: "-9007199254740993",
            payments: [{ id: "p", amount: "9007199254740993", paidAt: "2026-11-20T08:00:00.000Z" }],
        }]);
    });

    it("keeps Lao text, line breaks and quotes through the JSON file", async () => {
        const content = 'ມື້ນີ້ມີຄວາມສຸກ 😊\n"ດອກຈຳປາ" \\ <b>';
        tables.dailyJournal = [{ id: "j", userId: USER, date: EARLY, content }];

        const backup = await Backup.export(actor, { sections: ["dailyLife"] });
        const file = JSON.parse(JSON.stringify(backup, null, 2)) as typeof backup;

        expect(file).toEqual(backup);
        expect((file.sections as Sections).dailyLife!.journals![0]!.content).toBe(content);
    });

    it("gives empty lists, not missing ones, to a user without records", async () => {
        const sections = (await exportAll("33333333-3333-4333-8333-333333333333")).sections as Sections;

        expect(Object.keys(sections)).toEqual([...BACKUP_SECTIONS]);
        for (const [section, models] of Object.entries(SECTION_MODELS)) {
            expect(sections[section]).toEqual(Object.fromEntries(Object.keys(models).map((name) => [name, []])));
        }
    });

    it("fails as a whole when one section cannot be read, instead of giving an incomplete file", async () => {
        patch(prisma, "debt", { findMany: async () => { throw new Error("connection lost"); } });
        expect((await errorOf(exportAll()))?.message).toBe("connection lost");
    });
});

describe("export input", () => {
    const parse = (sections: unknown, locale?: "en" | "lo") =>
        getSettingsBackupValidation(locale).zodValidationExportBackup.safeParse({ sections });
    const messageOf = (sections: unknown, locale: "en" | "lo") => parse(sections, locale).error?.issues[0]?.message;

    it("accepts every section and removes repeated ones", () => {
        expect(parse([...BACKUP_SECTIONS]).data).toEqual({ sections: [...BACKUP_SECTIONS] });
        expect(parse(["music", "finance", "music"]).data).toEqual({ sections: ["music", "finance"] });
    });

    it("refuses an empty choice, in English and Lao", () => {
        expect(messageOf([], "en")).toBe("Select at least one data section");
        expect(messageOf([], "lo")).toBe("ກະລຸນາເລືອກ ໝວດຂໍ້ມູນ ຢ່າງໜ້ອຍໜຶ່ງລາຍການ");
    });

    it("refuses an unknown section, also next to a valid one, and a missing list", () => {
        for (const sections of [["sessions"], ["profile", "credentials"], ["__proto__"], "profile", undefined]) {
            expect(parse(sections).success).toBe(false);
        }
    });
});
