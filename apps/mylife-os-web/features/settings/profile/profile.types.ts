import type { RouterOutputs } from "@/lib/trpc/types"
import type { ZodValidationUpdateProfileInput } from "@workspace/shared/schema/settings"

type ProfileOutputs = RouterOutputs["app"]["settings"]["profile"]

export type ProfileOverview = ProfileOutputs["get"]
export type Profile = ProfileOverview["profile"]
export type ProfileDevice = ProfileOutputs["devices"][number]
export type ProfileSecurity = ProfileOverview["security"]

/** Form values: every text field is a string ("" = empty), gender may be null. */
export type ProfileFormValues = ZodValidationUpdateProfileInput
