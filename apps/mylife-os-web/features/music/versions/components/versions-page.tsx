"use client"

import { useState } from "react"
import { GitBranchPlus } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { FinancePageHeader } from "@/components/finance/finance-page-header"
import { DemoDataNotice } from "@/components/music/demo-data-notice"
import { MusicChip } from "@/components/music/music-chip"
import { MusicCover } from "@/components/music/music-cover"
import { DEMO_AUDIOS, demoSong } from "@/lib/music/music-demo-data"
import { useDemoVersions } from "../hooks/use-demo-versions"
import { NS } from "../versions.constants"
import type { VersionViewMode } from "../versions.types"
import { SongPickerList } from "./song-picker-list"
import { VersionEditor } from "./version-editor"
import { VersionViewer } from "./version-viewer"

export default function VersionsPage() {
  const { t } = useT(NS)
  const [mode, setMode] = useState<VersionViewMode>("lyrics")
  const [editing, setEditing] = useState(false)
  const v = useDemoVersions()
  const song = demoSong(v.songId)!

  // Demo link between audio and versions: spread the song's audio across its versions.
  const songAudio = DEMO_AUDIOS.filter((a) => a.songId === v.songId)
  const linkedAudio = songAudio.filter((_, i) => (i % v.versions.length) + 1 === v.current.versionNumber)

  return (
    <div className="space-y-5 p-4 md:p-6">
      <FinancePageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <Button onClick={() => setEditing(true)} disabled={editing}>
            <GitBranchPlus className="size-4" />
            {t("newVersion")}
          </Button>
        }
      />
      <DemoDataNotice />

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[340px_1fr]">
        <SongPickerList
          selectedId={v.songId}
          versionCount={v.versionCount}
          onSelect={(id) => {
            v.selectSong(id)
            setEditing(false)
          }}
        />

        <section className="rounded-2xl bg-card p-5 text-card-foreground">
          <div className="mb-4 flex flex-wrap items-center gap-4">
            <MusicCover seed={song.id} title={song.title} size="lg" />
            <div className="min-w-0">
              <h2 className="truncate text-xl font-bold [font-family:var(--ui-display)]">{song.title}</h2>
              <p className="text-muted-foreground">
                {song.genre} · {song.bpm} BPM · {song.musicKey} ·{" "}
                {t("lineCount", { count: v.current.lyrics.split("\n").length })}
              </p>
            </div>
          </div>

          <div className="mb-4 flex flex-wrap gap-2">
            {v.versions.map((version) => (
              <MusicChip
                key={version.versionNumber}
                active={version.versionNumber === v.current.versionNumber}
                onClick={() => v.selectVersion(version.versionNumber)}
              >
                v{version.versionNumber}
                {version.versionNumber === v.versions.length && <small className="text-[11px]">{t("latest")}</small>}
              </MusicChip>
            ))}
          </div>

          {editing ? (
            <VersionEditor
              key={`${v.songId}-${v.current.versionNumber}`}
              baseVersion={v.current.versionNumber}
              initialLyrics={v.current.lyrics}
              onCancel={() => setEditing(false)}
              onSave={(lyrics, note) => {
                v.saveVersion(lyrics, note)
                setEditing(false)
              }}
            />
          ) : (
            <VersionViewer
              songId={v.songId}
              versions={v.versions}
              current={v.current}
              mode={mode}
              compareWith={v.compareWith}
              linkedAudio={linkedAudio}
              onModeChange={setMode}
              onCompareChange={v.setCompareWith}
            />
          )}
        </section>
      </div>
    </div>
  )
}
