import type { inferRouterOutputs } from "@trpc/server"
import type { AppRouter } from "@/server/server/trpc/trpc.router"

type BackupOutputs = inferRouterOutputs<AppRouter>["app"]["settings"]["backup"]

export type BackupSummary = BackupOutputs["summary"]
export type BackupExport = BackupOutputs["export"]["data"]
export type { BackupSectionValue as BackupSection } from "@/server/packages/schema/settings"
