import { tRPCUserAuthRouter } from "@/server/modules/auth/tRPC/auth.router";
import { router } from "./trpc.procedures";

export const appRouter = router({
  app: router({
    auth: tRPCUserAuthRouter,
  }),
});

export type AppRouter = typeof appRouter;
