import type { QueryClient } from "@tanstack/react-query"
import { resetUserStores } from "@/lib/store/user-store"

/**
 * Drops every answer that is no longer on the screen and empties the user stores. Call it when
 * someone has signed in: both stay in memory, so the next person in the same tab would see those
 * of the one before.
 *
 * Not at sign-out: the pages are still open then and would ask the API again, without a session.
 */
export const forgetEarlierUser = (queryClient: QueryClient): void => {
  queryClient.removeQueries({ type: "inactive" })
  resetUserStores()
}
