"use client"

import { useState } from "react"
import { Plus } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { FinancePageHeader } from "@/components/finance/finance-page-header"
import { DemoDataNotice } from "@/components/music/demo-data-notice"
import { useDemoPlaylists } from "../hooks/use-demo-playlists"
import { NS } from "../playlists.constants"
import { PlaylistDetail } from "./playlist-detail"
import { PlaylistList } from "./playlist-list"

export default function PlaylistsPage() {
  const { t } = useT(NS)
  const [adding, setAdding] = useState(false)
  const { playlists, selected, select, create, removeSelected, addAudio, removeAt, move } = useDemoPlaylists()

  return (
    <div className="space-y-5 p-4 md:p-6">
      <FinancePageHeader
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <Button onClick={() => setAdding((v) => !v)}>
            <Plus className="size-4" />
            {t("new")}
          </Button>
        }
      />
      <DemoDataNotice />

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[340px_1fr]">
        <PlaylistList
          playlists={playlists}
          selectedId={selected?.id ?? null}
          adding={adding}
          onSelect={select}
          onCreate={create}
          onAddingChange={setAdding}
        />
        <PlaylistDetail
          playlist={selected}
          onDelete={removeSelected}
          onAdd={addAudio}
          onRemove={removeAt}
          onMove={move}
        />
      </div>
    </div>
  )
}
