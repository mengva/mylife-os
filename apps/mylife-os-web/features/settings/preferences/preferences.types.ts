import type { RouterOutputs } from "@/lib/trpc/types"
import type { ZodValidationUpdatePreferences, ZodValidationUpdatePreferencesInput } from "@workspace/shared/schema/settings"

type PreferencesOutputs = RouterOutputs["app"]["settings"]["preferences"]

export type Preferences = PreferencesOutputs["get"]
/** Form values (input side of the shared schema). */
export type PreferencesFormValues = ZodValidationUpdatePreferencesInput
/** What this browser shows now. The menus at the top change it without saving it to the account. */
export type AppearanceInUse = Pick<ZodValidationUpdatePreferences, "locale" | "theme">
