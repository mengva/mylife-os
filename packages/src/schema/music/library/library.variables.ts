import { z } from "zod";
import {
    getLibraryValidationLabel,
    getLibraryValidationMessage,
    type LibraryValidationLabelKey,
    type LibraryValidationMessageKey,
} from "../../../locale/music";
import type { Locale } from "../../../locale/common/common.locale.type";
import { zodSanitizeInput } from "../../common/common.variables";
import {
    AUDIO_KINDS,
    LIBRARY_DEFAULT_PAGE_SIZE,
    LIBRARY_MAX_PAGE_SIZE,
    LIBRARY_SEARCH_MAX_LENGTH,
    LIBRARY_SORTS,
    LISTEN_END_STATUSES,
    LISTEN_MAX_SECONDS,
    LISTENING_HISTORY_DEFAULT_PAGE_SIZE,
    LISTENING_SOURCES,
} from "./library.constants";

// ==========================================
// Build music library field schemas for a locale
// ==========================================

const buildLibraryValidation = (locale: Locale) => {
    const msg = (key: LibraryValidationMessageKey, params?: Record<string, string | number>) =>
        getLibraryValidationMessage(locale, key, params);
    const lbl = (key: LibraryValidationLabelKey) => getLibraryValidationLabel(locale, key);

    const enumOf = <T extends readonly [string, ...string[]]>(values: T, label: string) =>
        z.enum(values as unknown as [T[number], ...T[number][]], {
            errorMap: () => ({ message: msg("invalidOption", { label }) }),
        });

    const integerInRange = (label: string, min: number, max: number) =>
        z.number({ invalid_type_error: msg("mustBeNumber", { label }) })
            .int(msg("mustBeInteger", { label }))
            .min(min, msg("outOfRange", { label, min, max }))
            .max(max, msg("outOfRange", { label, min, max }));

    const zodValidationLibrarySearch = zodSanitizeInput(lbl("search"), locale)(
        z.string().trim().max(LIBRARY_SEARCH_MAX_LENGTH, msg("tooLong", { label: lbl("search") }))
    );
    const zodValidationAudioKind = enumOf(AUDIO_KINDS, lbl("audioKind"));
    const zodValidationLibrarySort = enumOf(LIBRARY_SORTS, lbl("sort"));
    const zodValidationLibraryPage = integerInRange(lbl("page"), 1, 100_000).default(1);
    const zodValidationLibraryLimit = integerInRange(lbl("limit"), 1, LIBRARY_MAX_PAGE_SIZE)
        .default(LIBRARY_DEFAULT_PAGE_SIZE);
    const zodValidationListeningHistoryLimit = integerInRange(lbl("limit"), 1, LIBRARY_MAX_PAGE_SIZE)
        .default(LISTENING_HISTORY_DEFAULT_PAGE_SIZE);
    const zodValidationListeningSource = enumOf(LISTENING_SOURCES, lbl("listeningSource"));
    const zodValidationListenEndStatus = enumOf(LISTEN_END_STATUSES, lbl("listeningStatus"));
    const zodValidationListenPosition = integerInRange(lbl("position"), 0, LISTEN_MAX_SECONDS);
    const zodValidationListenedSeconds = integerInRange(lbl("listenedSeconds"), 0, LISTEN_MAX_SECONDS);

    return {
        zodValidationLibrarySearch,
        zodValidationAudioKind,
        zodValidationLibrarySort,
        zodValidationLibraryPage,
        zodValidationLibraryLimit,
        zodValidationListeningHistoryLimit,
        zodValidationListeningSource,
        zodValidationListenEndStatus,
        zodValidationListenPosition,
        zodValidationListenedSeconds,
    };
};

export type LibraryValidation = ReturnType<typeof buildLibraryValidation>;

const libraryValidationCache = new Map<Locale, LibraryValidation>();

/** Returns the music library field schemas for a locale. Built once per locale, then cached. */
export const getLibraryValidation = (locale?: Locale): LibraryValidation => {
    const resolved = (locale ?? "en") as Locale;
    let schemas = libraryValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildLibraryValidation(resolved);
        libraryValidationCache.set(resolved, schemas);
    }
    return schemas;
};

// ==========================================
// Backward-compatible exports (English)
// ==========================================
const defaultSchemas = getLibraryValidation("en");

export const zodValidationLibrarySearch = defaultSchemas.zodValidationLibrarySearch;
export const zodValidationAudioKind = defaultSchemas.zodValidationAudioKind;
export const zodValidationLibrarySort = defaultSchemas.zodValidationLibrarySort;
export const zodValidationListeningSource = defaultSchemas.zodValidationListeningSource;
export const zodValidationListenEndStatus = defaultSchemas.zodValidationListenEndStatus;
