import type { AttachmentSource } from "@workspace/shared/schema/chat";
import type { MediaVisualKind } from "@workspace/shared/schema/media";
import type { SignedUpload } from "./media.storage";

/** Answer to "I want to upload a file": where and how the browser sends the file. */
export interface MediaUploadDto {
    assetId: string;
    upload: SignedUpload;
}

/** File facts written when an upload is confirmed. */
export interface MediaReadyData {
    format: string;
    sizeBytes: number;
    width: number | null;
    height: number | null;
    /** Whole seconds; only set for audio and video (null when storage does not know it). */
    durationSeconds?: number | null;
}

/** A photo or video as one viewer sees it. The links work for that viewer only (media.chatLink). */
export interface VisualFileDto {
    assetId: string;
    kind: MediaVisualKind;
    url: string;
    /** A small square of an image; null for a video. */
    thumbnailUrl: string | null;
    fileName: string;
    sizeBytes: number;
    width: number | null;
    height: number | null;
    durationSeconds: number | null;
}

export interface LibraryItemDto extends VisualFileDto {
    id: string;
    caption: string | null;
    takenAt: string;
    isFavorite: boolean;
}

export interface LibraryPageDto {
    /** Newest first. */
    items: LibraryItemDto[];
    /** Pass as `cursor` to load older ones. */
    nextCursor: string | null;
}

/** A file about to be sent in a message, checked: it is the sender's and really a photo or video. */
export interface ChatFile {
    assetId: string;
    kind: MediaVisualKind;
    source: AttachmentSource;
    /** Facts to save with the message; null when the file was confirmed before. */
    ready: MediaReadyData | null;
    saveToLibrary: boolean;
}
