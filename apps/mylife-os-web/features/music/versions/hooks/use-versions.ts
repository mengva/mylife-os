"use client"

import { useT } from "next-i18next/client"
import trpc from "@/lib/trpc/client"
import { runWithToast } from "@/lib/toast/run-with-toast"
import type { ZodValidationCreateSongVersion } from "@workspace/shared/schema/music"
import { NS, SONG_PICKER_PAGE_SIZE } from "../versions.constants"

/** One page of the caller's songs, last changed first. */
export function useVersionSongs(search: string, page: number) {
  const query = trpc.app.music.songs.list.useQuery(
    { search: search.trim() || undefined, page, limit: SONG_PICKER_PAGE_SIZE },
    { placeholderData: (previous) => previous },
  )
  return {
    songs: query.data?.items ?? [],
    total: query.data?.total ?? 0,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  }
}

/** A song with every version of its lyrics, newest first. */
export function useSongVersions(songId: string | null) {
  const query = trpc.app.music.versions.list.useQuery({ songId: songId ?? "" }, { enabled: Boolean(songId) })
  return { data: songId ? query.data : undefined, isError: query.isError, refetch: query.refetch }
}

/** Saves lyrics as the song's next version and shows the server's localized message. */
export function useSaveVersion() {
  const { t } = useT(NS)
  const utils = trpc.useUtils()
  const mutation = trpc.app.music.versions.create.useMutation({
    onSuccess: () => Promise.all([utils.app.music.versions.invalidate(), utils.app.music.songs.invalidate()]),
  })
  return async (input: ZodValidationCreateSongVersion) => {
    await runWithToast(mutation.mutateAsync(input), t("error.save"))
  }
}
