"use client"

import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react"
import { Paperclip, SendHorizontal, X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Textarea } from "@workspace/ui/components/textarea"
import { getConversationsValidation, MESSAGE_CONTENT_MAX_LENGTH, MESSAGE_MAX_ATTACHMENTS } from "@workspace/shared/schema/chat"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { NS } from "../conversations.constants"
import { insertEmoji } from "@/lib/emoji/insert-emoji"
import { areReady } from "../conversations.attachments"
import type { DraftAttachment, MessageReply } from "../conversations.types"
import { getMessageText } from "../conversations.utils"
import { useAttachments } from "../hooks/use-attachments"
import { AttachmentDialog } from "./attachment-dialog"
import { AttachmentTray } from "./attachment-tray"
import { EmojiPicker } from "./emoji-picker"

interface Props {
  conversationId: string
  replyTo: MessageReply | null
  replyAuthor: string | null
  onCancelReply: () => void
  onSend: (content: string, attachments: DraftAttachment[]) => void
  onTyping: (isTyping: boolean) => void
}

export function MessageComposer({ conversationId, replyTo, replyAuthor, onCancelReply, onSend, onTyping }: Props) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const [value, setValue] = useState("")
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const nextCaret = useRef<number | null>(null)
  const attachments = useAttachments(conversationId)
  const [attachOpen, setAttachOpen] = useState(false)

  const hasFiles = attachments.drafts.length > 0
  const canSend = (value.trim().length > 0 || hasFiles) && areReady(attachments.drafts)

  // React moves the caret to the end when the value changes; put it back after the inserted emoji.
  useLayoutEffect(() => {
    if (nextCaret.current === null) return
    inputRef.current?.setSelectionRange(nextCaret.current, nextCaret.current)
    nextCaret.current = null
  }, [value])

  const addEmoji = (emoji: string) => {
    const input = inputRef.current
    const selection = { start: input?.selectionStart ?? value.length, end: input?.selectionEnd ?? value.length }
    const next = insertEmoji(value, emoji, selection, MESSAGE_CONTENT_MAX_LENGTH)
    if (!next) return
    nextCaret.current = next.caret
    setValue(next.value)
    setError(null)
    onTyping(true)
  }

  const submit = () => {
    if (!canSend) return
    // Same rules the server uses (shared schema): only a message with files may have no text.
    const rules = getConversationsValidation(locale)
    const parsed = (hasFiles ? rules.zodValidationMessageCaption : rules.zodValidationMessageContent).safeParse(value)
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? null)
      return
    }
    onSend(parsed.data, attachments.take())
    onTyping(false)
    setValue("")
    setError(null)
    inputRef.current?.focus()
  }

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      submit()
    }
  }

  return (
    <div className="border-t border-border bg-card p-3">
      {replyTo && (
        <div className="mb-2 flex items-start gap-2 rounded-xl border-l-2 border-primary bg-tint px-3 py-2 text-sm">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-primary">{t("replyingTo", { name: replyAuthor ?? "" })}</p>
            <p className="truncate text-muted-foreground">
              {getMessageText(replyTo, { deleted: t("deletedMessage"), photo: t("photo"), video: t("video") })}
            </p>
          </div>
          <Button size="icon-sm" variant="ghost" onClick={onCancelReply} title={t("cancelReply")}>
            <X className="size-3.5" />
            <span className="sr-only">{t("cancelReply")}</span>
          </Button>
        </div>
      )}
      <AttachmentTray drafts={attachments.drafts} onRemove={attachments.remove} onRetry={attachments.retry} />
      <form
        className="flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        <Button
          type="button"
          size="icon"
          variant="ghost"
          onClick={() => setAttachOpen(true)}
          disabled={attachments.drafts.length >= MESSAGE_MAX_ATTACHMENTS}
          title={t("attach")}
        >
          <Paperclip className="size-4" />
          <span className="sr-only">{t("attach")}</span>
        </Button>
        <EmojiPicker onSelect={addEmoji} returnFocusRef={inputRef} />
        <Textarea
          ref={inputRef}
          value={value}
          rows={1}
          maxLength={MESSAGE_CONTENT_MAX_LENGTH}
          onChange={(event) => {
            setValue(event.target.value)
            if (error) setError(null)
            onTyping(event.target.value.trim().length > 0)
          }}
          onBlur={() => onTyping(false)}
          onKeyDown={onKeyDown}
          placeholder={t("composerPlaceholder")}
          aria-label={t("composerPlaceholder")}
          aria-invalid={error ? true : undefined}
          className="max-h-40 min-h-10 resize-none"
        />
        <Button type="submit" size="icon" disabled={!canSend} title={t("send")}>
          <SendHorizontal className="size-4" />
          <span className="sr-only">{t("send")}</span>
        </Button>
      </form>
      <AttachmentDialog
        open={attachOpen}
        onOpenChange={setAttachOpen}
        drafts={attachments.drafts}
        onPickFiles={attachments.addFiles}
        onPickLibrary={attachments.addFromLibrary}
      />
      {error ? (
        <p className="mt-1.5 text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : (
        <p className="mt-1.5 hidden text-[11px] text-muted-foreground sm:block">{t("composerHint")}</p>
      )}
    </div>
  )
}
