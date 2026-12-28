import { afterEach, describe, expect, it } from "bun:test";
import { z } from "zod";
import { createPatcher, errorOf } from "@/server/utils/util.testHelpers";

Reflect.set(process.env, "NODE_ENV", "test");
process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/test";
process.env.UPSTASH_REDIS_REST_URL ??= "https://redis.test";
process.env.UPSTASH_REDIS_REST_TOKEN ??= "test-token";

// Loads .env before any shared schema reads process.env (same as server.ts)
await import("@/server/config/config.env");

const [
    { describeProcedures, createCaller, stubSession, SESSION_USER, SESSION_DEVICE },
    { getChatMessage },
    { ChatFriendsServices: Friends },
    { ChatConversationsServices: Conversations },
    { consumeWsTicket },
    { zodValidationMessageContent, getChatConversationsValidation },
    { zodSanitizeInput },
] = await Promise.all([
    import("@/server/server/trpc/trpc.test.utils"),
    import("@/server/locales/chat/locale.chat"),
    import("./friends/friends.services"),
    import("./conversations/conversations.services"),
    import("@/server/utils/util.wsTicket"),
    import("@workspace/shared/schema/chat"),
    import("@workspace/shared/schema/common"),
]);

const USER = "22222222-2222-4222-8222-222222222222";
const ID = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
const CLIENT_ID = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";

describeProcedures(
    "chat router",
    [
        // ----- friends
        { path: "chat.friends.overview", service: Friends, method: "overview" },
        { path: "chat.friends.search", service: Friends, method: "search", input: { query: "friend@example.test" }, invalid: { query: "" } },
        {
            path: "chat.friends.sendRequest", service: Friends, method: "sendRequest", input: { userId: USER }, invalid: { userId: "x" },
            result: { friendshipId: ID, accepted: false }, message: "requestSent",
        },
        {
            // Sending a request back to someone who already asked accepts theirs: the message says so
            path: "chat.friends.sendRequest", service: Friends, method: "sendRequest", input: { userId: USER },
            result: { friendshipId: ID, accepted: true }, message: "requestAccepted",
        },
        {
            path: "chat.friends.respond", service: Friends, method: "respond", input: { friendshipId: ID, action: "ACCEPT" },
            invalid: { friendshipId: ID, action: "MAYBE" }, message: "requestAccepted",
        },
        { path: "chat.friends.respond", service: Friends, method: "respond", input: { friendshipId: ID, action: "DECLINE" }, message: "requestDeclined" },
        { path: "chat.friends.cancel", service: Friends, method: "cancel", input: { friendshipId: ID }, invalid: {}, message: "requestCancelled" },
        {
            path: "chat.friends.markAcceptancesSeen", service: Friends, method: "markAcceptancesSeen",
            input: { friendshipIds: [ID] }, invalid: { friendshipIds: [] },
        },
        { path: "chat.friends.remove", service: Friends, method: "remove", input: { userId: USER }, invalid: { userId: "" }, message: "friendRemoved" },
        { path: "chat.friends.block", service: Friends, method: "block", input: { userId: USER }, invalid: {}, message: "userBlocked" },
        { path: "chat.friends.unblock", service: Friends, method: "unblock", input: { userId: USER }, invalid: {}, message: "userUnblocked" },

        // ----- conversations
        { path: "chat.conversations.list", service: Conversations, method: "list" },
        { path: "chat.conversations.get", service: Conversations, method: "get", input: { conversationId: ID }, invalid: { conversationId: "x" } },
        { path: "chat.conversations.openDirect", service: Conversations, method: "openDirect", input: { userId: USER }, invalid: {} },
        {
            path: "chat.conversations.listMessages", service: Conversations, method: "listMessages",
            input: { conversationId: ID, limit: 30 }, invalid: { conversationId: ID, limit: 0 },
        },
        {
            path: "chat.conversations.sendMessage", service: Conversations, method: "sendMessage",
            input: { conversationId: ID, content: "hello", clientMessageId: CLIENT_ID },
            invalid: { conversationId: ID, content: "   ", clientMessageId: CLIENT_ID }, // blank message
        },
        {
            // Files need no text
            path: "chat.conversations.sendMessage", service: Conversations, method: "sendMessage",
            input: { conversationId: ID, clientMessageId: CLIENT_ID, attachments: [{ source: "DEVICE_UPLOAD", assetId: ID, saveToLibrary: true }] },
            invalid: { conversationId: ID, clientMessageId: CLIENT_ID, attachments: [{ source: "INTERNET", assetId: ID }] },
        },
        { path: "chat.conversations.markRead", service: Conversations, method: "markRead", input: { conversationId: ID, messageId: ID }, invalid: { conversationId: ID } },
        {
            path: "chat.conversations.reactToMessage", service: Conversations, method: "reactToMessage",
            input: { messageId: ID, emoji: "👍" }, invalid: { messageId: ID, emoji: "🍕" }, // not one of the offered emoji
        },
        {
            path: "chat.conversations.deleteMessage", service: Conversations, method: "deleteMessage",
            input: { messageId: ID }, invalid: {}, message: "messageDeleted",
        },
    ],
    { get: getChatMessage as never, logTag: "[chat]" }
);

/**
 * An in-memory Upstash REST server behind fetch. The redis client auto-pipelines commands,
 * so its methods cannot be replaced; answering its HTTP calls also keeps the test off the network.
 */
