import { afterEach, describe, expect, it, mock } from "bun:test";
import { createPatcher, errorOf, fakeSockets } from "@/server/utils/util.testHelpers";

Reflect.set(process.env, "NODE_ENV", "test");
process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/test";
process.env.UPSTASH_REDIS_REST_URL ??= "https://redis.test";
process.env.UPSTASH_REDIS_REST_TOKEN ??= "test-token";

// Loads .env before any shared schema reads process.env (same as server.ts)
await import("@/server/config/config.env");

const [{ ChatConversationsServices: Conversations }, { ChatConversationsRepository: Repo }, { ChatFriendsServices }, { CHAT_SERVER_EVENTS }] =
    await Promise.all([
        import("./conversations.services"),
        import("./conversations.repository"),
        import("../friends/friends.services"),
        import("@workspace/shared/schema/chat"),
    ]);

const ME = "11111111-1111-4111-8111-111111111111";
const THEM = "22222222-2222-4222-8222-222222222222";
const actor = { userId: ME, locale: "en" as const };
const at = new Date("2026-12-01T10:00:00.000Z");

const message = (id: string, extra: Record<string, unknown> = {}) => ({
    id, conversationId: "c1", senderId: ME, type: "TEXT", content: `text ${id}`, deletedAt: null, replyTo: null, reactions: [],
    clientMessageId: `client-${id}`, createdAt: at, editedAt: null, ...extra,
});
const user = (id: string) => ({ id, firstName: id.slice(0, 4), lastName: "Test", profile: null });
const conversation = (id: string, extra: Record<string, unknown> = {}) => ({
    id, type: "DIRECT", title: null, avatarAsset: null, lastMessageAt: null, messages: [],
    participants: [
        { userId: ME, user: user(ME), lastReadAt: null },
        { userId: THEM, user: user(THEM), lastReadAt: null },
    ],
    ...extra,
});
const sendInput = { conversationId: "c1", content: "hello", clientMessageId: "client-new" };

const { patch, restore } = createPatcher();
const sockets = fakeSockets();
afterEach(() => {
    restore();
    sockets.close();
});

/** I am in a DIRECT conversation c1 with THEM; we are friends; writes are recorded. */
const directChat = ({ friends = true } = {}) => {
    patch(Repo, "findMessageByClientId", async () => null);
    patch(Repo, "findParticipant", async () => ({ userId: ME, conversation: { type: "DIRECT" } }));
    patch(Repo, "findActiveParticipantIds", async () => [ME, THEM]);
    patch(ChatFriendsServices, "canChat", async () => friends);
    const createMessage = mock(async (data: Record<string, unknown>) => message("m-new", { ...data, replyTo: null }));
    patch(Repo, "createMessage", createMessage);
    sockets.connect(ME);
    sockets.connect(THEM);
    return { createMessage };
};

