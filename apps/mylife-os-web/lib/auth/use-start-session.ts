"use client"

import { useQueryClient } from "@tanstack/react-query"
import trpc from "@/lib/trpc/client"
import { forgetEarlierUser } from "./forget-earlier-user"

/** Every way to sign in calls this after the server accepted it, before it opens the dashboard. */
export function useStartSession() {
  const queryClient = useQueryClient()
  const utils = trpc.useUtils()
  return async (): Promise<void> => {
    forgetEarlierUser(queryClient)
    // `reset`, not `invalidate`: that keeps the session of the user before until the answer comes.
    await utils.app.auth.getSession.reset()
  }
}