const fakeUpstash = (patch: ReturnType<typeof createPatcher>["patch"]) => {
    const store = new Map<string, { value: string; ex?: number }>();
    const commands: string[][] = [];
    const run = ([name = "", key = "", value = "", option, seconds]: string[]) => {
        commands.push([name, key, value, option ?? "", seconds ?? ""].filter(Boolean));
        switch (name.toLowerCase()) {
            case "set":
                store.set(key, { value, ex: option?.toLowerCase() === "ex" ? Number(seconds) : undefined });
                return "OK";
            case "getdel": {
                const entry = store.get(key);
                store.delete(key);
                return entry?.value ?? null;
            }
            default:
                throw new Error(`fake Upstash: unsupported command ${name}`);
        }
    };
    patch(globalThis, "fetch", async (_url: unknown, init?: RequestInit) => {
        const body = JSON.parse(String(init?.body)) as string[] | string[][];
        const result = Array.isArray(body[0])
            ? (body as string[][]).map((command) => ({ result: run(command) }))
            : { result: run(body as string[]) };
        return new Response(JSON.stringify(result), { headers: { "content-type": "application/json" } });
    });
    return { store, commands };
};

describe("message text", () => {
    const send = (content: string) => zodValidationMessageContent.safeParse(content);

    it("may contain links", () => {
        for (const text of ["https://example.com/a?b=1&c=2", "ເບິ່ງ http://example.com", "www.example.com"]) {
            expect(send(text).success).toBe(true);
        }
    });

    it("may not contain HTML", () => {
        expect(send("<b>hi</b>").success).toBe(false);
        expect(send('<a href="https://example.com">x</a>').success).toBe(false);
    });

    it("is the exception: other text inputs still refuse links and HTML", () => {
        const text = zodSanitizeInput("Note")(z.string());
        expect(text.safeParse("plain").success).toBe(true);
        for (const refused of ["https://example.com", "www.example.com", "<b>"]) {
            expect(text.safeParse(refused).success).toBe(false);
        }
    });
});

describe("chat.conversations.wsTicket", () => {
    const { patch, restore } = createPatcher();
    afterEach(restore);

    it("issues a one-time ticket bound to the session user and device, valid for 30 s", async () => {
        stubSession(patch);
        const upstash = fakeUpstash(patch);

        const { ticket, userId } = (await createCaller().app.chat.conversations.wsTicket()) as { ticket: string; userId: string };

        expect(userId).toBe(SESSION_USER);
        const entries = [...upstash.store];
        expect(entries).toHaveLength(1);
        const [key, entry] = entries[0] ?? ["", undefined];
        expect(key?.startsWith("auth:ws_ticket:")).toBe(true);
        expect(key).not.toContain(ticket); // stored under a hash, not the ticket itself
        expect(entry?.ex).toBe(30);
        expect(JSON.parse(entry?.value ?? "")).toEqual({ userId: SESSION_USER, deviceId: SESSION_DEVICE });

        expect(await consumeWsTicket(ticket)).toEqual({ userId: SESSION_USER, deviceId: SESSION_DEVICE });
        expect(await consumeWsTicket(ticket)).toBeNull(); // works once
    });

    it("refuses a session without a device, and a caller who is not signed in", async () => {
        const upstash = fakeUpstash(patch);

        stubSession(patch, { deviceId: "" });
        expect((await errorOf(createCaller().app.chat.conversations.wsTicket()))?.code).toBe("UNAUTHORIZED");

        stubSession(patch, null);
        expect((await errorOf(createCaller().app.chat.conversations.wsTicket()))?.code).toBe("UNAUTHORIZED");
        expect(upstash.commands).toEqual([]);
    });
});

describe("files of a message", () => {
    const lo = getChatConversationsValidation("lo").zodValidationSendMessage;
    const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
    const send = (attachments: unknown[], content?: string) =>
        lo.safeParse({ conversationId: ID, clientMessageId: CLIENT_ID, content, attachments });
    const files = (count: number) => Array.from({ length: count }, (_, n) => ({ source: "MYLIFE_LIBRARY", assetId: uuid(n) }));
    const problem = (result: ReturnType<typeof send>) => result.error?.issues[0]?.message;

    it("are up to 10, with or without text", () => {
        expect(send(files(10)).success).toBe(true);
        expect(send(files(1), "ເບິ່ງຮູບນີ້").success).toBe(true);
        expect(problem(send(files(11)))).toBe("ຂໍ້ຄວາມໜຶ່ງມີໄດ້ບໍ່ເກີນ 10 ໄຟລ໌");
    });

    it("cannot be the same one twice, and a message without files needs text", () => {
        expect(problem(send([...files(1), ...files(1)]))).toBe("ເລືອກໄຟລ໌ດຽວກັນຊ້ຳ");
        expect(problem(send([]))).toBe("ກະລຸນາລະບຸ ຂໍ້ຄວາມ");
    });

    it("are only ids: an address, type, size or sender from the client is dropped", () => {
        const result = lo.parse({
            conversationId: ID, clientMessageId: CLIENT_ID, senderId: USER,
            attachments: [{ source: "DEVICE_UPLOAD", assetId: ID, url: "https://evil.test/x", mimeType: "text/html", ownerId: USER }],
        });
        expect(result).toEqual({
            conversationId: ID, clientMessageId: CLIENT_ID, content: "",
            attachments: [{ source: "DEVICE_UPLOAD", assetId: ID, saveToLibrary: false }],
        });
    });
});
