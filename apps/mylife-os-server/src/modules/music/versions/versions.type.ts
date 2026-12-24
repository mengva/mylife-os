import type { AudioKind } from "@workspace/shared/schema/music";

/** An audio file linked to a version. */
export interface VersionAudioDto {
    id: string;
    kind: AudioKind;
    /** Audio title, or the file name when no title was given. */
    title: string;
    durationSeconds: number | null;
    sizeBytes: number;
}

export interface SongVersionDto {
    id: string;
    versionNumber: number;
    lyrics: string;
    note: string | null;
    /** ISO timestamp */
    createdAt: string;
    audios: VersionAudioDto[];
}

/** A song with every version of its lyrics, newest first. */
export interface SongVersionsDto {
    song: { id: string; title: string; styles: string[]; coverUrl: string | null };
    versions: SongVersionDto[];
}
