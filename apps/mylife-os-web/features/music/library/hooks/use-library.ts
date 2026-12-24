"use client"

import trpc from "@/lib/trpc/client"
import type { AudioKind, LibrarySort, ZodValidationRecordListenInput } from "@workspace/shared/schema/music"
import { HISTORY_PAGE_SIZE, LIBRARY_PAGE_SIZE } from "../library.constants"

interface LibraryFilter {
  kind?: AudioKind
  search: string
  sort: LibrarySort
  page: number
}

export function useLibrary({ kind, search, sort, page }: LibraryFilter) {
  const query = trpc.app.music.library.list.useQuery(
    { kind, search: search.trim() || undefined, sort, page, limit: LIBRARY_PAGE_SIZE },
    { placeholderData: (previous) => previous },
  )
  const stats = trpc.app.music.library.stats.useQuery()

  return {
    tracks: query.data?.items ?? [],
    total: query.data?.total ?? 0,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    stats: stats.data,
  }
}

export function useListeningHistory(page: number, enabled: boolean) {
  const query = trpc.app.music.library.history.useQuery({ page, limit: HISTORY_PAGE_SIZE }, { enabled })
  return {
    entries: query.data?.items ?? [],
    total: query.data?.total ?? 0,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  }
}

/** Saves a finished listen in the background (no toast: playback must not be interrupted). */
export function useRecordListen() {
  const utils = trpc.useUtils()
  const mutation = trpc.app.music.library.recordListen.useMutation({
    onSuccess: () => {
      void utils.app.music.library.history.invalidate()
      void utils.app.music.library.stats.invalidate()
      void utils.app.music.history.invalidate()
    },
  })
  return (input: ZodValidationRecordListenInput) => {
    mutation.mutate(input)
  }
}
