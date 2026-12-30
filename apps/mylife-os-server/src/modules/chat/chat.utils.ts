import { TRPCError } from "@trpc/server";
import type { MyContext } from "@/server/server/trpc/trpc.context";
import { AppError } from "@/server/utils/util.errors";
import { tRPCErrorHelper } from "@/server/utils/util.handleTRPCError";
import type { ErrorCode } from "@/server/utils/util.variable";
import { getChatMessage, type ChatMessageKey } from "@/server/locales/chat/locale.chat";
import type { Locale } from "@workspace/shared/locale/common";
import { CHAT_AVATAR_SIZE, toAvatarUrl, type AvatarSource } from "@/server/modules/media/media.avatar";
import { isUserOnline } from "@/server/utils/util.wsRegistry";

// Helpers shared by every chat feature (services and controllers).

/** Who is calling and in which language. */
export interface ChatActor {
    userId: string;
    locale: Locale;
}

export const toChatActor = (ctx: MyContext): ChatActor => ({
    userId: ctx.userInfo.userId,
    locale: ctx.locale,
});

/** Throws a localized AppError (mapped to a TRPCError by `runChat`). */
export const chatError = (actor: ChatActor, key: ChatMessageKey, code: ErrorCode): never => {
    throw new AppError(getChatMessage(actor.locale, key), code);
};

/**
 * Runs a chat controller call. AppError keeps its code and message; any other error
 * is logged and returned as a generic message, so database details never reach the client.
 */
export const runChat = async <T>(actor: ChatActor, handler: () => Promise<T>): Promise<T> => {
    try {
        return await handler();
    } catch (error) {
        if (error instanceof TRPCError || error instanceof AppError) {
            return tRPCErrorHelper.tRPCError(error);
        }
        console.error("[chat]", error);
        throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: getChatMessage(actor.locale, "serverError"),
            cause: error,
        });
    }
};

/** Successful mutation response (same shape as HandlerSuccess.success). */
export const chatSuccess = <T>(actor: ChatActor, key: ChatMessageKey, data: T) => ({
    success: true as const,
    message: getChatMessage(actor.locale, key),
    data,
});

/** The two ids of a pair, smallest first (Friendship.userAId < userBId). */
export const orderPair = (a: string, b: string): [string, string] => (a < b ? [a, b] : [b, a]);

/** Conversation.directKey for a pair of users. */
export const toDirectKey = (a: string, b: string): string => orderPair(a, b).join(":");

// ---------------------------------------------------------------------------
// Public user info shown in chat. Never includes email, phone or other private fields.
// ---------------------------------------------------------------------------

export const CHAT_USER_SELECT = {
    id: true,
    firstName: true,
    lastName: true,
    profile: { select: { avatarAsset: { select: { storageKey: true } } } },
} as const;

export type ChatUserRow = {
    id: string;
    firstName: string;
    lastName: string;
    profile: AvatarSource | null;
};

export interface ChatUserDto {
    id: string;
    firstName: string;
    lastName: string;
    displayName: string;
    avatar: string | null;
    isOnline: boolean;
}

/**
 * `seesOnline`: whether the reader may know that this user is online. Only the user and accepted friends may; everyone
 * else is told "offline", so nobody can see from the answer that it was hidden.
 */
export const toChatUserDto = (row: ChatUserRow, seesOnline: boolean): ChatUserDto => ({
    id: row.id,
    firstName: row.firstName,
    lastName: row.lastName,
    displayName: `${row.firstName} ${row.lastName}`.trim(),
    avatar: toAvatarUrl(row.profile, CHAT_AVATAR_SIZE),
    isOnline: seesOnline && isUserOnline(row.id),
});

/** Users who can still sign in (not deactivated, not deleted). */
export const ACTIVE_USER_WHERE = { isActive: true, deletedAt: null } as const;
