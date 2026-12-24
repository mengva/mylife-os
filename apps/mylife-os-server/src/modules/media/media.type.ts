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
    /** Whole seconds; only set for audio (null when storage does not know it). */
    durationSeconds?: number | null;
}
