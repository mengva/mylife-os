// Preferences DTO. Values come from `UserSetting`; rows saved before this page
// existed may hold values outside the current option lists, so they stay strings.

export interface PreferencesDto {
    currencyCode: string;
    locale: string;
    timezone: string;
    dateFormat: string;
    theme: string;
    weekStartsOn: number;
    /** null until the user saves preferences for the first time. */
    updatedAt: string | null;
}
