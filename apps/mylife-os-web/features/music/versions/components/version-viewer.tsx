"use client"

import { AudioWaveform, StickyNote } from "lucide-react"
import { useT } from "next-i18next/client"
import { cn } from "@workspace/ui/lib/utils"
import { NativeSelect, NativeSelectOption } from "@workspace/ui/components/native-select"
import { AudioKindBadge } from "@/components/music/audio-kind-badge"
import { MusicChip } from "@/components/music/music-chip"
import { MusicCover } from "@/components/music/music-cover"
import type { DateFormatter } from "@/lib/i18n/intl-format"
import { formatDuration, formatFileSize } from "@/lib/music/music-format"
import { NS } from "../versions.constants"
import type { SongVersion, VersionViewMode } from "../versions.types"
import { diffLyrics } from "../versions.utils"

interface Props {
  songId: string
  versions: SongVersion[]
  current: SongVersion
  mode: VersionViewMode
  compareWith: number | null
  dateFormat: DateFormatter
  onModeChange: (mode: VersionViewMode) => void
  onCompareChange: (versionNumber: number | null) => void
}

const DIFF_STYLE = {
  same: { line: "text-muted-foreground", sign: " ", signClass: "" },
  added: { line: "bg-primary/15", sign: "+", signClass: "text-primary" },
  removed: { line: "bg-destructive/15", sign: "−", signClass: "text-destructive" },
} as const

export function VersionViewer({ songId, versions, current, mode, compareWith, dateFormat, onModeChange, onCompareChange }: Props) {
  const { t } = useT(NS)
  const other = versions.find((v) => v.versionNumber === compareWith)
  const diff = mode === "compare" && other ? diffLyrics(other.lyrics, current.lyrics) : null
  const added = diff?.filter((d) => d.type === "added").length ?? 0
  const removed = diff?.filter((d) => d.type === "removed").length ?? 0

  return (
    <>
      <div className="mb-3.5 flex flex-wrap items-center gap-1.5">
        <MusicChip active={mode === "lyrics"} onClick={() => onModeChange("lyrics")}>
          {t("view.lyrics")}
        </MusicChip>
        <MusicChip active={mode === "compare"} onClick={() => onModeChange("compare")}>
          {t("view.compare")}
        </MusicChip>
        {mode === "compare" && (
          <NativeSelect
            value={compareWith ?? ""}
            onChange={(e) => onCompareChange(e.target.value ? Number(e.target.value) : null)}
            aria-label={t("view.compareWith")}
            className="ml-auto [&_select]:h-9 [&_select]:rounded-xl"
          >
            <NativeSelectOption value="">{t("view.compareWith")}…</NativeSelectOption>
            {versions
              .filter((v) => v.versionNumber !== current.versionNumber)
              .map((v) => (
                <NativeSelectOption key={v.versionNumber} value={v.versionNumber}>
                  v{v.versionNumber}
                </NativeSelectOption>
              ))}
          </NativeSelect>
        )}
      </div>

      <div className="mb-3.5 flex items-start gap-2.5 rounded-xl bg-brand-soft px-3.5 py-2.5">
        <StickyNote className="mt-0.5 size-4.5 shrink-0" />
        <div>
          <b>v{current.versionNumber}</b> · {dateFormat.format(new Date(current.createdAt))}
          <br />
          {current.note || t("noNote")}
        </div>
      </div>

      {diff ? (
        <>
          <div className="mb-2.5 flex gap-2.5 font-semibold">
            <span>
              v{other!.versionNumber} → v{current.versionNumber}
            </span>
            <span className="text-primary">+{added}</span>
            <span className="text-destructive">−{removed}</span>
          </div>
          {added + removed === 0 ? (
            <p className="py-8 text-center text-muted-foreground">{t("view.same")}</p>
          ) : (
            <div className="rounded-2xl bg-muted p-2 text-sm">
              {diff.map((line, i) => (
                <div key={i} className={cn("flex gap-2 rounded-lg px-2.5 py-0.5 leading-7", DIFF_STYLE[line.type].line)}>
                  <span aria-hidden="true" className={cn("w-3 shrink-0 font-bold", DIFF_STYLE[line.type].signClass)}>
                    {DIFF_STYLE[line.type].sign}
                  </span>
                  <span
                    className={cn(
                      "whitespace-pre-wrap",
                      line.type === "removed" && "line-through decoration-destructive/60",
                    )}
                  >
                    <span className="sr-only">{t(`view.diff.${line.type}`)}: </span>
                    {line.text}
                  </span>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="whitespace-pre-wrap rounded-2xl bg-muted px-4.5 py-4 text-[15px] leading-loose">{current.lyrics}</div>
      )}

      <div className="mt-4.5">
        <h3 className="mb-1.5 text-[15px] font-semibold [font-family:var(--ui-display)]">{t("linked")}</h3>
        {current.audios.length === 0 ? (
          <small className="text-muted-foreground">{t("noLinked")}</small>
        ) : (
          current.audios.map((audio) => (
            <div key={audio.id} className="flex items-center gap-3 rounded-xl p-2.5">
              <MusicCover seed={songId} title="" size="md">
                <AudioWaveform className="size-5" />
              </MusicCover>
              <div className="min-w-0 flex-1">
                <b className="block truncate font-semibold">{audio.title}</b>
                <small className="block truncate text-muted-foreground">
                  {formatDuration(audio.durationSeconds)} · {formatFileSize(audio.sizeBytes)}
                </small>
              </div>
              <AudioKindBadge kind={audio.kind} />
            </div>
          ))
        )}
      </div>
    </>
  )
}
