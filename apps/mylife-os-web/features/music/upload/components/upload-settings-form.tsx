"use client"

import Link from "next/link"
import { Search, SlidersHorizontal } from "lucide-react"
import { useT } from "next-i18next/client"
import { Input } from "@workspace/ui/components/input"
import { NativeSelect, NativeSelectOption } from "@workspace/ui/components/native-select"
import { MusicChip } from "@/components/music/music-chip"
import { AUDIO_KINDS, SONG_SEARCH_MAX_LENGTH, UPLOAD_TITLE_MAX_LENGTH } from "@workspace/shared/schema/music"
import { useVersionOptions } from "../hooks/use-uploads"
import { COMMON_NS, NS, SONGS_HREF } from "../upload.constants"
import type { UploadSettings, UploadSong } from "../upload.types"

interface Props {
  settings: UploadSettings
  /** The chosen song (the first of the list until one is picked). */
  song: UploadSong | null
  /** Songs that match the search. */
  songs: UploadSong[]
  search: string
  onSearch: (search: string) => void
  onChange: (settings: UploadSettings) => void
}

const SELECT_CLASS = "w-full [&_select]:h-10 [&_select]:rounded-xl"

export function UploadSettingsForm({ settings, song, songs, search, onSearch, onChange }: Props) {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const versions = useVersionOptions(song?.id ?? null)
  // The chosen song stays in the list when a new search does not match it.
  const options = song && !songs.some((s) => s.id === song.id) ? [song, ...songs] : songs
  const set = <K extends keyof UploadSettings>(key: K, value: UploadSettings[K]) => onChange({ ...settings, [key]: value })

  return (
    <section className="rounded-2xl bg-card p-5 text-card-foreground">
      <h2 className="mb-3 flex items-center gap-2 text-base font-semibold [font-family:var(--ui-display)]">
        <SlidersHorizontal className="size-4.5" />
        {t("settings.title")}
      </h2>

      <div className="mb-3.5">
        <span className="mb-1.5 block font-medium">{t("settings.song")}</span>
        <label className="relative mb-2 block">
          <span className="sr-only">{t("settings.searchSong")}</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder={t("settings.searchSong")}
            maxLength={SONG_SEARCH_MAX_LENGTH}
            className="h-10 rounded-xl pl-9"
          />
        </label>
        {options.length > 0 ? (
          <NativeSelect
            value={song?.id ?? ""}
            onChange={(e) =>
              onChange({ ...settings, song: options.find((s) => s.id === e.target.value) ?? null, versionId: "" })
            }
            aria-label={t("settings.song")}
            className={SELECT_CLASS}
          >
            {options.map((s) => (
              <NativeSelectOption key={s.id} value={s.id}>
                {s.title}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        ) : (
          <p className="text-sm text-muted-foreground">
            {search.trim() ? t("settings.noSong") : t("settings.needSong")}{" "}
            {!search.trim() && (
              <Link href={SONGS_HREF} className="font-medium text-primary underline-offset-4 hover:underline">
                {t("settings.openSongs")}
              </Link>
            )}
          </p>
        )}
      </div>

      <label className="mb-3.5 block">
        <span className="mb-1.5 block font-medium">{t("settings.version")}</span>
        <NativeSelect value={settings.versionId} onChange={(e) => set("versionId", e.target.value)} className={SELECT_CLASS}>
          <NativeSelectOption value="">{t("settings.noVersion")}</NativeSelectOption>
          {versions.map((v) => (
            <NativeSelectOption key={v.id} value={v.id}>
              v{v.versionNumber}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </label>

      <fieldset className="mb-3.5">
        <legend className="mb-1.5 font-medium">{t("settings.kind")}</legend>
        <div className="grid grid-cols-2 gap-2">
          {AUDIO_KINDS.map((kind) => (
            <MusicChip key={kind} active={settings.kind === kind} onClick={() => set("kind", kind)} className="justify-center rounded-xl">
              {tc(`kinds.${kind}`)}
            </MusicChip>
          ))}
        </div>
      </fieldset>

      <label className="mb-3.5 block">
        <span className="mb-1.5 block font-medium">{t("settings.titleLabel")}</span>
        <Input
          value={settings.title}
          maxLength={UPLOAD_TITLE_MAX_LENGTH}
          onChange={(e) => set("title", e.target.value)}
          placeholder={t("settings.titlePlaceholder")}
          className="h-10 rounded-xl"
        />
      </label>

      <label className="flex cursor-pointer items-center gap-2.5">
        <input
          type="checkbox"
          checked={settings.isPrimary}
          onChange={(e) => set("isPrimary", e.target.checked)}
          className="size-4.5 accent-primary"
        />
        {t("settings.primary")}
      </label>
    </section>
  )
}