describe("conversations: send a message", () => {
    it("saves it and sends each participant their own copy", async () => {
        const { createMessage } = directChat();

        const dto = await Conversations.sendMessage(actor, sendInput);

        expect(createMessage).toHaveBeenCalledWith({ ...sendInput, senderId: ME, replyToId: undefined });
        expect(dto).toMatchObject({ id: "m-new", isMine: true, content: "hello" });
        const copies = sockets.received.filter((r) => r.event === CHAT_SERVER_EVENTS.MESSAGE_NEW);
        expect(copies.map((c) => [c.userId, (c.data as { isMine: boolean }).isMine]).sort()).toEqual([[ME, true], [THEM, false]]);
    });

    it("returns the saved message unchanged when the client retries", async () => {
        const { createMessage } = directChat();
        patch(Repo, "findMessageByClientId", async () => message("m1", { clientMessageId: "client-new" }));

        expect((await Conversations.sendMessage(actor, sendInput)).id).toBe("m1");
        expect(createMessage).not.toHaveBeenCalled();
        expect(sockets.received).toEqual([]);
    });

    it("is a CONFLICT to reuse a client id in another conversation", async () => {
        directChat();
        patch(Repo, "findMessageByClientId", async () => message("m1", { conversationId: "other" }));

        expect((await errorOf(Conversations.sendMessage(actor, sendInput)))?.code).toBe("CONFLICT");
    });

    it("only lets friends send direct messages", async () => {
        const { createMessage } = directChat({ friends: false });

        const error = await errorOf(Conversations.sendMessage(actor, sendInput));

        expect(error?.code).toBe("FORBIDDEN");
        expect(error?.message).toBe("You can only send messages to friends.");
        expect(createMessage).not.toHaveBeenCalled();
    });

    it("is NOT_FOUND when I am not in the conversation", async () => {
        const { createMessage } = directChat();
        patch(Repo, "findParticipant", async () => null);

        expect((await errorOf(Conversations.sendMessage(actor, sendInput)))?.code).toBe("NOT_FOUND");
        expect(createMessage).not.toHaveBeenCalled();
    });

    it("refuses a reply to a message of another conversation", async () => {
        const { createMessage } = directChat();
        patch(Repo, "findMessage", async () => message("m9", { conversationId: "other" }));

        expect((await errorOf(Conversations.sendMessage(actor, { ...sendInput, replyToId: "m9" })))?.code).toBe("NOT_FOUND");
        expect(createMessage).not.toHaveBeenCalled();
    });

    it("returns the other request's row when two retries race (unique violation)", async () => {
        directChat();
        patch(Repo, "createMessage", async () => {
            throw Object.assign(new Error("Unique constraint failed"), { code: "P2002" });
        });
        const lookups = [null, message("m-raced")];
        patch(Repo, "findMessageByClientId", async () => lookups.shift());

        expect((await Conversations.sendMessage(actor, sendInput)).id).toBe("m-raced");
    });
});

describe("conversations: delete and read", () => {
    it("only the sender can delete a message", async () => {
        patch(Repo, "findMessage", async () => message("m1", { senderId: THEM }));
        const softDeleteMessage = mock(async () => ({}));
        patch(Repo, "softDeleteMessage", softDeleteMessage);

        expect((await errorOf(Conversations.deleteMessage(actor, { messageId: "m1" })))?.code).toBe("FORBIDDEN");
        expect(softDeleteMessage).not.toHaveBeenCalled();
    });

    it("soft-deletes my message and tells every participant", async () => {
        patch(Repo, "findMessage", async () => message("m1"));
        patch(Repo, "findParticipant", async () => ({ userId: ME }));
        patch(Repo, "findActiveParticipantIds", async () => [ME, THEM]);
        const softDeleteMessage = mock(async () => ({}));
        patch(Repo, "softDeleteMessage", softDeleteMessage);
        sockets.connect(ME);
        sockets.connect(THEM);

        expect(await Conversations.deleteMessage(actor, { messageId: "m1" })).toEqual({ conversationId: "c1", messageId: "m1" });
        expect(softDeleteMessage).toHaveBeenCalledWith("m1");
        expect(sockets.recipientsOf(CHAT_SERVER_EVENTS.MESSAGE_DELETED)).toEqual([ME, THEM]);
    });

    it("sends a read receipt only when the read position moved", async () => {
        patch(Repo, "findParticipant", async () => ({ userId: ME }));
        patch(Repo, "findMessage", async () => message("m1", { senderId: THEM }));
        patch(Repo, "findActiveParticipantIds", async () => [ME, THEM]);
        const counts = [0, 1];
        patch(Repo, "markRead", async () => ({ count: counts.shift() }));
        sockets.connect(THEM);

        await Conversations.markRead(actor, { conversationId: "c1", messageId: "m1" });
        expect(sockets.recipientsOf(CHAT_SERVER_EVENTS.MESSAGE_READ)).toEqual([]);

        await Conversations.markRead(actor, { conversationId: "c1", messageId: "m1" });
        expect(sockets.received.find((r) => r.event === CHAT_SERVER_EVENTS.MESSAGE_READ)?.data).toEqual({
            conversationId: "c1", userId: ME, messageId: "m1", readAt: at.toISOString(),
        });
    });
});

