"use client"

import { useRef, useState } from "react"
import { FolderOpen, Smartphone, Upload } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Checkbox } from "@workspace/ui/components/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/ui/components/tabs"
import { MESSAGE_MAX_ATTACHMENTS } from "@workspace/shared/schema/chat"
import {
  MEDIA_CHAT_IMAGE_MAX_MB,
  MEDIA_IMAGE_TYPES_LABEL,
  MEDIA_VIDEO_MAX_MB,
  MEDIA_VIDEO_TYPES_LABEL,
} from "@workspace/shared/schema/media"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { pickVisualFiles, visualFileError } from "@/lib/media/visual-files"
import { NS } from "../conversations.constants"
import type { DraftAttachment, LibraryItem } from "../conversations.types"
import { LibraryPicker } from "./library-picker"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Files already on the message. */
  drafts: DraftAttachment[]
  onPickFiles: (files: File[], saveToLibrary: boolean) => void
  onPickLibrary: (items: LibraryItem[]) => void
}

/** Chooses photos and videos for a message: from the user's library, or from the phone or computer. */
export function AttachmentDialog({ open, onOpenChange, drafts, onPickFiles, onPickLibrary }: Props) {
  const { t } = useT(NS)
  const room = MESSAGE_MAX_ATTACHMENTS - drafts.length
  const close = () => onOpenChange(false)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("attachTitle")}</DialogTitle>
          <DialogDescription>{t("attachLimit", { max: MESSAGE_MAX_ATTACHMENTS })}</DialogDescription>
        </DialogHeader>
        <Tabs defaultValue="library" className="flex-col">
          <TabsList className="h-9 w-full">
            <TabsTrigger value="library">
              <FolderOpen />
              {t("tabLibrary")}
            </TabsTrigger>
            <TabsTrigger value="device">
              <Smartphone />
              {t("tabDevice")}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="library" className="pt-3">
            <LibraryPicker
              room={room}
              usedAssetIds={drafts.flatMap((draft) => draft.assetId ?? [])}
              onAttach={(items) => {
                onPickLibrary(items)
                close()
              }}
            />
          </TabsContent>
          <TabsContent value="device" className="pt-3">
            <DevicePicker
              room={room}
              onPick={(files, saveToLibrary, hasIssues) => {
                if (files.length > 0) onPickFiles(files, saveToLibrary)
                // Stay open to say why a file was left out.
                if (!hasIssues) close()
              }}
            />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}

interface DevicePickerProps {
  room: number
  onPick: (files: File[], saveToLibrary: boolean, hasIssues: boolean) => void
}

function DevicePicker({ room, onPick }: DevicePickerProps) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const input = useRef<HTMLInputElement>(null)
  const [saveToLibrary, setSaveToLibrary] = useState(false)
  const [issues, setIssues] = useState<string[]>([])

  const choose = (list: FileList | null) => {
    const chosen = [...(list ?? [])]
    if (chosen.length === 0) return
    const picked = pickVisualFiles(chosen, room, (file) => visualFileError(file, locale), t("attachLimit", { max: MESSAGE_MAX_ATTACHMENTS }))
    setIssues(picked.issues)
    onPick(picked.files, saveToLibrary, picked.issues.length > 0)
  }

  return (
    <div className="space-y-4">
      <input
        ref={input}
        type="file"
        accept="image/*,video/*"
        multiple
        // Opened by the button below, the only one a screen reader should find.
        className="hidden"
        onChange={(event) => {
          choose(event.target.files)
          event.target.value = "" // the same file can be chosen again
        }}
      />
      <Button type="button" variant="outline" className="w-full" onClick={() => input.current?.click()} disabled={room <= 0}>
        <Upload className="size-4" />
        {t("chooseFiles")}
      </Button>
      <label className="flex w-fit cursor-pointer items-center gap-2 text-sm">
        <Checkbox checked={saveToLibrary} onCheckedChange={(checked) => setSaveToLibrary(checked)} />
        {t("saveToLibrary")}
      </label>
      <p className="text-xs text-muted-foreground">
        {t("deviceHint", {
          images: MEDIA_IMAGE_TYPES_LABEL,
          imageMb: MEDIA_CHAT_IMAGE_MAX_MB,
          videos: MEDIA_VIDEO_TYPES_LABEL,
          videoMb: MEDIA_VIDEO_MAX_MB,
        })}
      </p>
      {issues.length > 0 && (
        <ul role="alert" className="space-y-1 text-xs text-destructive">
          {issues.map((issue, index) => (
            <li key={index} className="wrap-anywhere">
              {issue}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
