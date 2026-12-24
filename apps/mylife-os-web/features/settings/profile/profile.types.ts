import type { inferRouterOutputs } from "@trpc/server"
import type { AppRouter } from "@/server/server/trpc/trpc.router"
import type { ZodValidationUpdateProfileInput } from "@workspace/shared/schema/settings"

type ProfileOutputs = inferRouterOutputs<AppRouter>["app"]["settings"]["profile"]

export type ProfileOverview = ProfileOutputs["get"]
export type Profile = ProfileOverview["profile"]
export type ProfileSecurity = ProfileOverview["security"]

/** Form values: every text field is a string ("" = empty), gender may be null. */
export type ProfileFormValues = ZodValidationUpdateProfileInput
