"use client"

import { useState } from "react"
import { ListMusic } from "lucide-react"
import { useT } from "next-i18next/client"
import toast from "react-hot-toast"
import { cn } from "@workspace/ui/lib/utils"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { formatDuration } from "@/lib/music/music-format"
import { NS, PLAYLIST_NAME_MAX_LENGTH } from "../playlists.constants"
import type { CreatePlaylistResult, DemoPlaylist } from "../playlists.types"
import { playlistDuration } from "../playlists.utils"
import { PlaylistCover } from "./playlist-cover"

interface Props {
  playlists: DemoPlaylist[]
  selectedId: string | null
  adding: boolean
  onSelect: (id: string) => void
  onCreate: (name: string) => CreatePlaylistResult
  onAddingChange: (adding: boolean) => void
}

export function PlaylistList({ playlists, selectedId, adding, onSelect, onCreate, onAddingChange }: Props) {
  const { t } = useT(NS)
  const [name, setName] = useState("")

  const submit = () => {
    const result = onCreate(name)
    if (result === "duplicate") toast.error(t("toast.duplicate"))
    if (result === "created") {
      toast.success(t("toast.created"))
      setName("")
      onAddingChange(false)
    }
  }

  return (
    <section className="rounded-2xl bg-card p-5 text-card-foreground">
      <h2 className="mb-3 flex items-center gap-2 text-base font-semibold [font-family:var(--ui-display)]">
        <ListMusic className="size-4.5" />
        {t("mine")}
        <small className="ml-auto font-normal text-muted-foreground [font-family:var(--ui-font)]">{playlists.length}</small>
      </h2>

      {adding && (
        <form
          className="mb-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
        >
          <Input
            autoFocus
            value={name}
            maxLength={PLAYLIST_NAME_MAX_LENGTH}
            onChange={(e) => setName(e.target.value)}
            placeholder={t("namePlaceholder")}
            aria-label={t("namePlaceholder")}
            className="h-10 rounded-xl"
          />
          <Button type="submit" disabled={!name.trim()} className="h-10">
            {t("create")}
          </Button>
        </form>
      )}

      <div className="space-y-0.5">
        {playlists.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onSelect(p.id)}
            aria-current={p.id === selectedId}
            className={cn(
              "flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition-colors hover:bg-brand-soft focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              p.id === selectedId && "bg-brand-soft",
            )}
          >
            <PlaylistCover audioIds={p.audioIds} />
            <div className="min-w-0 flex-1">
              <b className="block truncate font-semibold">{p.name}</b>
              <small className="block truncate text-muted-foreground">
                {t("trackCount", { count: p.audioIds.length })} · {formatDuration(playlistDuration(p))}
              </small>
            </div>
          </button>
        ))}
      </div>
    </section>
  )
}
