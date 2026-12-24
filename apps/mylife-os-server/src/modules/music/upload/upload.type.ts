import type { AudioKind } from "@workspace/shared/schema/music";

/** An uploaded audio file with the song it belongs to. */
export interface UploadedAudioDto {
    id: string;
    kind: AudioKind;
    /** Audio title, or the file name when no title was given. */
    title: string;
    sizeBytes: number;
    durationSeconds: number | null;
    isPrimary: boolean;
    versionNumber: number | null;
    /** ISO timestamp */
    createdAt: string;
    song: { id: string; title: string; coverUrl: string | null };
}

export interface UploadedAudioListDto {
    items: UploadedAudioDto[];
    total: number;
    page: number;
    limit: number;
}
