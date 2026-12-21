import translationJson from "@/locales/en/translation.json"
import translationSidebarJson from "@/locales/en/layout/sidebar.json"
import translationTopbarJson from "@/locales/en/layout/topbar.json"

export { i18nResources } from "./resources"

export type TranslationJSON = typeof translationJson;
export type TranslationSidebarJSON = typeof translationSidebarJson;
export type TranslationTopbarJSON = typeof translationTopbarJson;
