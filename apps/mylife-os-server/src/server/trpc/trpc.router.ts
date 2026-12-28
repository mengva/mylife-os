import { tRPCAdminUsersRouter } from "@/server/modules/admin/users/trpc/users.router";
import { tRPCAuthRouter } from "@/server/modules/auth/trpc/auth.router";
import { tRPCChatConversationsRouter } from "@/server/modules/chat/conversations/trpc/conversations.router";
import { tRPCChatFriendsRouter } from "@/server/modules/chat/friends/trpc/friends.router";
import { tRPCDashboardRouter } from "@/server/modules/dashboard/trpc/dashboard.router";
import { tRPCDailyLifeActivitiesRouter } from "@/server/modules/daily-life/activities/trpc/activities.router";
import { tRPCDailyLifeJournalRouter } from "@/server/modules/daily-life/journal/trpc/journal.router";
import { tRPCFinanceAccountsRouter } from "@/server/modules/finance/accounts/trpc/accounts.router";
import { tRPCFinanceBudgetsRouter } from "@/server/modules/finance/budgets/trpc/budgets.router";
import { tRPCFinanceCategoriesRouter } from "@/server/modules/finance/categories/trpc/categories.router";
import { tRPCFinanceContactsRouter } from "@/server/modules/finance/contacts/trpc/contacts.router";
import { tRPCFinanceDebtsRouter } from "@/server/modules/finance/debts/trpc/debts.router";
import { tRPCFinanceOverviewRouter } from "@/server/modules/finance/overview/trpc/overview.router";
import { tRPCFinanceRecurringRouter } from "@/server/modules/finance/recurring/trpc/recurring.router";
import { tRPCFinanceSavingsRouter } from "@/server/modules/finance/savings/trpc/savings.router";
import { tRPCFinanceTransactionsRouter } from "@/server/modules/finance/transactions/trpc/transactions.router";
import { tRPCGalleryRouter } from "@/server/modules/gallery/trpc/gallery.router";
import { tRPCMusicFoldersRouter } from "@/server/modules/music/folders/trpc/folders.router";
import { tRPCMusicHistoryRouter } from "@/server/modules/music/history/trpc/history.router";
import { tRPCMusicLibraryRouter } from "@/server/modules/music/library/trpc/library.router";
import { tRPCMusicPlaylistsRouter } from "@/server/modules/music/playlists/trpc/playlists.router";
import { tRPCMusicSongsRouter } from "@/server/modules/music/songs/trpc/songs.router";
import { tRPCMusicUploadRouter } from "@/server/modules/music/upload/trpc/upload.router";
import { tRPCMusicVersionsRouter } from "@/server/modules/music/versions/trpc/versions.router";
import { tRPCMediaRouter } from "@/server/modules/media/trpc/media.router";
import { tRPCGoalsRouter } from "@/server/modules/personal-growth/goals/trpc/goals.router";
import { tRPCHabitsRouter } from "@/server/modules/personal-growth/habits/trpc/habits.router";
import { tRPCLearningRouter } from "@/server/modules/personal-growth/learning/trpc/learning.router";
import { tRPCReportsRouter } from "@/server/modules/reports/trpc/reports.router";
import { tRPCSettingsActivityHistoryRouter } from "@/server/modules/settings/activity-history/trpc/activity-history.router";
import { tRPCSettingsBackupRouter } from "@/server/modules/settings/backup/trpc/backup.router";
import { tRPCSettingsPreferencesRouter } from "@/server/modules/settings/preferences/trpc/preferences.router";
import { tRPCSettingsProfileRouter } from "@/server/modules/settings/profile/trpc/profile.routes";
import { tRPCSettingsTrashRouter } from "@/server/modules/settings/trash/trpc/trash.router";
import { router } from "./trpc.procedures";

export const appRouter = router({
  app: router({
    auth: tRPCAuthRouter,
    dashboard: tRPCDashboardRouter,
    admin: router({
      users: tRPCAdminUsersRouter,
    }),
    dailyLife: router({
      activities: tRPCDailyLifeActivitiesRouter,
      journal: tRPCDailyLifeJournalRouter,
    }),
    finance: router({
      accounts: tRPCFinanceAccountsRouter,
      budgets: tRPCFinanceBudgetsRouter,
      categories: tRPCFinanceCategoriesRouter,
      contacts: tRPCFinanceContactsRouter,
      debts: tRPCFinanceDebtsRouter,
      overview: tRPCFinanceOverviewRouter,
      recurring: tRPCFinanceRecurringRouter,
      savings: tRPCFinanceSavingsRouter,
      transactions: tRPCFinanceTransactionsRouter,
    }),
    gallery: tRPCGalleryRouter,
    media: tRPCMediaRouter,
    music: router({
      folders: tRPCMusicFoldersRouter,
      history: tRPCMusicHistoryRouter,
      library: tRPCMusicLibraryRouter,
      playlists: tRPCMusicPlaylistsRouter,
      songs: tRPCMusicSongsRouter,
      upload: tRPCMusicUploadRouter,
      versions: tRPCMusicVersionsRouter,
    }),
    personalGrowth: router({
      goals: tRPCGoalsRouter,
      habits: tRPCHabitsRouter,
      learning: tRPCLearningRouter,
    }),
    chat: router({
      friends: tRPCChatFriendsRouter,
      conversations: tRPCChatConversationsRouter,
    }),
    reports: tRPCReportsRouter,
    settings: router({
      activityHistory: tRPCSettingsActivityHistoryRouter,
      backup: tRPCSettingsBackupRouter,
      preferences: tRPCSettingsPreferencesRouter,
      profile: tRPCSettingsProfileRouter,
      trash: tRPCSettingsTrashRouter,
    }),
  }),
});

export type AppRouter = typeof appRouter;
