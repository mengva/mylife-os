import { tRPCUserAuthRouter } from "@/server/modules/auth/trpc/auth.router";
import { tRPCChatConversationsRouter } from "@/server/modules/chat/conversations/trpc/conversations.router";
import { tRPCChatFriendsRouter } from "@/server/modules/chat/friends/trpc/friends.router";
import { tRPCFinanceAccountsRouter } from "@/server/modules/finance/accounts/trpc/accounts.router";
import { tRPCFinanceBudgetsRouter } from "@/server/modules/finance/budgets/trpc/budgets.router";
import { tRPCFinanceCategoriesRouter } from "@/server/modules/finance/categories/trpc/categories.router";
import { tRPCFinanceDebtsRouter } from "@/server/modules/finance/debts/trpc/debts.router";
import { tRPCFinanceOverviewRouter } from "@/server/modules/finance/overview/trpc/overview.router";
import { tRPCFinanceSavingsRouter } from "@/server/modules/finance/savings/trpc/savings.router";
import { tRPCFinanceTransactionsRouter } from "@/server/modules/finance/transactions/trpc/transactions.router";
import { tRPCMusicLibraryRouter } from "@/server/modules/music/library/trpc/library.router";
import { tRPCGoalsRouter } from "@/server/modules/personal-growth/goals/trpc/goals.router";
import { tRPCHabitsRouter } from "@/server/modules/personal-growth/habits/trpc/habits.router";
import { tRPCLearningRouter } from "@/server/modules/personal-growth/learning/trpc/learning.router";
import { tRPCReportsRouter } from "@/server/modules/reports/trpc/reports.router";
import { router } from "./trpc.procedures";

export const appRouter = router({
  app: router({
    auth: tRPCUserAuthRouter,
    dashboard: router({}),
    user: router({}),
    dailyLife: router({
      activities: router({}),
      journal: router({}),
    }),
    finance: router({
      accounts: tRPCFinanceAccountsRouter,
      budgets: tRPCFinanceBudgetsRouter,
      categories: tRPCFinanceCategoriesRouter,
      debts: tRPCFinanceDebtsRouter,
      overview: tRPCFinanceOverviewRouter,
      savings: tRPCFinanceSavingsRouter,
      transactions: tRPCFinanceTransactionsRouter,
    }),
    music: router({
      library: tRPCMusicLibraryRouter,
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
      activityHistory: router({}),
      backup: router({}),
      preferences: router({}),
      profile: router({}),
    }),
  }),
});

export type AppRouter = typeof appRouter;
