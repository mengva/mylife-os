import {
    CHAT_SERVER_EVENTS,
    type FriendRelation,
    type ZodValidationBlockUser,
    type ZodValidationCancelFriendRequest,
    type ZodValidationMarkAcceptancesSeen,
    type ZodValidationRemoveFriend,
    type ZodValidationRespondFriendRequest,
    type ZodValidationSearchFriends,
    type ZodValidationSendFriendRequest,
    type ZodValidationUnblockUser,
} from "@workspace/shared/schema/chat";
import { normalizeLaoMobile } from "@workspace/shared/schema/auth";
import { sendToUsers } from "@/server/utils/util.wsRegistry";
import { chatError, toChatUserDto, type ChatActor, type ChatUserRow } from "../chat.utils";
import { ChatFriendsRepository as Repo, type FriendshipRow } from "./friends.repository";
import type { FriendDto, FriendRequestDto, FriendSearchResultDto, FriendsOverviewDto } from "./friends.type";

/** After a decline, the same person must wait this long before asking again. */
const REQUEST_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;

const otherUserOf = (row: FriendshipRow, me: string): ChatUserRow => (row.userAId === me ? row.userB : row.userA);

const toRequestDto = (row: FriendshipRow, me: string): FriendRequestDto => ({
    friendshipId: row.id,
    user: toChatUserDto(otherUserOf(row, me), false),
    createdAt: row.updatedAt.toISOString(),
});

/** Tells both users to reload their friends data. */
const notifyFriendsChanged = (userIds: string[]) => sendToUsers(userIds, CHAT_SERVER_EVENTS.FRIENDS_CHANGED, {});

export class ChatFriendsServices {
    static async overview(actor: ChatActor): Promise<FriendsOverviewDto> {
        const [rows, blocks] = await Promise.all([
            Repo.findAllForUser(actor.userId),
            Repo.findBlockedUsers(actor.userId),
        ]);

        const friends: FriendDto[] = [];
        const incoming: FriendRequestDto[] = [];
        const outgoing: FriendRequestDto[] = [];
        const acceptedRequests: FriendDto[] = [];

        for (const row of rows) {
            if (row.status === "ACCEPTED") {
                const friend: FriendDto = {
                    friendshipId: row.id,
                    user: toChatUserDto(otherUserOf(row, actor.userId), true),
                    since: (row.respondedAt ?? row.updatedAt).toISOString(),
                };
                friends.push(friend);
                if (row.requestedById === actor.userId && !row.acceptanceSeenAt) acceptedRequests.push(friend);
            } else if (row.status === "PENDING") {
                (row.requestedById === actor.userId ? outgoing : incoming).push(toRequestDto(row, actor.userId));
            }
        }

        friends.sort((a, b) => a.user.displayName.localeCompare(b.user.displayName));

        return { friends, incoming, outgoing, acceptedRequests, blocked: blocks.map((b) => toChatUserDto(b.blocked, false)) };
    }

    /** Exact match on email or phone. Never lists users, and hides users who blocked the caller. */
    static async search(actor: ChatActor, input: ZodValidationSearchFriends): Promise<FriendSearchResultDto | null> {
        const query = input.query.trim();
        const user = query.includes("@")
            ? await Repo.findActiveUserByEmail(query.toLowerCase())
            : await Repo.findActiveUserByPhone([...new Set([query, normalizeLaoMobile(query)])]);

        if (!user || user.id === actor.userId) return null;

        const [theyBlockedMe, iBlockedThem, pair] = await Promise.all([
            Repo.findBlock(user.id, actor.userId),
            Repo.findBlock(actor.userId, user.id),
            Repo.findPair(actor.userId, user.id),
        ]);
        if (theyBlockedMe) return null;

        let relation: FriendRelation = "NONE";
        let friendshipId: string | null = null;
        if (iBlockedThem) {
            relation = "BLOCKED";
        } else if (pair?.status === "ACCEPTED") {
            relation = "FRIEND";
            friendshipId = pair.id;
        } else if (pair?.status === "PENDING") {
            relation = pair.requestedById === actor.userId ? "REQUEST_SENT" : "REQUEST_RECEIVED";
            friendshipId = pair.id;
        }

        return { user: toChatUserDto(user, relation === "FRIEND"), relation, friendshipId };
    }

