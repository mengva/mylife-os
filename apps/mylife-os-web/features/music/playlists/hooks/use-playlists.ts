"use client"

import { useT } from "next-i18next/client"
import trpc from "@/lib/trpc/client"
import { runWithToast } from "@/lib/toast/run-with-toast"
import { useTrashUndo } from "@/features/settings/trash"
import type {
  PlaylistMoveDirection,
  ZodValidationCreatePlaylist,
  ZodValidationPlaylistAudio,
} from "@workspace/shared/schema/music"
import { AUDIO_OPTIONS_SHOWN, NS } from "../playlists.constants"

export function usePlaylists() {
  const query = trpc.app.music.playlists.list.useQuery()
  return {
    playlists: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  }
}

/** A playlist with its tracks in play order. */
export function usePlaylist(id: string | null) {
  const query = trpc.app.music.playlists.get.useQuery({ id: id ?? "" }, { enabled: Boolean(id) })
  return { playlist: id ? query.data : undefined, isError: query.isError, refetch: query.refetch }
}

/** The caller's audio files that match a search, by title. */
export function useAudioOptions(search: string) {
  const query = trpc.app.music.library.list.useQuery(
    { search: search.trim() || undefined, sort: "title", page: 1, limit: AUDIO_OPTIONS_SHOWN },
    { placeholderData: (previous) => previous },
  )
  return { audios: query.data?.items ?? [], isLoading: query.isLoading }
}

/** The audio files of one song. */
export function useSongAudios(songId: string) {
  const query = trpc.app.music.library.list.useQuery({ songId, sort: "newest", page: 1, limit: AUDIO_OPTIONS_SHOWN })
  return { audios: query.data?.items ?? [], isLoading: query.isLoading, isError: query.isError, refetch: query.refetch }
}

/** Changes to playlists; each shows the server's localized message. */
export function usePlaylistMutations() {
  const { t } = useT(NS)
  const utils = trpc.useUtils()
  const runWithUndo = useTrashUndo()
  const refresh = () => utils.app.music.playlists.invalidate()

  const createMutation = trpc.app.music.playlists.create.useMutation({ onSuccess: refresh })
  // Only the list: refetching the deleted playlist itself would just fail with "not found".
  const removeMutation = trpc.app.music.playlists.remove.useMutation({
    onSuccess: () => utils.app.music.playlists.list.invalidate(),
  })
  const addMutation = trpc.app.music.playlists.addAudio.useMutation({ onSuccess: refresh })
  const removeAudioMutation = trpc.app.music.playlists.removeAudio.useMutation({ onSuccess: refresh })
  const moveMutation = trpc.app.music.playlists.moveAudio.useMutation({ onSuccess: refresh })

  return {
    create: async (input: ZodValidationCreatePlaylist) =>
      (await runWithToast(createMutation.mutateAsync(input), t("error.create"))).data,
    remove: async (id: string) => {
      await runWithUndo(removeMutation.mutateAsync({ id }), t("error.delete"))
    },
    addAudio: async (input: ZodValidationPlaylistAudio) => {
      await runWithToast(addMutation.mutateAsync(input), t("error.change"))
    },
    removeAudio: async (input: ZodValidationPlaylistAudio) => {
      await runWithToast(removeAudioMutation.mutateAsync(input), t("error.change"))
    },
    moveAudio: async (input: ZodValidationPlaylistAudio, direction: PlaylistMoveDirection) => {
      await runWithToast(moveMutation.mutateAsync({ ...input, direction }), t("error.change"))
    },
    /** True while the tracks of a playlist are being changed. */
    isChanging: addMutation.isPending || removeAudioMutation.isPending || moveMutation.isPending,
  }
}
