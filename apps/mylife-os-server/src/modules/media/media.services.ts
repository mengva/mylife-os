import { randomUUID } from "node:crypto";
import type { Prisma } from "@/server/generated/client";
import type { ZodValidationSendMessage } from "@workspace/shared/schema/chat";
import {
    audioMimeTypeOf,
    visualKindOf,
    type MediaPurpose,
    type ZodValidationCreateChatUpload,
    type ZodValidationCreateImageUpload,
    type ZodValidationListLibrary,
} from "@workspace/shared/schema/media";
import { MediaRepository as Repo, type MediaAssetRow, type MediaPurgeRow } from "./media.repository";
import { MediaStorage, type FileStream } from "./media.storage";
import { openVideoWithoutNotes } from "./media.videoPrivacy";
import type { ChatFile, LibraryPageDto, MediaReadyData, MediaUploadDto } from "./media.type";
import { CHAT_IMAGE_SIZE, CHAT_THUMBNAIL_SIZE, CONTACT_AVATAR_SIZE, RECEIPT_SIZE, RECEIPT_THUMBNAIL_SIZE } from "./media.avatar";
import {
    DELETED_MEDIA_RETENTION_MS,
    downloadContentType,
    MAX_PENDING_UPLOADS_PER_HOUR,
    ORPHAN_GRACE_MS,
    isVisualKind,
    MEDIA_PURPOSE_RULES,
    mediaError,
    PENDING_UPLOAD_TTL_MS,
    purposePrefix,
    toLibraryItemDto,
    type MediaActor,
    type MediaPurposeRule,
} from "./media.utils";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const PURGE_BATCH = 100;
/** Files removed from storage at the same time when the trash is emptied. */
const PARALLEL_REMOVALS = 5;

/** A private image as WebP, null when there is none, or "unavailable" when storage fails. */
export type PrivateImage = ArrayBuffer | null | "unavailable";
/** A file of a chat: an image, a video (or "range": no such part), null when there is none, or "unavailable". */
export type ChatMedia = { image: ArrayBuffer } | { video: FileStream; contentType: string } | "range" | null | "unavailable";
/** The file as it was uploaded, to save on the device; null when there is none, or "unavailable". */
export type MediaDownload = { file: FileStream; contentType: string; fileName: string } | null | "unavailable";

/** Where a confirmed asset may already be used: the feature row that is asking. */
export interface MediaUseCheck {
    /** The song whose cover this is; an asset already on another song is refused. */
    songId?: string;
    /** The user whose avatar this is. */
    avatarOfUserId?: string;
    /** The contact whose photo this is; an asset already on another contact is refused. */
    contactId?: string;
}

/** True when the asset is linked to something other than `use` (file rows are never a `use`: each has its own file). */
const usedElsewhere = (asset: MediaAssetRow, use: MediaUseCheck) =>
    (asset.songCover !== null && asset.songCover.id !== use.songId) ||
    (asset.profileAvatar !== null && asset.profileAvatar.userId !== use.avatarOfUserId) ||
    asset.transactionAttachment !== null ||
    asset.messageAttachments.length > 0 ||
    asset.songAudio !== null ||
    (asset.contactAvatar !== null && asset.contactAvatar.id !== use.contactId) ||
    asset.conversationAvatar !== null ||
    asset.galleryItem !== null ||
    asset.dataBackup !== null;

/** "Not an accepted file" in words that fit the kind of upload. */
const invalidKey = (rule: MediaPurposeRule) => (rule.kind === "AUDIO" ? "audioInvalid" : rule.kind === "VIDEO" ? "videoInvalid" : "uploadInvalid");

/** MOV files of phones hold the same video as MP4, but browsers refuse to play them under their own type. */
const videoContentType = (format: string | null) => (format === "webm" ? "video/webm" : "video/mp4");

export class MediaServices {
    /** Step 1 of an image upload (see createUpload). */
    static async createImageUpload(actor: MediaActor, input: ZodValidationCreateImageUpload): Promise<MediaUploadDto> {
        const rule = MEDIA_PURPOSE_RULES[input.purpose];
        if (rule.kind !== "IMAGE") return mediaError(actor, "uploadInvalid", "BAD_REQUEST");
        return this.createUpload(actor, rule, input);
    }

    /** Step 1 of a song audio upload. The type comes from the file name; storage checks the real format. */
    static async createAudioUpload(actor: MediaActor, input: { fileName: string; sizeBytes: number }): Promise<MediaUploadDto> {
        const mimeType = audioMimeTypeOf(input.fileName);
        if (!mimeType) return mediaError(actor, "audioInvalid", "BAD_REQUEST");
        return this.createUpload(actor, MEDIA_PURPOSE_RULES.SONG_AUDIO, { ...input, mimeType });
    }

