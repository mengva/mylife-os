"use client"

import { useT } from "next-i18next/client"
import trpc from "@/lib/trpc/client"
import { runWithToast } from "@/lib/toast/run-with-toast"
import { NS, RECENT_UPLOADS_SHOWN, SONG_OPTIONS_SHOWN } from "../upload.constants"

/** The caller's songs that match a search, last changed first. */
export function useSongOptions(search: string) {
  const query = trpc.app.music.songs.list.useQuery(
    { search: search.trim() || undefined, page: 1, limit: SONG_OPTIONS_SHOWN },
    { placeholderData: (previous) => previous },
  )
  return {
    songs: query.data?.items ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  }
}

/** Versions of a song, newest first. */
export function useVersionOptions(songId: string | null) {
  const query = trpc.app.music.versions.list.useQuery({ songId: songId ?? "" }, { enabled: Boolean(songId) })
  return songId ? (query.data?.versions ?? []) : []
}

/** One page of the uploaded audio files, newest first. */
export function useRecentUploads(page: number) {
  const query = trpc.app.music.upload.recent.useQuery(
    { page, limit: RECENT_UPLOADS_SHOWN },
    { placeholderData: (previous) => previous },
  )
  return {
    items: query.data?.items ?? [],
    total: query.data?.total ?? 0,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  }
}

/** Deletes an uploaded audio file and shows the server's localized message. */
export function useDeleteUpload() {
  const { t } = useT(NS)
  const utils = trpc.useUtils()
  // An audio file shows up in the library, playlists, versions and songs: refresh all music data.
  const mutation = trpc.app.music.upload.remove.useMutation({ onSuccess: () => utils.app.music.invalidate() })
  return async (id: string) => {
    await runWithToast(mutation.mutateAsync({ id }), t("error.delete"))
  }
}
