import type { QueryClient } from "@tanstack/react-query"

/**
 * Drops every answer that is no longer on the screen. Call it when someone has signed in: answers
 * stay in memory for minutes, so the next person in the same tab would see those of the one before.
 *
 * Not at sign-out: the pages are still open then and would ask the API again, without a session.
 */
export const forgetEarlierUser = (queryClient: QueryClient): void => queryClient.removeQueries({ type: "inactive" })