    /** Step 1 of a photo or video for a chat; the message it is sent with confirms it (prepareChatFiles). */
    static async createChatUpload(actor: MediaActor, input: ZodValidationCreateChatUpload): Promise<MediaUploadDto> {
        return this.createUpload(actor, MEDIA_PURPOSE_RULES[`CHAT_${visualKindOf(input.mimeType)}`], input);
    }

    /** Step 1 of a photo or video for the gallery; GalleryServices.add confirms it. */
    static async createGalleryUpload(actor: MediaActor, input: ZodValidationCreateChatUpload): Promise<MediaUploadDto> {
        return this.createUpload(actor, MEDIA_PURPOSE_RULES[`GALLERY_${visualKindOf(input.mimeType)}`], input);
    }

    /** The user's own photos and videos, a page at a time. */
    static async listLibrary(actor: MediaActor, input: ZodValidationListLibrary & { favoritesOnly?: boolean }): Promise<LibraryPageDto> {
        const rows = await Repo.findLibrary(actor.userId, input.limit, input.kind, input.cursor, input.favoritesOnly);
        const page = rows.slice(0, input.limit);
        return {
            items: page.flatMap((row) => toLibraryItemDto(row, actor.userId) ?? []),
            nextCursor: rows.length > input.limit ? page.at(-1)?.id ?? null : null,
        };
    }

    /**
     * Checks the files of a message, in their order and outside the transaction that saves it: a file
     * from the library must be in the sender's own library, a new upload must be theirs and really
     * be an accepted photo or video. Nothing about them is taken from the client.
     */
    static async prepareChatFiles(actor: MediaActor, attachments: ZodValidationSendMessage["attachments"]): Promise<ChatFile[]> {
        const libraryIds = attachments.filter((file) => file.source === "MYLIFE_LIBRARY").map((file) => file.assetId);
        const library = new Map(
            libraryIds.length > 0 ? (await Repo.findLibraryAssets(actor.userId, libraryIds)).map((asset) => [asset.id, asset.kind]) : []
        );
        if (library.size < libraryIds.length) return mediaError(actor, "assetNotFound", "NOT_FOUND");

        return Promise.all(
            attachments.map(async ({ assetId, source, saveToLibrary }): Promise<ChatFile> => {
                const kind = library.get(assetId) ?? (await Repo.findOwned(actor.userId, assetId))?.kind;
                if (!kind || !isVisualKind(kind)) return mediaError(actor, "assetNotFound", "NOT_FOUND");
                if (source === "MYLIFE_LIBRARY") return { assetId, kind, source, ready: null, saveToLibrary: false };
                return { assetId, kind, source, ready: await this.verifyUpload(actor, assetId, `CHAT_${kind}`), saveToLibrary };
            })
        );
    }

    /** Saves what prepareChatFiles found, in the transaction of the message. */
    static async confirmChatFiles(userId: string, files: ChatFile[], db: Prisma.TransactionClient): Promise<void> {
        for (const file of files) await this.markReady(file.assetId, file.ready, db);
        await Repo.addToLibrary(userId, files.filter((file) => file.saveToLibrary).map((file) => file.assetId), db);
    }

    /**
     * Records a PENDING asset and signs an upload to its storage key. The browser then sends
     * the file straight to storage (it never passes through this server).
     */
    private static async createUpload(
        actor: MediaActor,
        rule: MediaPurposeRule,
        input: { fileName: string; mimeType: string; sizeBytes: number }
    ): Promise<MediaUploadDto> {
        const recent = await Repo.countPendingSince(actor.userId, new Date(Date.now() - HOUR_MS));
        if (recent >= MAX_PENDING_UPLOADS_PER_HOUR) return mediaError(actor, "tooManyUploads", "TOO_MANY_REQUESTS");

        const id = randomUUID();
        const storageKey = `${purposePrefix(MediaStorage.baseFolder(), rule, actor.userId)}${id}`;
        const upload = MediaStorage.signUpload(storageKey, rule.resourceType, rule.formats, rule.isPrivate);

        await Repo.create({
            id,
            userId: actor.userId,
            kind: rule.kind,
            status: "PENDING",
            storageKey,
            resourceType: rule.resourceType,
            isPrivate: rule.isPrivate,
            fileName: input.fileName,
            mimeType: input.mimeType,
            // What the client declared; replaced by the real size when the upload is confirmed.
            sizeBytes: BigInt(input.sizeBytes),
        });
        return { assetId: id, upload };
    }

