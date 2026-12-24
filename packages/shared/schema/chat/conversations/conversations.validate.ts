import { z } from "zod";
import type { Locale } from "../../../locale/common/common.locale.type";
import { getUuidValidation } from "../../common/common.variables";
import { getConversationsValidation } from "./conversations.variables";

export const getChatConversationsValidation = (locale?: Locale) => {
    const {
        zodValidationMessageContent,
        zodValidationClientMessageId,
        zodValidationMessagesPageSize,
        zodValidationIsTyping,
        zodValidationMessageReaction,
    } = getConversationsValidation(locale);
    const { zodValidationUserId, zodValidationConversationId, zodValidationMessageId } = getUuidValidation(locale);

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
            content: zodValidationMessageContent,
            clientMessageId: zodValidationClientMessageId,
            replyToId: zodValidationMessageId.optional(),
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
export type ZodValidationMarkConversationRead = z.infer<typeof zodValidationMarkConversationRead>;
export type ZodValidationDeleteMessage = z.infer<typeof zodValidationDeleteMessage>;
export type ZodValidationReactToMessage = z.infer<typeof zodValidationReactToMessage>;
export type ZodValidationChatTyping = z.infer<typeof zodValidationChatTyping>;
