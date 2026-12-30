import { z } from "zod";
import {
    getFriendsValidationLabel,
    getFriendsValidationMessage,
    type FriendsValidationLabelKey,
    type FriendsValidationMessageKey,
} from "../../../locale/chat";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getUuidValidation, zodLimitedList, zodSanitizeInput } from "../../common/common.variables";
import {
    FRIEND_REQUEST_ACTIONS,
    FRIEND_SEARCH_MAX_LENGTH,
    FRIEND_SEARCH_MIN_LENGTH,
    MARK_ACCEPTANCES_MAX,
} from "./friends.constants";

// ==========================================
// Build friends field schemas for a locale
// ==========================================

const buildFriendsValidation = (locale: Locale) => {
    const msg = (key: FriendsValidationMessageKey, params?: Record<string, string | number>) =>
        getFriendsValidationMessage(locale, key, params);
    const lbl = (key: FriendsValidationLabelKey) => getFriendsValidationLabel(locale, key);

    const zodValidationFriendSearchQuery = zodSanitizeInput(lbl("searchQuery"), locale)(
        z.string({ required_error: msg("required", { label: lbl("searchQuery") }) })
            .trim()
            .min(1, msg("required", { label: lbl("searchQuery") }))
            .min(FRIEND_SEARCH_MIN_LENGTH, msg("tooShort", { label: lbl("searchQuery"), min: FRIEND_SEARCH_MIN_LENGTH }))
            .max(FRIEND_SEARCH_MAX_LENGTH, msg("tooLong", { label: lbl("searchQuery"), max: FRIEND_SEARCH_MAX_LENGTH }))
    );

    const zodValidationFriendRequestAction = z.enum(FRIEND_REQUEST_ACTIONS, {
        errorMap: () => ({ message: msg("invalidOption", { label: lbl("requestAction") }) }),
    });

    const zodValidationFriendshipIds = zodLimitedList(
        z.array(getUuidValidation(locale).zodValidationFriendshipId).min(1, msg("required", { label: lbl("friendships") })),
        MARK_ACCEPTANCES_MAX,
        msg("tooMany", { label: lbl("friendships"), max: MARK_ACCEPTANCES_MAX })
    );

    return { zodValidationFriendSearchQuery, zodValidationFriendRequestAction, zodValidationFriendshipIds };
};

export type FriendsValidation = ReturnType<typeof buildFriendsValidation>;

const friendsValidationCache = new Map<Locale, FriendsValidation>();

/** Returns the friends field schemas for a locale. Built once per locale, then cached. */
export const getFriendsValidation = (locale?: Locale): FriendsValidation => {
    const resolved = (locale ?? "en") as Locale;
    let schemas = friendsValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildFriendsValidation(resolved);
        friendsValidationCache.set(resolved, schemas);
    }
    return schemas;
};

// ==========================================
// Backward-compatible exports (English)
// ==========================================
const defaultSchemas = getFriendsValidation("en");

export const zodValidationFriendSearchQuery = defaultSchemas.zodValidationFriendSearchQuery;
export const zodValidationFriendRequestAction = defaultSchemas.zodValidationFriendRequestAction;
export const zodValidationFriendshipIds = defaultSchemas.zodValidationFriendshipIds;
