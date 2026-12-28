"use client"

import trpc from "@/lib/trpc/client"
import type { LibraryItem } from "../conversations.types"

/** The user's own photos and videos, newest first. Loaded again every time it is opened: its links expire. */
export function useLibrary(kind: LibraryItem["kind"] | undefined) {
  const query = trpc.app.media.listLibrary.useInfiniteQuery(
    { kind },
    { getNextPageParam: (page) => page.nextCursor ?? undefined, refetchOnMount: "always" }
  )
  return {
    items: query.data?.pages.flatMap((page) => page.items) ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    hasMore: query.hasNextPage,
    isLoadingMore: query.isFetchingNextPage,
    loadMore: () => query.fetchNextPage(),
  }
}
