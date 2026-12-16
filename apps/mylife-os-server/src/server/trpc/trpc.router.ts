import { tRPCUserAuthRouter } from "@/server/modules/auth/trpc/auth.router";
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
      accounts: router({}),
      budgets: router({}),
      categories: router({}),
      debts: router({}),
      overview: router({}),
      savings: router({}),
      transactions: router({}),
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
