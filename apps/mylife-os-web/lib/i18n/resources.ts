// i18n resources. Namespace name = JSON path under locales/<locale>/ (see i18n.json).
import enTranslation from "@/locales/en/translation.json"
import enSidebar from "@/locales/en/layout/sidebar.json"
import enTopbar from "@/locales/en/layout/topbar.json"
import enLogin from "@/locales/en/auth/login.json"
import enLoginOtp from "@/locales/en/auth/login-otp.json"
import enLoginEmailCode from "@/locales/en/auth/login-email-code.json"
import enResetPassword from "@/locales/en/auth/reset-password.json"
import enRegister from "@/locales/en/auth/register.json"
import enActivities from "@/locales/en/daily-life/activities.json"
import enJournal from "@/locales/en/daily-life/journal.json"
import enGoals from "@/locales/en/personal-growth/goals.json"
import enHabits from "@/locales/en/personal-growth/habits.json"
import enLearning from "@/locales/en/personal-growth/learning.json"
import enFinanceCommon from "@/locales/en/finance/common.json"
import enFinanceAccounts from "@/locales/en/finance/accounts.json"
import enFinanceCategories from "@/locales/en/finance/categories.json"
import enFinanceTransactions from "@/locales/en/finance/transactions.json"
import enFinanceBudgets from "@/locales/en/finance/budgets.json"
import enFinanceSavings from "@/locales/en/finance/savings.json"
import enFinanceRecurring from "@/locales/en/finance/recurring.json"
import enFinanceDebts from "@/locales/en/finance/debts.json"
import enFinanceContacts from "@/locales/en/finance/contacts.json"
import enFinanceOverview from "@/locales/en/finance/overview.json"
import enMusicCommon from "@/locales/en/music/common.json"
import enMusicHistory from "@/locales/en/music/history.json"
import enMusicLibrary from "@/locales/en/music/library.json"
import enMusicPlaylists from "@/locales/en/music/playlists.json"
import enMusicVersions from "@/locales/en/music/versions.json"
import enMusicUpload from "@/locales/en/music/upload.json"
import enMusicSongs from "@/locales/en/music/songs.json"
import enReportsOverview from "@/locales/en/reports/overview.json"
import enDashboardOverview from "@/locales/en/dashboard/overview.json"
import enDashboardGreetings from "@/locales/en/dashboard/greetings.json"
import enChatConversations from "@/locales/en/chat/conversations.json"
import enChatFriends from "@/locales/en/chat/friends.json"
import enSeo from "@/locales/en/seo.json"
import enMarketingLanding from "@/locales/en/marketing/landing.json"
import enSettingsProfile from "@/locales/en/settings/profile.json"
import enSettingsPreferences from "@/locales/en/settings/preferences.json"
import enSettingsActivityHistory from "@/locales/en/settings/activity-history.json"
import enSettingsBackup from "@/locales/en/settings/backup.json"
import enSettingsTrash from "@/locales/en/settings/trash.json"
import enAdminUsers from "@/locales/en/admin/users.json"
import loTranslation from "@/locales/lo/translation.json"
import loSidebar from "@/locales/lo/layout/sidebar.json"
import loTopbar from "@/locales/lo/layout/topbar.json"
import loLogin from "@/locales/lo/auth/login.json"
import loLoginOtp from "@/locales/lo/auth/login-otp.json"
import loLoginEmailCode from "@/locales/lo/auth/login-email-code.json"
import loResetPassword from "@/locales/lo/auth/reset-password.json"
import loRegister from "@/locales/lo/auth/register.json"
import loActivities from "@/locales/lo/daily-life/activities.json"
import loJournal from "@/locales/lo/daily-life/journal.json"
import loGoals from "@/locales/lo/personal-growth/goals.json"
import loHabits from "@/locales/lo/personal-growth/habits.json"
import loLearning from "@/locales/lo/personal-growth/learning.json"
import loFinanceCommon from "@/locales/lo/finance/common.json"
import loFinanceAccounts from "@/locales/lo/finance/accounts.json"
import loFinanceCategories from "@/locales/lo/finance/categories.json"
import loFinanceTransactions from "@/locales/lo/finance/transactions.json"
import loFinanceBudgets from "@/locales/lo/finance/budgets.json"
import loFinanceSavings from "@/locales/lo/finance/savings.json"
import loFinanceRecurring from "@/locales/lo/finance/recurring.json"
import loFinanceDebts from "@/locales/lo/finance/debts.json"
import loFinanceContacts from "@/locales/lo/finance/contacts.json"
import loFinanceOverview from "@/locales/lo/finance/overview.json"
import loMusicCommon from "@/locales/lo/music/common.json"
import loMusicHistory from "@/locales/lo/music/history.json"
import loMusicLibrary from "@/locales/lo/music/library.json"
import loMusicPlaylists from "@/locales/lo/music/playlists.json"
import loMusicVersions from "@/locales/lo/music/versions.json"
import loMusicUpload from "@/locales/lo/music/upload.json"
import loMusicSongs from "@/locales/lo/music/songs.json"
import loReportsOverview from "@/locales/lo/reports/overview.json"
import loDashboardOverview from "@/locales/lo/dashboard/overview.json"
import loDashboardGreetings from "@/locales/lo/dashboard/greetings.json"
import loChatConversations from "@/locales/lo/chat/conversations.json"
import loChatFriends from "@/locales/lo/chat/friends.json"
import loSeo from "@/locales/lo/seo.json"
import loMarketingLanding from "@/locales/lo/marketing/landing.json"
import loSettingsProfile from "@/locales/lo/settings/profile.json"
import loSettingsPreferences from "@/locales/lo/settings/preferences.json"
import loSettingsActivityHistory from "@/locales/lo/settings/activity-history.json"
import loSettingsBackup from "@/locales/lo/settings/backup.json"
import loSettingsTrash from "@/locales/lo/settings/trash.json"
import loAdminUsers from "@/locales/lo/admin/users.json"

