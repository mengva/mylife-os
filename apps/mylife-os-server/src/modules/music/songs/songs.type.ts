// API shapes of the songwriting feature.

/** A song's cover image: URLs already sized for where they are shown. */
export interface SongCoverDto {
    assetId: string;
    /** Square thumbnail for lists. */
    thumbnailUrl: string;
    /** Larger square for the song view. */
    url: string;
}

/** The folder a song is in. */
export interface SongFolderRefDto {
    id: string;
    name: string;
}

/** One song in the list: the latest lyrics are shortened to a preview. */
export interface SongSummaryDto {
    id: string;
    title: string;
    styles: string[];
    lyricsPreview: string;
    cover: SongCoverDto | null;
    folder: SongFolderRefDto | null;
    isFavorite: boolean;
    versionCount: number;
    /** ISO timestamp */
    updatedAt: string;
}

export interface SongListDto {
    items: SongSummaryDto[];
    total: number;
    page: number;
    limit: number;
}

/** A song with its full latest lyrics. */
export interface SongDetailDto {
    id: string;
    title: string;
    styles: string[];
    lyrics: string;
    cover: SongCoverDto | null;
    folder: SongFolderRefDto | null;
    isFavorite: boolean;
    /** Number of the version the lyrics come from (1 for a new song). */
    versionNumber: number;
    versionCount: number;
    audioCount: number;
    /** ISO timestamp */
    createdAt: string;
    /** ISO timestamp */
    updatedAt: string;
}

export interface SongImportDto {
    count: number;
    items: { id: string; title: string }[];
}
