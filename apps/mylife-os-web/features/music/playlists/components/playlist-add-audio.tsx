"use client"

import { useState } from "react"
import { Plus, Search } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { NativeSelect, NativeSelectOption } from "@workspace/ui/components/native-select"
import { useDebouncedValue } from "@/hooks/use-debounced-value"
import { formatDuration } from "@/lib/music/music-format"
import { trackDetail } from "@/lib/music/track-detail"
import { LIBRARY_SEARCH_MAX_LENGTH } from "@workspace/shared/schema/music"
import { useAudioOptions } from "../hooks/use-playlists"
import { NS, SEARCH_DEBOUNCE_MS } from "../playlists.constants"

interface Props {
  /** Audio already in the playlist (not offered again). */
  usedAudioIds: Set<string>
  disabled: boolean
  /** Rejects when the server refuses; its message is already shown. */
  onAdd: (audioId: string) => Promise<void>
}

/** Searches the music library and adds one audio file to the open playlist. */
export function PlaylistAddAudio({ usedAudioIds, disabled, onAdd }: Props) {
  const { t } = useT(NS)
  const [searchInput, setSearchInput] = useState("")
  const search = useDebouncedValue(searchInput, SEARCH_DEBOUNCE_MS)
  const [picked, setPicked] = useState("")
  const { audios, isLoading } = useAudioOptions(search)

  const available = audios.filter((audio) => !usedAudioIds.has(audio.id))
  // A new search can hide the picked audio; then nothing is picked.
  const audioId = available.some((audio) => audio.id === picked) ? picked : ""

  return (
    <div className="mt-4 space-y-2.5 border-t border-border pt-4">
      <label className="relative block">
        <span className="sr-only">{t("searchAudio")}</span>
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder={t("searchAudio")}
          maxLength={LIBRARY_SEARCH_MAX_LENGTH}
          className="h-10 rounded-xl pl-9"
        />
      </label>
      {!isLoading && available.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("noAudio")}</p>
      ) : (
        <div className="flex flex-wrap gap-2.5">
          <NativeSelect
            value={audioId}
            onChange={(e) => setPicked(e.target.value)}
            aria-label={t("addPlaceholder")}
            className="min-w-44 flex-1 [&_select]:h-10 [&_select]:rounded-xl"
          >
            <NativeSelectOption value="">{t("addPlaceholder")}</NativeSelectOption>
            {available.map((audio) => (
              <NativeSelectOption key={audio.id} value={audio.id}>
                {audio.title} · {trackDetail(audio)} · {formatDuration(audio.durationSeconds)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <Button
            onClick={() => {
              // A refusal is already shown as a toast.
              onAdd(audioId).then(() => setPicked(""), () => undefined)
            }}
            disabled={disabled || !audioId}
            className="h-10"
          >
            <Plus className="size-4" />
            {t("add")}
          </Button>
        </div>
      )}
    </div>
  )
}
