"use client"

import { useState } from "react"
import { Folder, FolderCog, FolderPlus, Folders } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { MusicChip } from "@/components/music/music-chip"
import { NS } from "../folders.constants"
import type { SongFolder } from "../folders.types"
import { FolderManagerDialog } from "./folder-manager-dialog"

interface Props {
  folders: SongFolder[]
  /** The chosen folder; undefined = songs of every folder, and of none. */
  folderId: string | undefined
  onSelect: (folderId: string | undefined) => void
  /** Shows how many songs are in each folder. */
  showCounts?: boolean
}

/** Shows the songs of one folder, and opens the window to create and change folders. */
export function FolderFilter({ folders, folderId, onSelect, showCounts = false }: Props) {
  const { t } = useT(NS)
  const [managing, setManaging] = useState(false)
  const hasFolders = folders.length > 0

  return (
    <div role="group" aria-label={t("title")} className="flex flex-wrap items-center gap-2">
      {hasFolders && (
        <MusicChip active={folderId === undefined} onClick={() => onSelect(undefined)}>
          <Folders className="size-4" aria-hidden="true" />
          {t("all")}
        </MusicChip>
      )}
      {folders.map((folder) => (
        <MusicChip key={folder.id} active={folder.id === folderId} onClick={() => onSelect(folder.id)}>
          <Folder className="size-4 shrink-0" aria-hidden="true" />
          <span className="max-w-48 truncate">{folder.name}</span>
          {showCounts && <small>{folder.songCount}</small>}
        </MusicChip>
      ))}
      <Button variant="ghost" onClick={() => setManaging(true)}>
        {hasFolders ? <FolderCog className="size-4" /> : <FolderPlus className="size-4" />}
        {t(hasFolders ? "manage" : "new")}
      </Button>
      {managing && <FolderManagerDialog onClose={() => setManaging(false)} />}
    </div>
  )
}
