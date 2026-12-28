"use client"

import { useState } from "react"
import { Check, Images, Video } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { LoadError } from "@/components/common/load-error"
import { Loading } from "@/components/common/loading"
import { NS } from "../conversations.constants"
import type { LibraryItem } from "../conversations.types"
import { useLibrary } from "../hooks/use-library"

const FILTERS = [
  { kind: undefined, label: "filterAll" },
  { kind: "IMAGE", label: "filterPhotos" },
  { kind: "VIDEO", label: "filterVideos" },
] as const

interface Props {
  /** How many more files the message can take. */
  room: number
  /** Files already on the message: they cannot be added twice. */
  usedAssetIds: string[]
  onAttach: (items: LibraryItem[]) => void
}

/** The user's own photos and videos, to send without uploading them again. */
export function LibraryPicker({ room, usedAssetIds, onAttach }: Props) {
  const { t } = useT(NS)
  const [kind, setKind] = useState<LibraryItem["kind"] | undefined>(undefined)
  // Whole items, in the order they were chosen: another filter does not lose them.
  const [chosen, setChosen] = useState<LibraryItem[]>([])
  const library = useLibrary(kind)

  const toggle = (item: LibraryItem) =>
    setChosen((list) => (list.some(({ id }) => id === item.id) ? list.filter(({ id }) => id !== item.id) : [...list, item]))

  return (
    <div className="space-y-3">
      <div className="flex gap-1.5">
        {FILTERS.map((filter) => (
          <Button
            key={filter.label}
            type="button"
            size="sm"
            variant={filter.kind === kind ? "default" : "outline"}
            aria-pressed={filter.kind === kind}
            onClick={() => setKind(filter.kind)}
          >
            {t(filter.label)}
          </Button>
        ))}
      </div>

      <div className="max-h-[45dvh] min-h-40 overflow-y-auto">
        {library.isError ? (
          <LoadError message={t("loadError")} onRetry={() => void library.refetch()} />
        ) : library.isLoading ? (
          <Loading />
        ) : library.items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-8 text-center">
            <Images className="size-8 text-muted-foreground" />
            <p className="font-medium">{t("libraryEmpty")}</p>
            <p className="text-sm text-muted-foreground">{t("libraryEmptyHint")}</p>
          </div>
        ) : (
          <>
            <ul className="grid grid-cols-3 gap-2 p-1 sm:grid-cols-4">
              {library.items.map((item) => {
                const isChosen = chosen.some(({ id }) => id === item.id)
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      aria-pressed={isChosen}
                      aria-label={item.fileName}
                      title={item.fileName}
                      disabled={usedAssetIds.includes(item.assetId) || (!isChosen && chosen.length >= room)}
                      onClick={() => toggle(item)}
                      className={cn(
                        "relative aspect-square w-full overflow-hidden rounded-lg bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-50",
                        isChosen && "ring-2 ring-primary"
                      )}
                    >
                      {item.thumbnailUrl ? (
                        // Already sized by our API, and private: next/image could not read it.
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={item.thumbnailUrl} alt="" loading="lazy" className="size-full object-cover" />
                      ) : (
                        <span className="flex size-full flex-col items-center justify-center gap-1 p-1.5 text-muted-foreground">
                          <Video className="size-6 shrink-0" />
                          <span className="w-full truncate text-[11px]">{item.fileName}</span>
                        </span>
                      )}
                      {isChosen && (
                        <span className="absolute top-1 right-1 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground">
                          <Check className="size-3.5" />
                        </span>
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
            {library.hasMore && (
              <div className="flex justify-center pt-2">
                <Button type="button" size="sm" variant="outline" disabled={library.isLoadingMore} onClick={() => void library.loadMore()}>
                  {t("loadMore")}
                </Button>
              </div>
            )}
          </>
        )}
      </div>

      <Button type="button" className="w-full" disabled={chosen.length === 0} onClick={() => onAttach(chosen)}>
        {t("attachSelected", { number: chosen.length })}
      </Button>
    </div>
  )
}
