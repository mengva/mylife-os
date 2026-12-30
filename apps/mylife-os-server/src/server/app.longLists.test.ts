import { describe, expect, it } from "bun:test";
import { z } from "zod";

// Test env comes from the bunfig preload; this loads the shared settings like server.ts does.
await import("@/server/config/config.env");

const [{ appRouter }, chat, dailyLife, music, settings, { zodLimitedList }] = await Promise.all([
    import("@/server/server/trpc/trpc.router"),
    import("@workspace/shared/schema/chat"),
    import("@workspace/shared/schema/daily-life"),
    import("@workspace/shared/schema/music"),
    import("@workspace/shared/schema/settings"),
    import("@workspace/shared/schema/common"),
]);

const ID = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
/** About as many items as fit into the largest body the API accepts (1 MB). */
const HUGE = 300_000;

type Case = { name: string; max: number; message: string; parse: (list: unknown) => z.SafeParseReturnType<unknown, unknown> };

const lo = {
    conversations: chat.getChatConversationsValidation("lo"),
    friends: chat.getFriendsValidation("lo"),
    journal: dailyLife.getJournalValidation("lo"),
    songs: music.getMusicSongsValidation("lo"),
    backup: settings.getSettingsBackupValidation("lo"),
};

const cases: Case[] = [
    {
        name: "files of a chat message", max: chat.MESSAGE_MAX_ATTACHMENTS, message: `ຂໍ້ຄວາມໜຶ່ງມີໄດ້ບໍ່ເກີນ ${chat.MESSAGE_MAX_ATTACHMENTS} ໄຟລ໌`,
        parse: (attachments) => lo.conversations.zodValidationSendMessage.safeParse({ conversationId: ID, clientMessageId: ID, content: "", attachments }),
    },
    {
        name: "accepted friend requests", max: chat.MARK_ACCEPTANCES_MAX, message: `ຫຼາຍເກີນໄປ (ສູງສຸດ ${chat.MARK_ACCEPTANCES_MAX})`,
        parse: (list) => lo.friends.zodValidationFriendshipIds.safeParse(list),
    },
    {
        name: "moods of a day", max: dailyLife.JOURNAL_MOODS_MAX, message: `ເລືອກອາລົມໄດ້ບໍ່ເກີນ ${dailyLife.JOURNAL_MOODS_MAX} ອັນຕໍ່ມື້`,
        parse: (list) => lo.journal.zodValidationJournalMoods.safeParse(list),
    },
    {
        name: "imported songs", max: music.SONG_IMPORT_MAX_SONGS, message: `ນຳເຂົ້າໄດ້ບໍ່ເກີນ ${music.SONG_IMPORT_MAX_SONGS} ເພງຕໍ່ຄັ້ງ`,
        parse: (songs) => lo.songs.zodValidationImportSongs.safeParse({ songs }),
    },
    {
        name: "styles of a song", max: music.SONG_STYLES_MAX, message: `ເພີ່ມສະໄຕລ໌ໄດ້ບໍ່ເກີນ ${music.SONG_STYLES_MAX} ອັນ`,
        parse: (styles) => lo.songs.zodValidationCreateSong.safeParse({ title: "a", lyrics: "a", styles }),
    },
    {
        name: "sections of a backup", max: settings.BACKUP_SECTIONS.length, message: "ໃຫ້ຖືກຕ້ອງ",
        parse: (sections) => lo.backup.zodValidationExportBackup.safeParse({ sections }),
    },
];

describe("lists that are too long", () => {
    for (const { name, max, message, parse } of cases) {
        // null also proves that no later rule reads the items of a refused list
        for (const item of [null, {}, 1]) {
            it(`${name}: a huge list of ${JSON.stringify(item)} gives one error in Lao`, () => {
                const issues = parse(Array(HUGE).fill(item)).error?.issues ?? [];
                expect(issues).toHaveLength(1);
                expect(issues[0]?.message).toContain(message);
            });
        }

        it(`${name}: a list with the most items is still checked item by item`, () => {
            expect(parse(Array(max).fill(null)).error?.issues.length).toBeGreaterThanOrEqual(max);
        });
    }
});

describe("zodLimitedList", () => {
    const list = zodLimitedList(z.array(z.string().min(1, "empty")).min(1, "none"), 2, "too many");
    const messages = (value: unknown) => list.safeParse(value).error?.issues.map((issue) => issue.message) ?? [];

    it("accepts the maximum and refuses one more", () => {
        expect(list.parse(["a", "b"])).toEqual(["a", "b"]);
        expect(messages(["a", "b", "c"])).toEqual(["too many"]);
    });

    it("keeps the other rules of the list and of its items", () => {
        expect(messages([])).toEqual(["none"]);
        expect(messages(["a", ""])).toEqual(["empty"]);
        expect(list.safeParse("ab").success).toBe(false);
        expect(list.safeParse(undefined).success).toBe(false);
    });

    it("does not look at the items of a list that is too long", () => {
        let looks = 0;
        const counted = zodLimitedList(z.array(z.unknown().refine(() => { looks++; return true; })), 2, "too many");
        counted.safeParse([1, 2, 3]);
        expect(looks).toBe(0);
        counted.safeParse([1, 2]);
        expect(looks).toBe(2);
    });
});

/** Every list inside a schema that its items are checked for before its length. */
const openLists = (schema: z.ZodTypeAny, path: string): string[] => {
    const def = schema._def;
    switch (def.typeName) {
        case z.ZodFirstPartyTypeKind.ZodArray:
            return [path];
        case z.ZodFirstPartyTypeKind.ZodObject:
            return Object.entries<z.ZodTypeAny>(def.shape()).flatMap(([key, field]) => openLists(field, `${path}.${key}`));
        case z.ZodFirstPartyTypeKind.ZodEffects:
            // The length check of zodLimitedList comes first. The items may hold lists of their own.
            return def.effect.type === "preprocess" && def.schema instanceof z.ZodArray
                ? openLists(def.schema.element, `${path}[]`)
                : openLists(def.schema, path);
        case z.ZodFirstPartyTypeKind.ZodUnion:
            return def.options.flatMap((option: z.ZodTypeAny) => openLists(option, path));
        case z.ZodFirstPartyTypeKind.ZodOptional:
        case z.ZodFirstPartyTypeKind.ZodNullable:
        case z.ZodFirstPartyTypeKind.ZodDefault:
            return openLists(def.innerType, path);
        default:
            return [];
    }
};

describe("every procedure", () => {
    it("checks the length of a list before its items", () => {
        const procedures = Object.entries(appRouter._def.procedures as unknown as Record<string, { _def: { inputs: z.ZodTypeAny[] } }>);
        const inputs = procedures.flatMap(([path, procedure]) => procedure._def.inputs.map((input) => ({ path, input })));
        expect(inputs.length).toBeGreaterThan(100);
        expect(inputs.flatMap(({ path, input }) => openLists(input, path))).toEqual([]);
    });
});
