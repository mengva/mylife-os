// Chat validation text (en + lo + th + zh). Getter names are aliased per file because every file exports the same names.
export {
    getValidationMessage as getFriendsValidationMessage,
    getValidationLabel as getFriendsValidationLabel,
    type ValidationMessageKey as FriendsValidationMessageKey,
    type ValidationLabelKey as FriendsValidationLabelKey,
} from "./chat.locale.friends";
export {
    getValidationMessage as getConversationsValidationMessage,
    getValidationLabel as getConversationsValidationLabel,
    type ValidationMessageKey as ConversationsValidationMessageKey,
    type ValidationLabelKey as ConversationsValidationLabelKey,
} from "./chat.locale.conversations";