    /**
     * Step 2, called by the feature that uses the file (outside its transaction, because it
     * asks storage over the network): checks that the asset is the caller's, made for this
     * purpose, not used elsewhere, and that the stored file really is an accepted file
     * within the size limit. Returns the facts to save with `markReady`.
     * A stored file that breaks the rules is deleted at once.
     */
    static async verifyUpload(actor: MediaActor, assetId: string, purpose: MediaPurpose, use: MediaUseCheck = {}): Promise<MediaReadyData | null> {
        const rule = MEDIA_PURPOSE_RULES[purpose];
        const asset = await Repo.findOwned(actor.userId, assetId);
        if (!asset || asset.status === "DELETED") return mediaError(actor, "assetNotFound", "NOT_FOUND");
        if (asset.kind !== rule.kind || !asset.storageKey.startsWith(purposePrefix(MediaStorage.baseFolder(), rule, actor.userId))) {
            return mediaError(actor, invalidKey(rule), "BAD_REQUEST");
        }
        if (usedElsewhere(asset, use)) return mediaError(actor, "assetInUse", "CONFLICT");
        // Already confirmed (e.g. set again on the same song): nothing to check or save.
        if (asset.status === "READY") return null;
        if (Date.now() - asset.createdAt.getTime() > PENDING_UPLOAD_TTL_MS) return mediaError(actor, "uploadMissing", "BAD_REQUEST");

        const stored = await MediaStorage.findResource(asset.storageKey, rule.resourceType, asset.isPrivate);
        if (!stored) return mediaError(actor, "uploadMissing", "BAD_REQUEST");

        if (!rule.formats.includes(stored.format) || stored.bytes <= 0 || stored.bytes > rule.maxBytes) {
            await MediaStorage.destroy(asset.storageKey, rule.resourceType);
            await Repo.markDeleted([asset.id]);
            return mediaError(actor, invalidKey(rule), "BAD_REQUEST");
        }
        return {
            format: stored.format,
            sizeBytes: stored.bytes,
            width: stored.width,
            height: stored.height,
            ...(rule.resourceType === "video"
                ? { durationSeconds: stored.durationSeconds ? Math.max(1, Math.round(stored.durationSeconds)) : null }
                : {}),
        };
    }

    /** The photo of one of the user's contacts. */
    static async readContactPhoto(userId: string, assetId: string): Promise<PrivateImage> {
        const asset = await Repo.findContactPhoto(userId, assetId);
        return asset && this.readPrivateImage("a contact photo", assetId, () => MediaStorage.readImage(asset.storageKey, CONTACT_AVATAR_SIZE, asset.isPrivate));
    }

    /** A receipt of one of the user's transactions: whole, or a small square. */
    static async readReceipt(userId: string, assetId: string, thumbnail: boolean): Promise<PrivateImage> {
        const asset = await Repo.findReceipt(userId, assetId);
        return asset && this.readPrivateImage("a receipt", assetId, () =>
            thumbnail
                ? MediaStorage.readImage(asset.storageKey, RECEIPT_THUMBNAIL_SIZE, asset.isPrivate)
                : MediaStorage.readImage(asset.storageKey, RECEIPT_SIZE, asset.isPrivate, "whole")
        );
    }

    /**
     * A photo (whole, or a small square) or video the user may see: of a chat they are in, or of their library.
     * Neither says where it was taken: a photo is a copy, and a video of a phone is sent without its notes.
     */
    static async readChatFile(userId: string, assetId: string, options: { thumbnail: boolean; range?: string }): Promise<ChatMedia> {
        const asset = await Repo.findChatFile(userId, assetId);
        if (!asset) return null;
        if (asset.kind === "VIDEO") {
            try {
                const { storageKey, isPrivate, format } = asset;
                const open = (range?: string) => MediaStorage.openVideo(storageKey, format ?? "mp4", isPrivate, range);
                const video = format === "webm" ? await open(options.range) : await openVideoWithoutNotes(storageKey, open, options.range);
                return video === null || video === "range" ? video : { video, contentType: videoContentType(asset.format) };
            } catch (error) {
                console.error("[media] could not read a chat video", assetId, error);
                return "unavailable";
            }
        }
        const image = await this.readPrivateImage("a chat image", assetId, () =>
            options.thumbnail
                ? MediaStorage.readImage(asset.storageKey, CHAT_THUMBNAIL_SIZE, asset.isPrivate)
                : MediaStorage.readImage(asset.storageKey, CHAT_IMAGE_SIZE, asset.isPrivate, "whole")
        );
        return image === null || image === "unavailable" ? image : { image };
    }

    /**
     * The original of a photo or video in the user's own library. Not for the other people of a chat: unlike
     * the copy they see, the original can say where it was taken.
     */
    static async openDownload(userId: string, assetId: string): Promise<MediaDownload> {
        const asset = await Repo.findLibraryFile(userId, assetId);
        return this.toDownload(assetId, asset, ({ storageKey, format, isPrivate, kind }) =>
            kind === "VIDEO"
                ? MediaStorage.openVideo(storageKey, format ?? "mp4", isPrivate)
                : MediaStorage.openImage(storageKey, format, isPrivate)
        );
    }