export const i18nResources = {
  en: {
    "translation": enTranslation,
    "layout/sidebar": enSidebar,
    "layout/topbar": enTopbar,
    "auth/login": enLogin,
    "auth/login-otp": enLoginOtp,
    "auth/login-email-code": enLoginEmailCode,
    "auth/reset-password": enResetPassword,
    "auth/register": enRegister,
    "daily-life/activities": enActivities,
    "daily-life/journal": enJournal,
    "personal-growth/goals": enGoals,
    "personal-growth/habits": enHabits,
    "personal-growth/learning": enLearning,
    "finance/common": enFinanceCommon,
    "finance/accounts": enFinanceAccounts,
    "finance/categories": enFinanceCategories,
    "finance/transactions": enFinanceTransactions,
    "finance/budgets": enFinanceBudgets,
    "finance/savings": enFinanceSavings,
    "finance/recurring": enFinanceRecurring,
    "finance/debts": enFinanceDebts,
    "finance/contacts": enFinanceContacts,
    "finance/overview": enFinanceOverview,
    "music/common": enMusicCommon,
    "music/history": enMusicHistory,
    "music/library": enMusicLibrary,
    "music/playlists": enMusicPlaylists,
    "music/versions": enMusicVersions,
    "music/upload": enMusicUpload,
    "music/songs": enMusicSongs,
    "reports/overview": enReportsOverview,
    "dashboard/overview": enDashboardOverview,
    "dashboard/greetings": enDashboardGreetings,
    "chat/conversations": enChatConversations,
    "chat/friends": enChatFriends,
    "seo": enSeo,
    "marketing/landing": enMarketingLanding,
    "settings/profile": enSettingsProfile,
    "settings/preferences": enSettingsPreferences,
    "settings/activity-history": enSettingsActivityHistory,
    "settings/backup": enSettingsBackup,
    "settings/trash": enSettingsTrash,
    "admin/users": enAdminUsers,
  },
  lo: {
    "translation": loTranslation,
    "layout/sidebar": loSidebar,
    "layout/topbar": loTopbar,
    "auth/login": loLogin,
    "auth/login-otp": loLoginOtp,
    "auth/login-email-code": loLoginEmailCode,
    "auth/reset-password": loResetPassword,
    "auth/register": loRegister,
    "daily-life/activities": loActivities,
    "daily-life/journal": loJournal,
    "personal-growth/goals": loGoals,
    "personal-growth/habits": loHabits,
    "personal-growth/learning": loLearning,
    "finance/common": loFinanceCommon,
    "finance/accounts": loFinanceAccounts,
    "finance/categories": loFinanceCategories,
    "finance/transactions": loFinanceTransactions,
    "finance/budgets": loFinanceBudgets,
    "finance/savings": loFinanceSavings,
    "finance/recurring": loFinanceRecurring,
    "finance/debts": loFinanceDebts,
    "finance/contacts": loFinanceContacts,
    "finance/overview": loFinanceOverview,
    "music/common": loMusicCommon,
    "music/history": loMusicHistory,
    "music/library": loMusicLibrary,
    "music/playlists": loMusicPlaylists,
    "music/versions": loMusicVersions,
    "music/upload": loMusicUpload,
    "music/songs": loMusicSongs,
    "reports/overview": loReportsOverview,
    "dashboard/overview": loDashboardOverview,
    "dashboard/greetings": loDashboardGreetings,
    "chat/conversations": loChatConversations,
    "chat/friends": loChatFriends,
    "seo": loSeo,
    "marketing/landing": loMarketingLanding,
    "settings/profile": loSettingsProfile,
    "settings/preferences": loSettingsPreferences,
    "settings/activity-history": loSettingsActivityHistory,
    "settings/backup": loSettingsBackup,
    "settings/trash": loSettingsTrash,
    "admin/users": loAdminUsers,
  },
}
