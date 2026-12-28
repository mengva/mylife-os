import { TRPCError } from "@trpc/server";
import { v2 as cloudinary } from "cloudinary";
import { env } from "@/server/config/config.env";
import type { MyContext } from "@/server/server/trpc/trpc.context";
import { AppError } from "@/server/utils/util.errors";
import { tRPCErrorHelper } from "@/server/utils/util.handleTRPCError";
import type { ErrorCode } from "@/server/utils/util.variable";
import { getMusicMessage, type MusicMessageKey } from "@/server/locales/music/locale.music";
import type { Locale } from "@workspace/shared/locale/common";

// Helpers shared by every music feature (services and controllers).

/** What every music service needs from the request: who is calling and in which language. */
export interface MusicActor {
    userId: string;
    locale: Locale;
}

export const toMusicActor = (ctx: MyContext): MusicActor => ({
    userId: ctx.userInfo.userId,
    locale: ctx.locale,
});

/** Throws a localized AppError (mapped to a TRPCError by `runMusic`). */
export const musicError = (actor: MusicActor, key: MusicMessageKey, code: ErrorCode): never => {
    throw new AppError(getMusicMessage(actor.locale, key), code);
};

/**
 * Runs a music controller call. AppError keeps its code and message; any other
 * error is logged and returned as a generic message, so database details never
 * reach the client.
 */
export const runMusic = async <T>(actor: MusicActor, handler: () => Promise<T>): Promise<T> => {
    try {
        return await handler();
    } catch (error) {
        if (error instanceof TRPCError || error instanceof AppError) {
            return tRPCErrorHelper.tRPCError(error);
        }
        console.error("[music]", error);
        throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: getMusicMessage(actor.locale, "serverError"),
            cause: error,
        });
    }
};

/** Successful mutation response (same shape as HandlerSuccess.success). */
export const musicSuccess = <T>(actor: MusicActor, key: MusicMessageKey, data: T) => ({
    success: true as const,
    message: getMusicMessage(actor.locale, key),
    data,
});

/** Prisma unique constraint violation (P2002): the same value was saved meanwhile. */
export const isUniqueViolation = (error: unknown): boolean =>
    typeof error === "object" && error !== null && (error as { code?: string }).code === "P2002";

/** What an audio file is called in a list to play: its own title, or the name of its song. */
export const toTrackTitle = (audio: { title: string | null; song: { title: string } }): string =>
    audio.title?.trim() || audio.song.title;

/** BigInt byte sizes are sent as numbers (audio files are far below Number.MAX_SAFE_INTEGER). */
export const toNumberBytes = (value: bigint | number | null | undefined): number =>
    value == null ? 0 : Number(value);

/**
 * Playback URL for a stored audio file. Audio lives in Cloudinary under the
 * "video" resource type; a storage key that is already a full URL is used as is.
 */
export const toAudioStreamUrl = (storageKey: string): string => {
    if (/^https?:\/\//i.test(storageKey)) return storageKey;
    return cloudinary.url(storageKey, {
        resource_type: "video",
        secure: true,
        cloud_name: env("CLOUDINARY_NAME"),
    });
};
