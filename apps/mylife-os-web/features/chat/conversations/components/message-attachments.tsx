"use client"

import { useState } from "react"
import { ImageOff, Video } from "lucide-react"
import { useT } from "next-i18next/client"
import { cn } from "@workspace/ui/lib/utils"
import { NS } from "../conversations.constants"
import { frameRatio } from "../conversations.attachments"
import type { ThreadAttachment } from "../conversations.types"

interface Props {
  files: ThreadAttachment[]
  /** A link no longer works: they last one to two hours. */
  onExpired: () => void
}

/** The photos and videos of a message. */
export function MessageAttachments({ files, onExpired }: Props) {
  const isSingle = files.length === 1
  return (
    <div className={cn("grid w-64 max-w-full gap-1 sm:w-72", !isSingle && "grid-cols-2")}>
      {files.map((file) => (
        <AttachmentFrame key={file.key} file={file} isSingle={isSingle} onExpired={onExpired} />
      ))}
    </div>
  )
}

function AttachmentFrame({ file, isSingle, onExpired }: { file: ThreadAttachment; isSingle: boolean; onExpired: () => void }) {
  const { t } = useT(NS)
  // Every load of the messages brings new links. The one in use is kept until it fails, so a video does not start again.
  const [url, setUrl] = useState(file.url)
  const [failed, setFailed] = useState(false)
  if (failed && file.url !== url) {
    setUrl(file.url)
    setFailed(false)
  }

  const onError = () => {
    setFailed(true)
    if (file.url === url) onExpired()
  }

  const isVideo = file.kind === "VIDEO"
  // A video needs the whole width for its buttons.
  const isWide = isSingle || isVideo
  const frame = cn("overflow-hidden rounded-xl bg-muted text-muted-foreground", isWide && "col-span-full")
  const style = { aspectRatio: isWide ? frameRatio(file.width, file.height) : 1 }

  if (failed || !url) {
    const Icon = isVideo ? Video : ImageOff
    return (
      <div className={cn(frame, "flex flex-col items-center justify-center gap-1.5 p-3 text-center text-xs")} style={style}>
        <Icon className="size-6 shrink-0" />
        <span className="line-clamp-2 wrap-anywhere">{failed ? t("fileUnavailable") : file.fileName}</span>
      </div>
    )
  }
  if (isVideo) {
    return (
      <video
        src={url}
        controls
        preload="metadata"
        playsInline
        aria-label={file.fileName}
        onError={onError}
        className={cn(frame, "size-full object-contain")}
        style={style}
      />
    )
  }
  const image = (
    // Already sized by our API, and private: next/image could not read it.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt={file.fileName} onError={onError} className="size-full object-cover" />
  )
  // A picture of this device (still being sent) has no page of its own.
  if (url.startsWith("blob:")) {
    return (
      <div className={frame} style={style}>
        {image}
      </div>
    )
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(frame, "block focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none")}
      style={style}
    >
      {image}
    </a>
  )
}
