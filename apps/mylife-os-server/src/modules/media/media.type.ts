import type { SignedUpload } from "./media.storage";

/** Answer to "I want to upload an image": where and how the browser sends the file. */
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
}
