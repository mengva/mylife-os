"use client"

import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react"
import { SendHorizontal, X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Textarea } from "@workspace/ui/components/textarea"
import { getConversationsValidation, MESSAGE_CONTENT_MAX_LENGTH } from "@workspace/shared/schema/chat"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { NS } from "../conversations.constants"
import { insertEmoji } from "@/lib/emoji/insert-emoji"
import type { MessageReply } from "../conversations.types"
import { EmojiPicker } from "./emoji-picker"

interface Props {
  replyTo: MessageReply | null
  replyAuthor: string | null
  onCancelReply: () => void
  onSend: (content: string) => void
  onTyping: (isTyping: boolean) => void
}

export function MessageComposer({ replyTo, replyAuthor, onCancelReply, onSend, onTyping }: Props) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const [value, setValue] = useState("")
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const nextCaret = useRef<number | null>(null)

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
    if (!value.trim()) return
    // Same rule the server uses (shared schema).
    const parsed = getConversationsValidation(locale).zodValidationMessageContent.safeParse(value)
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? null)
      return
    }
    onSend(parsed.data)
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
            <p className="truncate text-muted-foreground">{replyTo.isDeleted ? t("deletedMessage") : replyTo.content}</p>
          </div>
          <Button size="icon-sm" variant="ghost" onClick={onCancelReply} title={t("cancelReply")}>
            <X className="size-3.5" />
            <span className="sr-only">{t("cancelReply")}</span>
          </Button>
        </div>
      )}
      <form
        className="flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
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
        <Button type="submit" size="icon" disabled={!value.trim()} title={t("send")}>
          <SendHorizontal className="size-4" />
          <span className="sr-only">{t("send")}</span>
        </Button>
      </form>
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
