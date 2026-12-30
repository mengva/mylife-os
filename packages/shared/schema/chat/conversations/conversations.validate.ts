import { z } from "zod";
import { getConversationsValidationLabel, getConversationsValidationMessage } from "../../../locale/chat";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getUuidValidation, zodLimitedList } from "../../common/common.variables";
import { MESSAGE_MAX_ATTACHMENTS } from "./conversations.constants";
import { getConversationsValidation } from "./conversations.variables";

export const getChatConversationsValidation = (locale?: Locale) => {
    const {
        zodValidationMessageCaption,
        zodValidationAttachmentSource,
        zodValidationClientMessageId,
        zodValidationMessagesPageSize,
        zodValidationIsTyping,
        zodValidationMessageReaction,
    } = getConversationsValidation(locale);
    const { zodValidationUserId, zodValidationConversationId, zodValidationMessageId, zodValidationMediaAssetId } = getUuidValidation(locale);

    /** Only the id of a file: its type, size and address come from the server, never from the client. */
    const attachment = z.object({
        source: zodValidationAttachmentSource,
        assetId: zodValidationMediaAssetId,
        /** DEVICE_UPLOAD only: also keep the file in the sender's library. */
        saveToLibrary: z.boolean().default(false),
    });

    return {
        /** Opens (or creates) the direct conversation with a friend. */
        zodValidationOpenDirectConversation: z.object({
            userId: zodValidationUserId,
        }),
        zodValidationGetConversation: z.object({
            conversationId: zodValidationConversationId,
        }),
        /** Newest page first; pass `cursor` (the oldest loaded message id) to load older messages. */
        zodValidationListMessages: z.object({
            conversationId: zodValidationConversationId,
            cursor: zodValidationMessageId.optional(),
            limit: zodValidationMessagesPageSize,
        }),
        zodValidationSendMessage: z.object({
            conversationId: zodValidationConversationId,
            /** May be left out when there are attachments. */
            content: zodValidationMessageCaption.default(""),
            clientMessageId: zodValidationClientMessageId,
            replyToId: zodValidationMessageId.optional(),
            attachments: zodLimitedList(
                z.array(attachment),
                MESSAGE_MAX_ATTACHMENTS,
                getConversationsValidationMessage(locale, "tooManyAttachments", { max: MESSAGE_MAX_ATTACHMENTS })
            ).default([]),
        }).superRefine((data, ctx) => {
            if (!data.content && data.attachments.length === 0) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ["content"],
                    message: getConversationsValidationMessage(locale, "required", { label: getConversationsValidationLabel(locale, "messageContent") }),
                });
            }
            if (new Set(data.attachments.map((file) => file.assetId)).size < data.attachments.length) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ["attachments"],
                    message: getConversationsValidationMessage(locale, "duplicateAttachment"),
                });
            }
        }),
        zodValidationMarkConversationRead: z.object({
            conversationId: zodValidationConversationId,
            messageId: zodValidationMessageId,
        }),
        zodValidationDeleteMessage: z.object({
            messageId: zodValidationMessageId,
        }),
        /** Sets (or replaces) my reaction to a message; `emoji: null` removes it. */
        zodValidationReactToMessage: z.object({
            messageId: zodValidationMessageId,
            emoji: zodValidationMessageReaction,
        }),
        /** WebSocket payload of the client "chat.typing" event. */
        zodValidationChatTyping: z.object({
            conversationId: zodValidationConversationId,
            isTyping: zodValidationIsTyping,
        }),
    };
};

const defaults = getChatConversationsValidation("en");

export const zodValidationOpenDirectConversation = defaults.zodValidationOpenDirectConversation;
export const zodValidationGetConversation = defaults.zodValidationGetConversation;
export const zodValidationListMessages = defaults.zodValidationListMessages;
export const zodValidationSendMessage = defaults.zodValidationSendMessage;
export const zodValidationMarkConversationRead = defaults.zodValidationMarkConversationRead;
export const zodValidationDeleteMessage = defaults.zodValidationDeleteMessage;
export const zodValidationReactToMessage = defaults.zodValidationReactToMessage;
export const zodValidationChatTyping = defaults.zodValidationChatTyping;

export type ZodValidationOpenDirectConversation = z.infer<typeof zodValidationOpenDirectConversation>;
export type ZodValidationGetConversation = z.infer<typeof zodValidationGetConversation>;
export type ZodValidationListMessages = z.infer<typeof zodValidationListMessages>;
export type ZodValidationListMessagesInput = z.input<typeof zodValidationListMessages>;
export type ZodValidationSendMessage = z.infer<typeof zodValidationSendMessage>;
export type ZodValidationSendMessageInput = z.input<typeof zodValidationSendMessage>;
export type ZodValidationMarkConversationRead = z.infer<typeof zodValidationMarkConversationRead>;
export type ZodValidationDeleteMessage = z.infer<typeof zodValidationDeleteMessage>;
export type ZodValidationReactToMessage = z.infer<typeof zodValidationReactToMessage>;
export type ZodValidationChatTyping = z.infer<typeof zodValidationChatTyping>;