describe("conversations: reactions", () => {
    const reacting = ({ type = "DIRECT", friends = true } = {}) => {
        patch(Repo, "findMessage", async () => message("m1", { senderId: THEM }));
        patch(Repo, "findParticipant", async () => ({ userId: ME, conversation: { type } }));
        patch(Repo, "findActiveParticipantIds", async () => [ME, THEM]);
        patch(ChatFriendsServices, "canChat", async () => friends);
        const setReaction = mock(async (): Promise<unknown> => [{ userId: THEM, emoji: "❤️" }, { userId: ME, emoji: "👍" }]);
        patch(Repo, "setReaction", setReaction);
        sockets.connect(ME);
        sockets.connect(THEM);
        return { setReaction };
    };

    it("saves it and sends each participant their own copy", async () => {
        const { setReaction } = reacting();

        const result = await Conversations.reactToMessage(actor, { messageId: "m1", emoji: "👍" });

        expect(setReaction).toHaveBeenCalledWith("m1", ME, "👍");
        const seenBy = (mine: string) => ({
            conversationId: "c1", messageId: "m1",
            reactions: ["❤️", "👍"].map((emoji) => ({ emoji, count: 1, isMine: emoji === mine })),
        });
        expect(result).toEqual(seenBy("👍"));
        const copies = sockets.received.filter((r) => r.event === CHAT_SERVER_EVENTS.MESSAGE_REACTION);
        expect(copies).toHaveLength(2);
        expect(copies.find((c) => c.userId === ME)?.data).toEqual(seenBy("👍"));
        expect(copies.find((c) => c.userId === THEM)?.data).toEqual(seenBy("❤️"));
    });

    it("removes my reaction with null", async () => {
        const { setReaction } = reacting();
        setReaction.mockImplementation(async () => []);

        expect((await Conversations.reactToMessage(actor, { messageId: "m1", emoji: null })).reactions).toEqual([]);
        expect(setReaction).toHaveBeenCalledWith("m1", ME, null);
    });

    it("is refused for non-friends, outsiders and deleted messages, without saving", async () => {
        const { setReaction } = reacting({ friends: false });
        const react = () => errorOf(Conversations.reactToMessage(actor, { messageId: "m1", emoji: "👍" }));
        expect((await react())?.code).toBe("FORBIDDEN");

        patch(Repo, "findParticipant", async () => null);
        expect((await react())?.code).toBe("NOT_FOUND");

        patch(Repo, "findMessage", async () => message("m1", { deletedAt: at }));
        expect((await react())?.code).toBe("NOT_FOUND");
        expect(setReaction).not.toHaveBeenCalled();
        expect(sockets.received).toEqual([]);
    });

    it("is NOT_FOUND when the message is deleted while reacting", async () => {
        const { setReaction } = reacting();
        setReaction.mockImplementation(async () => null);

        expect((await errorOf(Conversations.reactToMessage(actor, { messageId: "m1", emoji: "👍" })))?.code).toBe("NOT_FOUND");
        expect(sockets.received).toEqual([]);
    });

    it("counts equal emoji in loaded messages and hides them on deleted ones", async () => {
        const reactions = [{ userId: THEM, emoji: "😂" }, { userId: ME, emoji: "😂" }, { userId: "u3", emoji: "🙏" }];
        patch(Repo, "findParticipant", async () => ({ userId: ME }));
        patch(Repo, "findMessages", async () => [message("m2", { reactions, deletedAt: at }), message("m1", { reactions })]);

        const { items } = await Conversations.listMessages(actor, { conversationId: "c1", limit: 20 } as never);

        expect(items.map((m) => m.reactions)).toEqual([
            [{ emoji: "😂", count: 2, isMine: true }, { emoji: "🙏", count: 1, isMine: false }],
            [],
        ]);
    });
});