    /** An audio file of one of the user's songs, as it was uploaded. */
    static async openSongDownload(userId: string, assetId: string): Promise<MediaDownload> {
        const asset = await Repo.findSongAudio(userId, assetId);
        return this.toDownload(assetId, asset, ({ storageKey, isPrivate }) => MediaStorage.openAudio(storageKey, isPrivate));
    }

    private static async toDownload<A extends { format: string | null; fileName: string }>(
        assetId: string, asset: A | null, open: (asset: A) => Promise<FileStream | "range" | null>
    ): Promise<MediaDownload> {
        if (!asset) return null;
        try {
            const file = await open(asset);
            if (file === null || file === "range") return null;
            return { file, contentType: downloadContentType(asset.format), fileName: asset.fileName };
        } catch (error) {
            console.error("[media] could not open a download", assetId, error);
            return "unavailable";
        }
    }

    private static async readPrivateImage(what: string, assetId: string, read: () => Promise<ArrayBuffer | null>): Promise<PrivateImage> {
        try {
            return await read();
        } catch (error) {
            console.error(`[media] could not read ${what}`, assetId, error);
            return "unavailable";
        }
    }

    /** Saves what `verifyUpload` returned (null = already READY). */
    static async markReady(assetId: string, data: MediaReadyData | null, db?: Prisma.TransactionClient): Promise<void> {
        if (data) await Repo.markReady(assetId, data, db);
    }

    /** The files are no longer used; storage keeps them for DELETED_MEDIA_RETENTION_MS. */
    static async release(assetIds: string[], db?: Prisma.TransactionClient): Promise<void> {
        await Repo.markDeleted(assetIds, db);
    }

    /**
     * Removes files deleted for good (MediaRepository.discard) from storage and from the table. Never
     * throws: a file storage cannot delete now is taken by the daily clean-up. Returns how many were removed.
     */
    static async removeDiscarded(assetIds: string[]): Promise<number> {
        if (assetIds.length === 0) return 0;
        try {
            const rows = await Repo.findDiscarded(assetIds);
            let removed = 0;
            for (let start = 0; start < rows.length; start += PARALLEL_REMOVALS) {
                const results = await Promise.all(rows.slice(start, start + PARALLEL_REMOVALS).map((row) => this.removeFile(row)));
                removed += results.filter(Boolean).length;
            }
            return removed;
        } catch (error) {
            console.error("[media] could not remove deleted files", error);
            return 0;
        }
    }

    /** False when storage or the table refused. The row goes last: it is what a next try finds the file by. */
    private static async removeFile(row: MediaPurgeRow): Promise<boolean> {
        try {
            await MediaStorage.destroy(row.storageKey, row.resourceType as Parameters<typeof MediaStorage.destroy>[1]);
            await Repo.deleteById(row.id);
            return true;
        } catch (error) {
            console.error("[media] could not remove", row.storageKey, error);
            return false;
        }
    }

    /**
     * Daily clean-up. First releases READY files no row uses any more (ORPHAN_GRACE_MS),
     * then removes from storage and from the table: uploads never confirmed within a day,
     * and files released more than DELETED_MEDIA_RETENTION_MS ago. A file storage cannot
     * delete now stays for the next run. Returns how many were removed.
     */
    static async purge(now: Date = new Date()): Promise<number> {
        const orphans = await Repo.markOrphansDeleted(new Date(now.getTime() - ORPHAN_GRACE_MS), now);
        if (orphans > 0) console.log(`[media] released ${orphans} file(s) no longer used`);

        const pendingBefore = new Date(now.getTime() - PENDING_UPLOAD_TTL_MS);
        const deletedBefore = new Date(now.getTime() - DELETED_MEDIA_RETENTION_MS);
        let removed = 0;
        for (;;) {
            const rows = await Repo.findPurgeable(pendingBefore, deletedBefore, PURGE_BATCH);
            let failed = 0;
            for (const row of rows) {
                if (await this.removeFile(row)) removed++;
                else failed++;
            }
            // Stop when this was the last batch, or when nothing could be removed (storage down).
            if (rows.length < PURGE_BATCH || failed === rows.length) return removed;
        }
    }

    /** Daily clean-up in this server process (same pattern as the trash). Returns a stop function. */
    static startDailyPurge(): () => void {
        const run = () => {
            this.purge()
                .then((count) => {
                    if (count > 0) console.log(`[media] removed ${count} unused file(s)`);
                })
                .catch((error: unknown) => console.error("[media] daily clean-up failed", error));
        };
        const first = setTimeout(run, 90_000);
        const daily = setInterval(run, DAY_MS);
        first.unref?.();
        daily.unref?.();
        return () => {
            clearTimeout(first);
            clearInterval(daily);
        };
    }
}