    static async sendRequest(actor: ChatActor, input: ZodValidationSendFriendRequest): Promise<{ friendshipId: string; accepted: boolean }> {
        if (input.userId === actor.userId) chatError(actor, "cannotAddSelf", "BAD_REQUEST");

        const target = await Repo.findActiveUser(input.userId);
        if (!target) return chatError(actor, "userNotFound", "NOT_FOUND");
        if (await Repo.isBlockedEitherWay(actor.userId, target.id)) chatError(actor, "cannotRequest", "FORBIDDEN");

        const pair = await Repo.findPair(actor.userId, target.id);
        let result: { friendshipId: string; accepted: boolean };

        if (!pair) {
            const created = await Repo.create(actor.userId, target.id);
            result = { friendshipId: created.id, accepted: false };
        } else if (pair.status === "ACCEPTED") {
            return chatError(actor, "alreadyFriends", "CONFLICT");
        } else if (pair.status === "PENDING") {
            if (pair.requestedById === actor.userId) return chatError(actor, "requestAlreadySent", "CONFLICT");
            // They already asked me: sending a request back accepts theirs.
            await Repo.update(pair.id, { status: "ACCEPTED", respondedAt: new Date() });
            result = { friendshipId: pair.id, accepted: true };
        } else {
            // DECLINED: the person who was declined waits before asking again.
            const declinedAt = (pair.respondedAt ?? pair.updatedAt).getTime();
            if (pair.requestedById === actor.userId && Date.now() - declinedAt < REQUEST_COOLDOWN_MS) {
                return chatError(actor, "requestCooldown", "TOO_MANY_REQUESTS");
            }
            await Repo.update(pair.id, {
                status: "PENDING",
                requestedBy: { connect: { id: actor.userId } },
                respondedAt: null,
            });
            result = { friendshipId: pair.id, accepted: false };
        }

        notifyFriendsChanged([actor.userId, target.id]);
        return result;
    }

    static async respond(actor: ChatActor, input: ZodValidationRespondFriendRequest): Promise<{ friendshipId: string }> {
        const row = await Repo.findById(input.friendshipId);
        const isParty = row && (row.userAId === actor.userId || row.userBId === actor.userId);
        if (!row || !isParty || row.status !== "PENDING" || row.requestedById === actor.userId) {
            return chatError(actor, "requestNotFound", "NOT_FOUND");
        }

        await Repo.update(row.id, {
            status: input.action === "ACCEPT" ? "ACCEPTED" : "DECLINED",
            respondedAt: new Date(),
        });
        notifyFriendsChanged([row.userAId, row.userBId]);
        return { friendshipId: row.id };
    }

    static async cancel(actor: ChatActor, input: ZodValidationCancelFriendRequest): Promise<{ friendshipId: string }> {
        const row = await Repo.findById(input.friendshipId);
        if (!row || row.status !== "PENDING" || row.requestedById !== actor.userId) {
            return chatError(actor, "requestNotFound", "NOT_FOUND");
        }
        await Repo.delete(row.id);
        notifyFriendsChanged([row.userAId, row.userBId]);
        return { friendshipId: row.id };
    }

    /** The caller has seen that these requests were accepted. Ids that are not theirs are ignored. */
    static async markAcceptancesSeen(actor: ChatActor, input: ZodValidationMarkAcceptancesSeen): Promise<{ count: number }> {
        const { count } = await Repo.markAcceptancesSeen(actor.userId, input.friendshipIds);
        // Clears the notification on the caller's other devices. The friend is not told.
        if (count > 0) notifyFriendsChanged([actor.userId]);
        return { count };
    }

    static async remove(actor: ChatActor, input: ZodValidationRemoveFriend): Promise<{ userId: string }> {
        const pair = await Repo.findPair(actor.userId, input.userId);
        if (!pair || pair.status !== "ACCEPTED") return chatError(actor, "notFriends", "NOT_FOUND");
        await Repo.delete(pair.id);
        notifyFriendsChanged([actor.userId, input.userId]);
        return { userId: input.userId };
    }

    static async block(actor: ChatActor, input: ZodValidationBlockUser): Promise<{ userId: string }> {
        if (input.userId === actor.userId) chatError(actor, "cannotBlockSelf", "BAD_REQUEST");
        const target = await Repo.findActiveUser(input.userId);
        if (!target) return chatError(actor, "userNotFound", "NOT_FOUND");
        await Repo.blockAndUnfriend(actor.userId, target.id);
        notifyFriendsChanged([actor.userId, target.id]);
        return { userId: target.id };
    }

    static async unblock(actor: ChatActor, input: ZodValidationUnblockUser): Promise<{ userId: string }> {
        await Repo.deleteBlock(actor.userId, input.userId);
        notifyFriendsChanged([actor.userId]);
        return { userId: input.userId };
    }

    // ------------------------------------------------- used by other chat features

    /** True when both users are accepted friends and neither blocked the other. */
    static async canChat(a: string, b: string): Promise<boolean> {
        const [pair, blocked] = await Promise.all([Repo.findPair(a, b), Repo.isBlockedEitherWay(a, b)]);
        return pair?.status === "ACCEPTED" && !blocked;
    }

    static findFriendIds(userId: string): Promise<string[]> {
        return Repo.findFriendIds(userId);
    }
}
