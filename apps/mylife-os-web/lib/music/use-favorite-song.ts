"use client"

import toast from "react-hot-toast"
import { getApiErrorMessage } from "@/lib/toast/run-with-toast"
import trpc from "@/lib/trpc/client"

/** Gives a song a heart or takes it away. The heart itself shows that it worked; only a failure gets a toast. */
export function useFavoriteSong(fallbackError: string) {
  const utils = trpc.useUtils()
  const mutation = trpc.app.music.songs.setFavorite.useMutation({
    onSuccess: () => utils.app.music.songs.invalidate(),
    onError: (error) => toast.error(getApiErrorMessage(error, fallbackError)),
  })
  return {
    setFavorite: (id: string, isFavorite: boolean) => mutation.mutate({ id, isFavorite }),
    /** What is being saved, until the songs are loaded again. */
    saving: mutation.isPending ? mutation.variables.isFavorite : null,
  }
}
