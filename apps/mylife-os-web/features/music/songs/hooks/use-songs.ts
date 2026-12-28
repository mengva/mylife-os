"use client"

import { useT } from "next-i18next/client"
import trpc from "@/lib/trpc/client"
import { runWithToast } from "@/lib/toast/run-with-toast"
import { useTrashUndo } from "@/features/settings/trash"
import type { ZodValidationCreateSong } from "@workspace/shared/schema/music"
import { NS, SONGS_PAGE_SIZE } from "../songs.constants"

interface SongsFilter {
  search: string
  favoritesOnly: boolean
  folderId?: string
  page: number
}

/** One page of the caller's songs (those with a heart, those in a folder), newest change first. */
export function useSongs({ search, favoritesOnly, folderId, page }: SongsFilter) {
  const query = trpc.app.music.songs.list.useQuery(
    { search: search.trim() || undefined, favoritesOnly: favoritesOnly || undefined, folderId, page, limit: SONGS_PAGE_SIZE },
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

/** A song with its full lyrics (the list only has a preview). */
export function useSongDetail(id: string | null) {
  const query = trpc.app.music.songs.get.useQuery({ id: id ?? "" }, { enabled: Boolean(id) })
  return { song: id ? query.data : undefined, isLoading: query.isLoading, isFetching: query.isFetching, isError: query.isError }
}

/** Create, update and delete; each shows the server's localized message. */
export function useSongMutations() {
  const { t } = useT(NS)
  const utils = trpc.useUtils()
  const runWithUndo = useTrashUndo()
  // The reports count the songs.
  const refresh = () =>
    Promise.all([utils.app.music.songs.invalidate(), utils.app.music.folders.invalidate(), utils.app.reports.invalidate()])

  const createMutation = trpc.app.music.songs.create.useMutation({ onSuccess: refresh })
  const updateMutation = trpc.app.music.songs.update.useMutation({
    // Every page of the music shows the names of songs.
    onSuccess: () => Promise.all([utils.app.music.invalidate(), utils.app.reports.invalidate()]),
  })
  // Not the open song: refetching the deleted song itself would just fail with "not found".
  const removeMutation = trpc.app.music.songs.remove.useMutation({
    onSuccess: () =>
      Promise.all([
        utils.app.music.songs.list.invalidate(),
        utils.app.music.folders.invalidate(),
        // Its audio files and listening history go with it.
        utils.app.music.library.invalidate(),
        utils.app.music.playlists.invalidate(),
        utils.app.music.upload.invalidate(),
        utils.app.music.history.invalidate(),
        utils.app.reports.invalidate(),
      ]),
  })

  return {
    create: async (input: ZodValidationCreateSong) =>
      (await runWithToast(createMutation.mutateAsync(input), t("error.save"))).data,
    update: async (id: string, input: ZodValidationCreateSong) =>
      // Empty lyrics (only a song without any may have them) are not sent: there is nothing to save as a version.
      (await runWithToast(updateMutation.mutateAsync({ id, ...input, lyrics: input.lyrics || undefined }), t("error.save"))).data,
    remove: async (id: string) => {
      await runWithUndo(removeMutation.mutateAsync({ id }), t("error.delete"))
    },
  }
}
