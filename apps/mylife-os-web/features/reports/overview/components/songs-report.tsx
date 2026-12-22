"use client"

import { Music } from "lucide-react"
import { useT } from "next-i18next/client"
import { NS } from "../overview.constants"
import type { ReportSongs } from "../overview.types"
import { share } from "../overview.utils"
import { ReportBarRow } from "./report-bar-row"
import { ReportEmpty, ReportSection } from "./report-section"

const STATUSES = ["IDEA", "WRITING", "RECORDING", "FINISHED"] as const

export function SongsReport({ songs }: { songs: ReportSongs }) {
  const { t } = useT(NS)

  return (
    <ReportSection icon={Music} title={t("songs.title")} subtitle={t("songs.total", { count: songs.total })}>
      {songs.total === 0 ? (
        <ReportEmpty>{t("songs.empty")}</ReportEmpty>
      ) : (
        <div className="space-y-3">
          {STATUSES.map((status) => (
            <ReportBarRow
              key={status}
              label={t(`songs.status.${status}`)}
              value={songs.byStatus[status]}
              percent={share(songs.byStatus[status], songs.total)}
              barClass={status === "FINISHED" ? "bg-primary" : "bg-needs"}
            />
          ))}
        </div>
      )}
    </ReportSection>
  )
}
