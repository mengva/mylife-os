import { afterEach, describe, expect, it, mock } from "bun:test";
import { createPatcher, errorOf, fakeSockets } from "@/server/utils/util.testHelpers";

Reflect.set(process.env, "NODE_ENV", "test");
process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/test";
process.env.UPSTASH_REDIS_REST_URL ??= "https://redis.test";
process.env.UPSTASH_REDIS_REST_TOKEN ??= "test-token";

// Loads .env before any shared schema reads process.env (same as server.ts)
await import("@/server/config/config.env");

const [{ ChatFriendsServices: Friends }, { ChatFriendsRepository: Repo }, { CHAT_SERVER_EVENTS }] = await Promise.all([
    import("./friends.services"),
    import("./friends.repository"),
    import("@workspace/shared/schema/chat"),
]);

const ME = "11111111-1111-4111-8111-111111111111";
const THEM = "22222222-2222-4222-8222-222222222222";
const OTHER = "33333333-3333-4333-8333-333333333333";
const actor = { userId: ME, locale: "en" as const };
const DAY = 24 * 60 * 60 * 1000;

const user = (id: string, firstName = id.slice(0, 4)) => ({ id, firstName, lastName: "Test", profile: null });
const pair = (extra: Record<string, unknown> = {}) => ({
    id: "f1", userAId: ME, userBId: THEM, userA: user(ME, "Me"), userB: user(THEM, "Them"),
    status: "PENDING", requestedById: ME, respondedAt: null, updatedAt: new Date(), ...extra,
});

const { patch, restore } = createPatcher();
const sockets = fakeSockets();
afterEach(() => {
    restore();
    sockets.close();
});

/** Target exists, nobody blocked anyone; writes are recorded. */
const sendRequestSetup = (existing: Record<string, unknown> | null) => {
    patch(Repo, "findActiveUser", async (id: string) => user(id));
    patch(Repo, "isBlockedEitherWay", async () => false);
    patch(Repo, "findPair", async () => (existing ? pair(existing) : null));
    const create = mock(async () => ({ id: "f-new" }));
    const update = mock(async () => ({}));
    patch(Repo, "create", create);
    patch(Repo, "update", update);
    sockets.connect(ME);
    sockets.connect(THEM);
    sockets.connect(OTHER);
    return { create, update };
};

describe("friends: send a request", () => {
    it("creates a new request and tells both users (nobody else)", async () => {
        const { create } = sendRequestSetup(null);

        expect(await Friends.sendRequest(actor, { userId: THEM })).toEqual({ friendshipId: "f-new", accepted: false });
        expect(create).toHaveBeenCalledWith(ME, THEM);
        expect(sockets.recipientsOf(CHAT_SERVER_EVENTS.FRIENDS_CHANGED)).toEqual([ME, THEM]);
    });

    it("refuses to add yourself, before looking anyone up", async () => {
        const findActiveUser = mock(async () => user(ME));
        patch(Repo, "findActiveUser", findActiveUser);

        expect((await errorOf(Friends.sendRequest(actor, { userId: ME })))?.code).toBe("BAD_REQUEST");
        expect(findActiveUser).not.toHaveBeenCalled();
    });

    it("refuses when either user blocked the other", async () => {
        const { create } = sendRequestSetup(null);
        patch(Repo, "isBlockedEitherWay", async () => true);

        expect((await errorOf(Friends.sendRequest(actor, { userId: THEM })))?.code).toBe("FORBIDDEN");
        expect(create).not.toHaveBeenCalled();
        expect(sockets.received).toEqual([]);
    });

    it("is NOT_FOUND for a deactivated or deleted user", async () => {
        patch(Repo, "findActiveUser", async () => null);

        expect((await errorOf(Friends.sendRequest(actor, { userId: THEM })))?.code).toBe("NOT_FOUND");
    });

    it("accepts their pending request when I send one back", async () => {
        const { create, update } = sendRequestSetup({ status: "PENDING", requestedById: THEM });

        expect(await Friends.sendRequest(actor, { userId: THEM })).toEqual({ friendshipId: "f1", accepted: true });
        expect(update).toHaveBeenCalledWith("f1", { status: "ACCEPTED", respondedAt: expect.any(Date) });
        expect(create).not.toHaveBeenCalled();
    });

    it("is a CONFLICT to ask twice or to ask a friend", async () => {
        sendRequestSetup({ status: "PENDING", requestedById: ME });
        expect((await errorOf(Friends.sendRequest(actor, { userId: THEM })))?.code).toBe("CONFLICT");

        patch(Repo, "findPair", async () => pair({ status: "ACCEPTED" }));
        expect((await errorOf(Friends.sendRequest(actor, { userId: THEM })))?.code).toBe("CONFLICT");
    });

    it("makes a declined person wait 7 days before asking again", async () => {
        const { update } = sendRequestSetup({ status: "DECLINED", requestedById: ME, respondedAt: new Date(Date.now() - 6 * DAY) });
        expect((await errorOf(Friends.sendRequest(actor, { userId: THEM })))?.code).toBe("TOO_MANY_REQUESTS");
        expect(update).not.toHaveBeenCalled();

        patch(Repo, "findPair", async () => pair({ status: "DECLINED", requestedById: ME, respondedAt: new Date(Date.now() - 8 * DAY) }));
        expect(await Friends.sendRequest(actor, { userId: THEM })).toEqual({ friendshipId: "f1", accepted: false });
        expect(update).toHaveBeenCalledWith("f1", { status: "PENDING", requestedBy: { connect: { id: ME } }, respondedAt: null });
    });

    it("lets the person who declined ask right away", async () => {
        const { update } = sendRequestSetup({ status: "DECLINED", requestedById: THEM, respondedAt: new Date() });

        await Friends.sendRequest(actor, { userId: THEM });

        expect(update).toHaveBeenCalledTimes(1);
    });
});

