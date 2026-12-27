import type { RouterOutputs } from "@/lib/trpc/types"

type BackupOutputs = RouterOutputs["app"]["settings"]["backup"]

export type BackupSummary = BackupOutputs["summary"]
export type BackupExport = BackupOutputs["export"]["data"]
export type { BackupSectionValue as BackupSection } from "@workspace/shared/schema/settings"
