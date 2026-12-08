import enActivities from "./en/(protected)/daily-life/translation.activities.json"
import enJournal from "./en/(protected)/daily-life/translation.journal.json"
import enGoals from "./en/(protected)/personal-growth/translation.goals.json"
import enSidebar from "./en/layout/translation.sidebar.json"
import enTopbar from "./en/layout/translation.topbar.json"
import enTranslation from "./en/layout/translation.json"
import loActivities from "./lo/(protected)/daily-life/translation.activities.json"
import loJournal from "./lo/(protected)/daily-life/translation.journal.json"
import loGoals from "./lo/(protected)/personal-growth/translation.goals.json"
import loSidebar from "./lo/layout/translation.sidebar.json"
import loTopbar from "./lo/layout/translation.topbar.json"
import loTranslation from "./lo/layout/translation.json"

export const i18nResources = {
  en: {
    translation: enTranslation,
    "app/layout/translation.sidebar": enSidebar,
    "app/layout/translation.topbar": enTopbar,
    "app/daily-life/activities/translation.activities": enActivities,
    "app/daily-life/journal/translation.journal": enJournal,
    "app/personal-growth/goals/translation.goals": enGoals,
  },
  lo: {
    translation: loTranslation,
    "app/layout/translation.sidebar": loSidebar,
    "app/layout/translation.topbar": loTopbar,
    "app/daily-life/activities/translation.activities": loActivities,
    "app/daily-life/journal/translation.journal": loJournal,
    "app/personal-growth/goals/translation.goals": loGoals,
  },
}
