import type { RouterOutputs } from "@/lib/trpc/types"
import type { ZodValidationUpdatePreferencesInput } from "@workspace/shared/schema/settings"

type PreferencesOutputs = RouterOutputs["app"]["settings"]["preferences"]

export type Preferences = PreferencesOutputs["get"]
/** Form values (input side of the shared schema). */
export type PreferencesFormValues = ZodValidationUpdatePreferencesInput
