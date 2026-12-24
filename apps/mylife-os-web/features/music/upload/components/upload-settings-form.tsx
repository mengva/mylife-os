"use client"

import { SlidersHorizontal } from "lucide-react"
import { useT } from "next-i18next/client"
import { Input } from "@workspace/ui/components/input"
import { NativeSelect, NativeSelectOption } from "@workspace/ui/components/native-select"
import { MusicChip } from "@/components/music/music-chip"
import { DEMO_SONGS, buildDemoVersions } from "@/lib/music/music-demo-data"
import { AUDIO_KINDS } from "@workspace/shared/schema/music"
import { COMMON_NS, NS, UPLOAD_TITLE_MAX_LENGTH } from "../upload.constants"
import type { UploadSettings } from "../upload.types"

interface Props {
  settings: UploadSettings
  onChange: (settings: UploadSettings) => void
}

const SELECT_CLASS = "w-full [&_select]:h-10 [&_select]:rounded-xl"

export function UploadSettingsForm({ settings, onChange }: Props) {
  const { t } = useT(NS)
  const { t: tc } = useT(COMMON_NS)
  const versions = buildDemoVersions(settings.songId)
  const set = <K extends keyof UploadSettings>(key: K, value: UploadSettings[K]) => onChange({ ...settings, [key]: value })

  return (
    <section className="rounded-2xl bg-card p-5 text-card-foreground">
      <h2 className="mb-3 flex items-center gap-2 text-base font-semibold [font-family:var(--ui-display)]">
        <SlidersHorizontal className="size-4.5" />
        {t("settings.title")}
      </h2>

      <label className="mb-3.5 block">
        <span className="mb-1.5 block font-medium">{t("settings.song")}</span>
        <NativeSelect
          value={settings.songId}
          onChange={(e) => onChange({ ...settings, songId: e.target.value, versionNumber: "" })}
          className={SELECT_CLASS}
        >
          {DEMO_SONGS.map((song) => (
            <NativeSelectOption key={song.id} value={song.id}>
              {song.title}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </label>

      <label className="mb-3.5 block">
        <span className="mb-1.5 block font-medium">{t("settings.version")}</span>
        <NativeSelect value={settings.versionNumber} onChange={(e) => set("versionNumber", e.target.value)} className={SELECT_CLASS}>
          <NativeSelectOption value="">{t("settings.noVersion")}</NativeSelectOption>
          {versions.map((v) => (
            <NativeSelectOption key={v.versionNumber} value={String(v.versionNumber)}>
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
