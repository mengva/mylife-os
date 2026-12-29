"use client"

import trpc from "@/lib/trpc/client"
import type { AudioKind, LibrarySort } from "@workspace/shared/schema/music"
import { HISTORY_PAGE_SIZE, LIBRARY_PAGE_SIZE } from "../library.constants"

interface LibraryFilter {
  kind?: AudioKind
  search: string
  folderId?: string
  sort: LibrarySort
  page: number
}

export function useLibrary({ kind, search, folderId, sort, page }: LibraryFilter) {
  const query = trpc.app.music.library.list.useQuery(
    { kind, search: search.trim() || undefined, folderId, sort, page, limit: LIBRARY_PAGE_SIZE },
    { placeholderData: (previous) => previous },
  )
  const stats = trpc.app.music.library.stats.useQuery()

  return {
    tracks: query.data?.items ?? [],
    total: query.data?.total ?? 0,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    /** The same, for who needs the new links at once. */
    reload: async () => (await query.refetch()).data?.items ?? [],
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
