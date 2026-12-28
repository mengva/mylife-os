"use client"

import { useMemo } from "react"
import { AlertCircle, Reply, RotateCw, Trash2 } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import type { MessageReactionEmoji } from "@workspace/shared/schema/chat"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { NS } from "../conversations.constants"
import { isLargeEmojiMessage } from "../conversations.emoji"
import { splitLinks } from "../conversations.linkify"
import type { ThreadMessage } from "../conversations.types"
import { formatMessageTime, getMessageText } from "../conversations.utils"
import { MessageAttachments } from "./message-attachments"
import { MessageReactions, ReactionPicker } from "./message-reactions"

interface Props {
  message: ThreadMessage
  /** Name shown on a reply preview. */
  replyAuthor: string | null
  showSeen: boolean
  /** False when the user can no longer write in the conversation. */
  canReact: boolean
  onReact: (emoji: MessageReactionEmoji | null) => void
  onReply: () => void
  onDelete: () => void
  onRetry: () => void
  onDiscard: () => void
  onLinksExpired: () => void
}

export function MessageBubble({
  message,
  replyAuthor,
  showSeen,
  canReact,
  onReact,
  onReply,
  onDelete,
  onRetry,
  onDiscard,
  onLinksExpired,
}: Props) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const { isMine, isDeleted, status } = message
  const isLargeEmoji = !isDeleted && isLargeEmojiMessage(message.content ?? "")
  const canAct = status === "sent" && !isDeleted

  return (
    <div className={cn("group flex flex-col gap-1", isMine ? "items-end" : "items-start")}>
      <div className={cn("flex max-w-[85%] items-center gap-1 sm:max-w-[70%]", isMine && "flex-row-reverse")}>
        <div
          className={cn(
            "min-w-0 rounded-2xl px-3.5 py-2 text-sm leading-relaxed shadow-sm",
            isDeleted
              ? "border border-dashed border-border bg-transparent text-muted-foreground italic"
              : isMine
                ? "rounded-br-md bg-primary text-primary-foreground"
                : "rounded-bl-md bg-muted text-foreground",
            status === "sending" && "opacity-70"
          )}
        >
          {message.replyTo && !isDeleted && (
            <div
              className={cn(
                "mb-1.5 rounded-lg border-l-2 px-2 py-1 text-xs",
                isMine ? "border-primary-foreground/60 bg-primary-foreground/10" : "border-primary bg-card/60"
              )}
            >
              {replyAuthor && <p className="font-semibold">{replyAuthor}</p>}
              <p className="line-clamp-2 opacity-80">
                {getMessageText(message.replyTo, { deleted: t("deletedMessage"), photo: t("photo"), video: t("video") })}
              </p>
            </div>
          )}
          {message.attachments.length > 0 && (
            <div className={cn("-mx-2", message.content && "mb-1.5")}>
              <MessageAttachments files={message.attachments} onExpired={onLinksExpired} />
            </div>
          )}
          {(isDeleted || message.content) && (
            <p className={cn("wrap-anywhere whitespace-pre-wrap", isLargeEmoji && "text-4xl leading-tight")}>
              {isDeleted ? t("deletedMessage") : <MessageText content={message.content ?? ""} />}
            </p>
          )}
        </div>

        {canAct && (
          <div className="flex shrink-0 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 has-aria-expanded:opacity-100">
            {canReact && <ReactionPicker reactions={message.reactions} onReact={onReact} />}
            <Button size="icon-sm" variant="ghost" onClick={onReply} title={t("reply")}>
              <Reply className="size-3.5" />
              <span className="sr-only">{t("reply")}</span>
            </Button>
            {isMine && (
              <Button
                size="icon-sm"
                variant="ghost"
                className="text-destructive hover:text-destructive"
                onClick={onDelete}
                title={t("delete")}
              >
                <Trash2 className="size-3.5" />
                <span className="sr-only">{t("delete")}</span>
              </Button>
            )}
          </div>
        )}
      </div>

      <MessageReactions reactions={message.reactions} disabled={!canReact} onReact={onReact} />

      <div className="flex items-center gap-2 px-1 text-[11px] text-muted-foreground">
        {status === "failed" ? (
          <>
            <span className="inline-flex items-center gap-1 text-destructive">
              <AlertCircle className="size-3" />
              {t("failed")}
            </span>
            <button type="button" onClick={onRetry} className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
              <RotateCw className="size-3" />
              {t("retry")}
            </button>
            <button type="button" onClick={onDiscard} className="hover:underline">
              {t("delete")}
            </button>
          </>
        ) : status === "sending" ? (
          <span>{t("sending")}</span>
        ) : (
          <>
            <time dateTime={message.createdAt}>{formatMessageTime(message.createdAt, locale)}</time>
            {showSeen && <span className="font-medium text-primary">· {t("seen")}</span>}
          </>
        )}
      </div>
    </div>
  )
}

/** Message text with its links clickable. The text color is kept, so links are readable in every palette. */
function MessageText({ content }: { content: string }) {
  const parts = useMemo(() => splitLinks(content), [content])
  return parts.map((part, i) =>
    part.href ? (
      <a
        key={i}
        href={part.href}
        target="_blank"
        rel="noopener noreferrer"
        className="rounded-sm underline underline-offset-2 hover:no-underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        {part.text}
      </a>
    ) : (
      part.text
    )
  )
}
