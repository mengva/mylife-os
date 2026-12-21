// i18n resources. Namespace name = JSON path under locales/<locale>/ (see i18n.json).
import enTranslation from "@/locales/en/translation.json"
import enSidebar from "@/locales/en/layout/sidebar.json"
import enTopbar from "@/locales/en/layout/topbar.json"
import enLogin from "@/locales/en/auth/login.json"
import enLoginOtp from "@/locales/en/auth/login-otp.json"
import enActivities from "@/locales/en/daily-life/activities.json"
import enJournal from "@/locales/en/daily-life/journal.json"
import enGoals from "@/locales/en/personal-growth/goals.json"
import loTranslation from "@/locales/lo/translation.json"
import loSidebar from "@/locales/lo/layout/sidebar.json"
import loTopbar from "@/locales/lo/layout/topbar.json"
import loLogin from "@/locales/lo/auth/login.json"
import loLoginOtp from "@/locales/lo/auth/login-otp.json"
import loActivities from "@/locales/lo/daily-life/activities.json"
import loJournal from "@/locales/lo/daily-life/journal.json"
import loGoals from "@/locales/lo/personal-growth/goals.json"

export const i18nResources = {
  en: {
    translation: enTranslation,
    "layout/sidebar": enSidebar,
    "layout/topbar": enTopbar,
    "auth/login": enLogin,
    "auth/login-otp": enLoginOtp,
    "daily-life/activities": enActivities,
    "daily-life/journal": enJournal,
    "personal-growth/goals": enGoals,
  },
  lo: {
    translation: loTranslation,
    "layout/sidebar": loSidebar,
    "layout/topbar": loTopbar,
    "auth/login": loLogin,
    "auth/login-otp": loLoginOtp,
    "daily-life/activities": loActivities,
    "daily-life/journal": loJournal,
    "personal-growth/goals": loGoals,
  },
}
