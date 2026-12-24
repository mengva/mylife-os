// Music validation text (en + lo). Getter names are aliased per feature file because every file exports the same names.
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
