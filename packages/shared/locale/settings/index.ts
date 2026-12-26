// Settings validation text (en + lo + th + zh), shared by profile, preferences, activity history and backup.
export {
    getValidationMessage as getSettingsValidationMessage,
    getValidationLabel as getSettingsValidationLabel,
    type ValidationMessageKey as SettingsValidationMessageKey,
    type ValidationLabelKey as SettingsValidationLabelKey,
} from "./settings.locale.validate";
