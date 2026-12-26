// Shared locale infrastructure and cross-module validation text (en + lo + th + zh).
export type { Locale } from "./common.locale.type";
export * from "./common.locale.constants";
export { getFileValidationMessage, type FileValidationMessageKey } from "./common.locale.file";
export {
    UUID_LABEL_KEYS,
    getValidationMessage as getUuidValidationMessage,
    getValidationLabel as getUuidValidationLabel,
    type ValidationMessageKey as UuidValidationMessageKey,
    type ValidationLabelKey as UuidValidationLabelKey,
} from "./common.locale.uuid";
export {
    getValidationMessage as getSanitizeValidationMessage,
    getValidationLabel as getSanitizeValidationLabel,
    type ValidationMessageKey as SanitizeValidationMessageKey,
    type ValidationLabelKey as SanitizeValidationLabelKey,
} from "./common.locale.sanitize";
