import type { inferRouterOutputs } from "@trpc/server"
import type { AppRouter } from "@/server/server/trpc/trpc.router"
import type { ZodValidationUpdatePreferencesInput } from "@workspace/shared/schema/settings"

type PreferencesOutputs = inferRouterOutputs<AppRouter>["app"]["settings"]["preferences"]

export type Preferences = PreferencesOutputs["get"]
/** Form values (input side of the shared schema). */
export type PreferencesFormValues = ZodValidationUpdatePreferencesInput
