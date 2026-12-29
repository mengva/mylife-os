"use client"

import { useT } from "next-i18next/client"
import { runWithToast } from "@/lib/toast/run-with-toast"
import trpc from "@/lib/trpc/client"
import { useTrashUndo } from "@/features/settings/trash"
import { GALLERY_FILTERS, NS, type GalleryFilter } from "../items.constants"
import type { GalleryItem, GalleryItemChanges } from "../items.types"

/** The user's photos and videos, newest first. Loaded again every time it is opened: its links expire. */
export function useGallery(filter: GalleryFilter) {
  const query = trpc.app.gallery.list.useInfiniteQuery(GALLERY_FILTERS[filter], {
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    refetchOnMount: "always",
  })
  return {
    items: query.data?.pages.flatMap((page) => page.items) ?? [],
    isLoading: query.isLoading,
    isError: query.isError && !query.data,
    /** Many pictures can fail at once: one load is enough for all of them. */
    refetch: () => void query.refetch({ cancelRefetch: false }),
    /** The same, for who needs the new links at once. */
    reload: async () => (await query.refetch({ cancelRefetch: false })).data?.pages.flatMap((page) => page.items) ?? [],
    hasMore: query.hasNextPage,
    isLoadingMore: query.isFetchingNextPage,
    loadMore: () => {
      if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage()
    },
  }
}

export function useGalleryMutations() {
  const { t } = useT(NS)
  const utils = trpc.useUtils()
  const runWithUndo = useTrashUndo()
  const onSuccess = () => utils.app.gallery.invalidate()
  const update = trpc.app.gallery.update.useMutation({ onSuccess })
  const remove = trpc.app.gallery.remove.useMutation({ onSuccess })

  return {
    isSaving: update.isPending,
    save: (item: GalleryItem, changes: GalleryItemChanges) =>
      runWithToast(update.mutateAsync({ id: item.id, ...changes }), t("saveError")),
    remove: (item: GalleryItem) => runWithUndo(remove.mutateAsync({ id: item.id }), t("deleteError")),
  }
}
