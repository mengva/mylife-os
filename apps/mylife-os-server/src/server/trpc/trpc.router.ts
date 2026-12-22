import { tRPCUserAuthRouter } from "@/server/modules/auth/trpc/auth.router";
import { tRPCFinanceAccountsRouter } from "@/server/modules/finance/accounts/trpc/accounts.router";
import { tRPCFinanceBudgetsRouter } from "@/server/modules/finance/budgets/trpc/budgets.router";
import { tRPCFinanceCategoriesRouter } from "@/server/modules/finance/categories/trpc/categories.router";
import { tRPCFinanceDebtsRouter } from "@/server/modules/finance/debts/trpc/debts.router";
import { tRPCFinanceOverviewRouter } from "@/server/modules/finance/overview/trpc/overview.router";
import { tRPCFinanceSavingsRouter } from "@/server/modules/finance/savings/trpc/savings.router";
import { tRPCFinanceTransactionsRouter } from "@/server/modules/finance/transactions/trpc/transactions.router";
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
    personalGrowth: router({
      goals: router({}),
      habits: router({}),
      leaning: router({}),
    }),
    reports: router({}),
    settings: router({
      activityHistory: router({}),
      backup: router({}),
      preferences: router({}),
      profile: router({}),
    }),
  }),
});

export type AppRouter = typeof appRouter;
