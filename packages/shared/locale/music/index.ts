// Music validation text (en + lo + th + zh). Getter names are aliased per feature file because every file exports the same names.
export {
    getValidationMessage as getFoldersValidationMessage,
    getValidationLabel as getFoldersValidationLabel,
    type ValidationMessageKey as FoldersValidationMessageKey,
    type ValidationLabelKey as FoldersValidationLabelKey,
} from "./music.locale.folders";
export {
    getValidationMessage as getHistoryValidationMessage,
    getValidationLabel as getHistoryValidationLabel,
    type ValidationMessageKey as HistoryValidationMessageKey,
    type ValidationLabelKey as HistoryValidationLabelKey,
} from "./music.locale.history";
export {
    getValidationMessage as getLibraryValidationMessage,
    getValidationLabel as getLibraryValidationLabel,
    type ValidationMessageKey as LibraryValidationMessageKey,
    type ValidationLabelKey as LibraryValidationLabelKey,
} from "./music.locale.library";
export {
    getValidationMessage as getSongsValidationMessage,
    getValidationLabel as getSongsValidationLabel,
    type ValidationMessageKey as SongsValidationMessageKey,
    type ValidationLabelKey as SongsValidationLabelKey,
} from "./music.locale.songs";
export {
    getValidationMessage as getPlaylistsValidationMessage,
    getValidationLabel as getPlaylistsValidationLabel,
    type ValidationMessageKey as PlaylistsValidationMessageKey,
    type ValidationLabelKey as PlaylistsValidationLabelKey,
} from "./music.locale.playlists";
export {
    getValidationMessage as getUploadValidationMessage,
    getValidationLabel as getUploadValidationLabel,
    type ValidationMessageKey as UploadValidationMessageKey,
    type ValidationLabelKey as UploadValidationLabelKey,
} from "./music.locale.upload";
export {
    getValidationMessage as getVersionsValidationMessage,
    getValidationLabel as getVersionsValidationLabel,
    type ValidationMessageKey as VersionsValidationMessageKey,
    type ValidationLabelKey as VersionsValidationLabelKey,
} from "./music.locale.versions";