describe("friends: respond and cancel", () => {
    it("only the person who received the request can answer it", async () => {
        const update = mock(async () => ({}));
        patch(Repo, "update", update);

        patch(Repo, "findById", async () => pair({ requestedById: ME })); // my own request
        expect((await errorOf(Friends.respond(actor, { friendshipId: "f1", action: "ACCEPT" })))?.code).toBe("NOT_FOUND");

        patch(Repo, "findById", async () => pair({ userAId: THEM, userBId: OTHER, requestedById: OTHER })); // not mine at all
        expect((await errorOf(Friends.respond(actor, { friendshipId: "f1", action: "ACCEPT" })))?.code).toBe("NOT_FOUND");

        expect(update).not.toHaveBeenCalled();
    });

    it("declining stores DECLINED with the time, and tells both users", async () => {
        patch(Repo, "findById", async () => pair({ requestedById: THEM }));
        const update = mock(async () => ({}));
        patch(Repo, "update", update);
        sockets.connect(ME);
        sockets.connect(THEM);

        await Friends.respond(actor, { friendshipId: "f1", action: "DECLINE" });

        expect(update).toHaveBeenCalledWith("f1", { status: "DECLINED", respondedAt: expect.any(Date) });
        expect(sockets.recipientsOf(CHAT_SERVER_EVENTS.FRIENDS_CHANGED)).toEqual([ME, THEM]);
    });

    it("only the requester can cancel a pending request", async () => {
        const remove = mock(async () => ({}));
        patch(Repo, "delete", remove);

        patch(Repo, "findById", async () => pair({ requestedById: THEM }));
        expect((await errorOf(Friends.cancel(actor, { friendshipId: "f1" })))?.code).toBe("NOT_FOUND");
        expect(remove).not.toHaveBeenCalled();

        patch(Repo, "findById", async () => pair({ requestedById: ME }));
        expect(await Friends.cancel(actor, { friendshipId: "f1" })).toEqual({ friendshipId: "f1" });
        expect(remove).toHaveBeenCalledWith("f1");
    });
});

describe("friends: accepted requests the sender has not seen", () => {
    const overviewOf = async (row: Record<string, unknown>) => {
        patch(Repo, "findAllForUser", async () => [pair(row)]);
        patch(Repo, "findBlockedUsers", async () => []);
        return Friends.overview(actor);
    };

    it("lists my accepted request until I have seen it", async () => {
        const unseen = await overviewOf({ status: "ACCEPTED", requestedById: ME, acceptanceSeenAt: null });
        expect(unseen.acceptedRequests).toMatchObject([{ friendshipId: "f1", user: { id: THEM } }]);

        const seen = await overviewOf({ status: "ACCEPTED", requestedById: ME, acceptanceSeenAt: new Date() });
        expect(seen.acceptedRequests).toEqual([]);
        expect(seen.friends).toHaveLength(1);
    });

    it("says nothing about a request I accepted, a pending one or a declined one", async () => {
        for (const row of [
            { status: "ACCEPTED", requestedById: THEM },
            { status: "PENDING", requestedById: ME },
            { status: "DECLINED", requestedById: ME },
        ]) {
            expect((await overviewOf({ ...row, acceptanceSeenAt: null })).acceptedRequests).toEqual([]);
        }
    });

    it("marks them as seen for me only, and tells only my own devices", async () => {
        const mark = mock(async () => ({ count: 1 }));
        patch(Repo, "markAcceptancesSeen", mark);
        sockets.connect(ME);
        sockets.connect(THEM);

        expect(await Friends.markAcceptancesSeen(actor, { friendshipIds: ["f1"] })).toEqual({ count: 1 });
        expect(mark).toHaveBeenCalledWith(ME, ["f1"]);
        expect(sockets.recipientsOf(CHAT_SERVER_EVENTS.FRIENDS_CHANGED)).toEqual([ME]);
    });

    it("tells nobody when nothing changed", async () => {
        patch(Repo, "markAcceptancesSeen", async () => ({ count: 0 }));
        sockets.connect(ME);

        await Friends.markAcceptancesSeen(actor, { friendshipIds: ["f1"] });

        expect(sockets.received).toEqual([]);
    });
});

