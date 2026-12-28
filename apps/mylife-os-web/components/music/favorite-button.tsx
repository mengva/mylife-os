"use client"

import { Heart } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import { useFavoriteSong } from "@/lib/music/use-favorite-song"

interface Props {
  songId: string
  title: string
  isFavorite: boolean
  /** Shows the word next to the heart. */
  showLabel?: boolean
  className?: string
}

/** The heart of a song: filled for a favorite. */
export function FavoriteButton({ songId, title, isFavorite, showLabel = false, className }: Props) {
  const { t } = useT("music/common")
  const { setFavorite, saving } = useFavoriteSong(t("favorite.error"))
  const active = saving ?? isFavorite

  return (
    <Button
      variant={showLabel ? "outline" : "ghost"}
      size={showLabel ? "default" : "icon-lg"}
      aria-pressed={active}
      aria-label={t("favorite.label", { title })}
      // Not `disabled`: the button would lose the keyboard focus at every press.
      onClick={() => saving === null && setFavorite(songId, !active)}
      className={cn(active && "text-destructive hover:text-destructive", className)}
    >
      <Heart className={cn("size-4.5", active && "fill-current")} aria-hidden="true" />
      {showLabel && t(active ? "favorite.on" : "favorite.off")}
    </Button>
  )
}