describe("conversations: lists and pages", () => {
    it("hides a direct conversation until someone writes, but always shows groups", async () => {
        patch(Repo, "findManyForUser", async () => [
            conversation("empty-direct"),
            conversation("direct", { messages: [message("m1", { senderId: THEM })] }),
            conversation("group", { type: "GROUP", title: "Family" }),
        ]);
        patch(Repo, "countUnread", async () => 2);
        patch(ChatFriendsServices, "canChat", async () => true);

        const list = await Conversations.list(actor);

        expect(list.map((c) => c.id)).toEqual(["direct", "group"]);
        expect(list[0]).toMatchObject({ title: "2222 Test", unreadCount: 2, canSend: true });
        expect(list[0]?.lastMessage).toMatchObject({ id: "m1", isMine: false });
        expect(list[1]).toMatchObject({ title: "Family", otherUser: null });
    });

    it("shows a group's photo from its media asset, sized for chat, and none without one", async () => {
        const { MediaStorage } = await import("@/server/modules/media/media.storage");
        const { CHAT_AVATAR_SIZE } = await import("@/server/modules/media/media.avatar");
        patch(MediaStorage, "imageUrl", (key: string, size: number) => `img:${key}:${size}`);
        patch(Repo, "findManyForUser", async () => [
            conversation("with-photo", { type: "GROUP", title: "Band", avatarAsset: { storageKey: "app/groups/g1" } }),
            conversation("no-photo", { type: "GROUP", title: "Family" }),
        ]);
        patch(Repo, "countUnread", async () => 0);

        const list = await Conversations.list(actor);

        expect(list.find((c) => c.id === "with-photo")?.avatar).toBe(`img:app/groups/g1:${CHAT_AVATAR_SIZE}`);
        expect(list.find((c) => c.id === "no-photo")?.avatar).toBeNull();
    });

    it("pages newest-first rows into oldest-first items with a cursor", async () => {
        patch(Repo, "findParticipant", async () => ({ userId: ME }));
        const findMessages = mock(async () => [message("m3"), message("m2"), message("m1")]); // limit + 1 rows
        patch(Repo, "findMessages", findMessages);

        const page = await Conversations.listMessages(actor, { conversationId: "c1", limit: 2 } as never);

        expect(findMessages).toHaveBeenCalledWith("c1", 2, undefined);
        expect(page.items.map((m) => m.id)).toEqual(["m2", "m3"]);
        expect(page).toMatchObject({ hasMore: true, nextCursor: "m2" });
    });

    it("hides the text of a deleted message", async () => {
        patch(Repo, "findParticipant", async () => ({ userId: ME }));
        patch(Repo, "findMessages", async () => [message("m1", { deletedAt: at })]);

        const page = await Conversations.listMessages(actor, { conversationId: "c1", limit: 20 } as never);

        expect(page.items[0]).toMatchObject({ content: null, isDeleted: true });
        expect(page).toMatchObject({ hasMore: false, nextCursor: null });
    });

    it("refuses a cursor from another conversation", async () => {
        patch(Repo, "findParticipant", async () => ({ userId: ME }));
        patch(Repo, "findMessage", async () => message("m9", { conversationId: "other" }));

        expect((await errorOf(Conversations.listMessages(actor, { conversationId: "c1", limit: 20, cursor: "m9" } as never)))?.code).toBe("NOT_FOUND");
    });
});

describe("conversations: open a direct chat", () => {
    it("only with a friend", async () => {
        patch(ChatFriendsServices, "canChat", async () => false);
        const createDirect = mock(async () => conversation("c1"));
        patch(Repo, "createDirect", createDirect);

        expect((await errorOf(Conversations.openDirect(actor, { userId: THEM })))?.code).toBe("FORBIDDEN");
        expect(createDirect).not.toHaveBeenCalled();
    });

    it("creates it once with the ordered pair key, and reuses the row when both users open it at once", async () => {
        patch(ChatFriendsServices, "canChat", async () => true);
        const lookups = [null, { id: "c1" }];
        const findByDirectKey = mock(async () => lookups.shift());
        patch(Repo, "findByDirectKey", findByDirectKey);
        patch(Repo, "createDirect", async () => {
            throw Object.assign(new Error("Unique constraint failed"), { code: "P2002" });
        });
        patch(Repo, "findForUser", async () => conversation("c1"));
        patch(Repo, "countUnread", async () => 0);

        expect((await Conversations.openDirect(actor, { userId: THEM })).id).toBe("c1");
        expect(findByDirectKey).toHaveBeenCalledWith(`${ME}:${THEM}`);
    });
});