describe("friends: search and chat rules", () => {
    const searchSetup = (blocks: { theyBlockedMe?: boolean; iBlockedThem?: boolean }, found: Record<string, unknown> | null) => {
        patch(Repo, "findActiveUserByEmail", async () => user(THEM));
        patch(Repo, "findBlock", async (blocker: string) =>
            (blocker === THEM && blocks.theyBlockedMe) || (blocker === ME && blocks.iBlockedThem) ? { id: "b1" } : null
        );
        patch(Repo, "findPair", async () => (found ? pair(found) : null));
    };

    it("hides users who blocked me", async () => {
        searchSetup({ theyBlockedMe: true }, null);
        expect(await Friends.search(actor, { query: "them@example.test" })).toBeNull();
    });

    it("never returns myself", async () => {
        patch(Repo, "findActiveUserByEmail", async () => user(ME));
        expect(await Friends.search(actor, { query: "me@example.test" })).toBeNull();
    });

    it("reports the relation from my side", async () => {
        searchSetup({}, { status: "PENDING", requestedById: THEM });
        expect(await Friends.search(actor, { query: "them@example.test" })).toMatchObject({ relation: "REQUEST_RECEIVED", friendshipId: "f1" });

        searchSetup({ iBlockedThem: true }, { status: "ACCEPTED" });
        expect(await Friends.search(actor, { query: "them@example.test" })).toMatchObject({ relation: "BLOCKED", friendshipId: null });
    });

    it("searches by phone in the stored +85620 format too", async () => {
        const findActiveUserByPhone = mock(async () => null);
        patch(Repo, "findActiveUserByPhone", findActiveUserByPhone);

        await Friends.search(actor, { query: "020 5555 1234" });

        expect(findActiveUserByPhone).toHaveBeenCalledWith(["020 5555 1234", "+8562055551234"]);
    });

    it("only lets accepted friends who did not block each other chat", async () => {
        patch(Repo, "findPair", async () => pair({ status: "ACCEPTED" }));
        patch(Repo, "isBlockedEitherWay", async () => false);
        expect(await Friends.canChat(ME, THEM)).toBe(true);

        patch(Repo, "isBlockedEitherWay", async () => true);
        expect(await Friends.canChat(ME, THEM)).toBe(false);

        patch(Repo, "findPair", async () => pair({ status: "PENDING" }));
        patch(Repo, "isBlockedEitherWay", async () => false);
        expect(await Friends.canChat(ME, THEM)).toBe(false);
    });
});

describe("friends: who is told that someone is online", () => {
    /** What `search` and `overview` say about THEM, who is online. */
    const seen = async (row: Record<string, unknown> | null, { iBlockedThem = false } = {}) => {
        sockets.connect(THEM);
        patch(Repo, "findActiveUserByEmail", async () => user(THEM));
        patch(Repo, "findBlock", async (blocker: string) => (iBlockedThem && blocker === ME ? { id: "b1" } : null));
        patch(Repo, "findPair", async () => (row ? pair(row) : null));
        patch(Repo, "findAllForUser", async () => (row ? [pair(row)] : []));
        patch(Repo, "findBlockedUsers", async () => (iBlockedThem ? [{ blocked: user(THEM) }] : []));
        const found = await Friends.search(actor, { query: "them@example.test" });
        const { friends, incoming, outgoing, blocked } = await Friends.overview(actor);
        const listed = [...[...friends, ...incoming, ...outgoing].map((entry) => entry.user), ...blocked];
        return { relation: found?.relation, found: found?.user.isOnline, listed: listed.map((entry) => entry.isOnline) };
    };

    it("a friend is", async () => {
        expect(await seen({ status: "ACCEPTED" })).toEqual({ relation: "FRIEND", found: true, listed: [true] });
    });

    it("a stranger who knows the email is not", async () => {
        expect(await seen(null)).toEqual({ relation: "NONE", found: false, listed: [] });
    });

    it("someone who only asked, or was asked or declined, is not", async () => {
        expect(await seen({ status: "PENDING", requestedById: ME })).toEqual({ relation: "REQUEST_SENT", found: false, listed: [false] });
        expect(await seen({ status: "PENDING", requestedById: THEM })).toEqual({ relation: "REQUEST_RECEIVED", found: false, listed: [false] });
        expect(await seen({ status: "DECLINED", requestedById: ME })).toEqual({ relation: "NONE", found: false, listed: [] });
    });

    it("the one who blocked is not", async () => {
        expect(await seen(null, { iBlockedThem: true })).toEqual({ relation: "BLOCKED", found: false, listed: [false] });
    });
});
