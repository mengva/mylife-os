import { z } from "zod";
import {
    getConversationsValidationLabel,
    getConversationsValidationMessage,
    type ConversationsValidationLabelKey,
    type ConversationsValidationMessageKey,
} from "../../../locale/chat";
import type { Locale } from "../../../locale/common/common.locale.type";
import { zodForbidHtml } from "../../common/common.variables";
import {
    ATTACHMENT_SOURCES,
    CLIENT_MESSAGE_ID_MAX_LENGTH,
    CLIENT_MESSAGE_ID_REGEX,
    MESSAGE_CONTENT_MAX_LENGTH,
    MESSAGE_REACTIONS,
    MESSAGES_PAGE_SIZE_DEFAULT,
    MESSAGES_PAGE_SIZE_MAX,
    MESSAGES_PAGE_SIZE_MIN,
} from "./conversations.constants";

// ==========================================
// Build conversation field schemas for a locale
// ==========================================

const buildConversationsValidation = (locale: Locale) => {
    const msg = (key: ConversationsValidationMessageKey, params?: Record<string, string | number>) =>
        getConversationsValidationMessage(locale, key, params);
    const lbl = (key: ConversationsValidationLabelKey) => getConversationsValidationLabel(locale, key);

    // Friends may share links; the web app only opens http(s) ones (conversations.linkify.ts).
    const messageText = (minLength: 0 | 1) => zodForbidHtml(lbl("messageContent"), locale)(
        z.string({ required_error: msg("required", { label: lbl("messageContent") }) })
            .trim()
            .min(minLength, msg("required", { label: lbl("messageContent") }))
            .max(MESSAGE_CONTENT_MAX_LENGTH, msg("tooLong", { label: lbl("messageContent"), max: MESSAGE_CONTENT_MAX_LENGTH }))
    );
    const zodValidationMessageContent = messageText(1);
    /** The text of a message with files: it may be empty. */
    const zodValidationMessageCaption = messageText(0);

    const zodValidationAttachmentSource = z.enum(ATTACHMENT_SOURCES, {
        errorMap: () => ({ message: msg("invalidFormat", { label: lbl("attachments") }) }),
    });

    const zodValidationClientMessageId = z
        .string({ required_error: msg("required", { label: lbl("clientMessageId") }) })
        .trim()
        .min(1, msg("required", { label: lbl("clientMessageId") }))
        .max(CLIENT_MESSAGE_ID_MAX_LENGTH, msg("tooLong", { label: lbl("clientMessageId"), max: CLIENT_MESSAGE_ID_MAX_LENGTH }))
        .regex(CLIENT_MESSAGE_ID_REGEX, msg("invalidFormat", { label: lbl("clientMessageId") }));

    const pageSizeMessage = msg("outOfRange", {
        label: lbl("pageSize"),
        min: MESSAGES_PAGE_SIZE_MIN,
        max: MESSAGES_PAGE_SIZE_MAX,
    });
    const zodValidationMessagesPageSize = z
        .number({ invalid_type_error: pageSizeMessage })
        .int(pageSizeMessage)
        .min(MESSAGES_PAGE_SIZE_MIN, pageSizeMessage)
        .max(MESSAGES_PAGE_SIZE_MAX, pageSizeMessage)
        .default(MESSAGES_PAGE_SIZE_DEFAULT);

    const zodValidationIsTyping = z.boolean({
        required_error: msg("required", { label: lbl("isTyping") }),
        invalid_type_error: msg("invalidFormat", { label: lbl("isTyping") }),
    });

    /** null removes the reaction. */
    const zodValidationMessageReaction = z
        .enum(MESSAGE_REACTIONS, { errorMap: () => ({ message: msg("invalidFormat", { label: lbl("reaction") }) }) })
        .nullable();

    return {
        zodValidationMessageContent,
        zodValidationMessageCaption,
        zodValidationAttachmentSource,
        zodValidationClientMessageId,
        zodValidationMessagesPageSize,
        zodValidationIsTyping,
        zodValidationMessageReaction,
    };
};

export type ConversationsValidation = ReturnType<typeof buildConversationsValidation>;

const conversationsValidationCache = new Map<Locale, ConversationsValidation>();

/** Returns the conversation field schemas for a locale. Built once per locale, then cached. */
export const getConversationsValidation = (locale?: Locale): ConversationsValidation => {
    const resolved = (locale ?? "en") as Locale;
    let schemas = conversationsValidationCache.get(resolved);
    if (!schemas) {
        schemas = buildConversationsValidation(resolved);
        conversationsValidationCache.set(resolved, schemas);
    }
    return schemas;
};

// ==========================================
// Backward-compatible exports (English)
// ==========================================
const defaultSchemas = getConversationsValidation("en");

export const zodValidationMessageContent = defaultSchemas.zodValidationMessageContent;
export const zodValidationMessageCaption = defaultSchemas.zodValidationMessageCaption;
export const zodValidationAttachmentSource = defaultSchemas.zodValidationAttachmentSource;
export const zodValidationClientMessageId = defaultSchemas.zodValidationClientMessageId;
export const zodValidationMessagesPageSize = defaultSchemas.zodValidationMessagesPageSize;
export const zodValidationIsTyping = defaultSchemas.zodValidationIsTyping;
export const zodValidationMessageReaction = defaultSchemas.zodValidationMessageReaction;
