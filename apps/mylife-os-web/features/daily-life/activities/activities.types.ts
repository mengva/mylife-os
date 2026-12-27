import type { RouterOutputs } from "@/lib/trpc/types"
import type { ZodValidationCreateActivityInput } from "@workspace/shared/schema/daily-life"

// Types inferred from the tRPC router outputs (single source of truth: the backend).
type ActivitiesOutputs = RouterOutputs["app"]["dailyLife"]["activities"]

export type Activity = ActivitiesOutputs["list"][number]
export type ActivityCategory = ActivitiesOutputs["categories"]["list"][number]

/** Values sent to create / update (built from the dialog form). */
export type ActivityInput = Required<ZodValidationCreateActivityInput>

export type StatusFilter = "all" | "pending" | "done"
