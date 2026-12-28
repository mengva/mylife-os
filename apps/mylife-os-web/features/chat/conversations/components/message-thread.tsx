"use client"

import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { ArrowLeft, Lock } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { ConfirmDialog } from "@workspace/ui/components/confirm-dialog"
import { Loading } from "@/components/common/loading"
import { useMessages } from "../hooks/use-messages"
import { useTyping } from "../hooks/use-typing"
import { AUTO_SCROLL_THRESHOLD_PX, NS } from "../conversations.constants"
import type { Conversation, MessageReply } from "../conversations.types"
import { formatDayLabel, isSameDay } from "../conversations.utils"
import { ChatAvatar } from "./chat-avatar"
import { MessageBubble } from "./message-bubble"
import { MessageComposer } from "./message-composer"

interface Props {
  conversation: Conversation
  onBack: () => void
}

export function MessageThread({ conversation, onBack }: Props) {
  const { t } = useT(NS)
  const { messages, isLoading, isError, refetch, hasOlder, isLoadingOlder, loadOlder, send, retry, discard, remove, react, refreshLinks } =
    useMessages(conversation.id, { send: t("sendError"), delete: t("deleteError"), react: t("reactError") })
  const { typingUserIds, notifyTyping } = useTyping(conversation.id)

  const [replyTo, setReplyTo] = useState<MessageReply | null>(null)
  const [pendingDelete, setPendingDelete] = useState<string | null>(null)

  const scrollRef = useRef<HTMLDivElement>(null)
  const nearBottom = useRef(true)
  const heightBeforeOlder = useRef<number | null>(null)

  const other = conversation.otherUser

  /** Name for a sender id. In a direct chat anyone who is not the other person is me. */
  const nameOf = (senderId: string | null): string | null => {
    if (!senderId) return null
    if (other) return senderId === other.id ? other.displayName : t("you")
    return conversation.participants.find((p) => p.id === senderId)?.displayName ?? null
  }

  const typingNames = typingUserIds.map((id) => nameOf(id)).filter(Boolean) as string[]

  // "Seen" goes under my newest message when the other person read up to it.
  const seenKey = useMemo(() => {
    const last = messages[messages.length - 1]
    if (!last || !last.isMine || last.status !== "sent" || !conversation.otherLastReadAt) return null
    return conversation.otherLastReadAt >= last.createdAt ? last.key : null
  }, [messages, conversation.otherLastReadAt])

  // Reset per conversation. The reply draft is cleared during render (React's "adjust state
  // when a prop changes" pattern), so the old reply never shows in the new conversation.
  const [replyConversationId, setReplyConversationId] = useState(conversation.id)
  if (replyConversationId !== conversation.id) {
    setReplyConversationId(conversation.id)
    setReplyTo(null)
  }
  useEffect(() => {
    nearBottom.current = true
  }, [conversation.id])

  // Keep the view: stick to the bottom for new messages, keep position when older ones load.
  const lastKey = messages[messages.length - 1]?.key
  const firstKey = messages[0]?.key
  useLayoutEffect(() => {
    const el = scrollRef.current
    if (!el) return
    if (heightBeforeOlder.current !== null) {
      el.scrollTop += el.scrollHeight - heightBeforeOlder.current
      heightBeforeOlder.current = null
      return
    }
    const last = messages[messages.length - 1]
    if (nearBottom.current || last?.isMine) el.scrollTop = el.scrollHeight
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastKey, firstKey, typingNames.length])

  // A reaction makes a message taller: stay at the bottom, but never pull the user down.
  const reactionRows = messages.filter((m) => m.reactions.length > 0).length
  useLayoutEffect(() => {
    const el = scrollRef.current
    if (el && nearBottom.current) el.scrollTop = el.scrollHeight
  }, [reactionRows])

  const onScroll = () => {
    const el = scrollRef.current
    if (!el) return
    nearBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < AUTO_SCROLL_THRESHOLD_PX
  }

  const onLoadOlder = () => {
    heightBeforeOlder.current = scrollRef.current?.scrollHeight ?? null
    void loadOlder()
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex items-center gap-3 border-b border-border px-3 py-2.5 sm:px-4">
        <Button size="icon-sm" variant="ghost" className="md:hidden" onClick={onBack} title={t("back")}>
          <ArrowLeft className="size-4" />
          <span className="sr-only">{t("back")}</span>
        </Button>
        <ChatAvatar name={conversation.title} src={conversation.avatar} isOnline={other?.isOnline} />
        <div className="min-w-0">
          <p className="truncate font-semibold">{conversation.title}</p>
          <p className="truncate text-xs text-muted-foreground" aria-live="polite">
            {typingNames.length > 0
              ? t("typing", { name: typingNames.join(", ") })
              : other
                ? other.isOnline
                  ? t("online")
                  : t("offline")
                : null}
          </p>
        </div>
      </header>

      <div ref={scrollRef} onScroll={onScroll} className="min-h-0 flex-1 overflow-y-auto bg-background/40 px-3 py-4 sm:px-5">
        {isError ? (
          <div className="p-6 text-center">
            <p className="mb-3 text-sm text-destructive">{t("loadError")}</p>
            <Button variant="outline" onClick={() => refetch()}>
              {t("retryLoad")}
            </Button>
          </div>
        ) : isLoading ? (
          <Loading />
        ) : (
          <div className="flex flex-col gap-2">
            {hasOlder && (
              <div className="flex justify-center pb-2">
                <Button variant="outline" size="sm" onClick={onLoadOlder} disabled={isLoadingOlder}>
                  {t("loadOlder")}
                </Button>
              </div>
            )}
            {messages.length === 0 && (
              <p className="py-10 text-center text-sm text-muted-foreground">{t("noMessages")}</p>
            )}
            {messages.map((message, index) => {
              const previous = messages[index - 1]
              const newDay = !previous || !isSameDay(previous.createdAt, message.createdAt)
              return (
                <Fragment key={message.key}>
                  {newDay && (
                    <div className="my-2 flex justify-center">
                      <span className="rounded-full bg-muted px-3 py-0.5 text-[11px] font-medium text-muted-foreground">
                        {formatDayLabel(message.createdAt, { today: t("today"), yesterday: t("yesterday") })}
                      </span>
                    </div>
                  )}
                  <MessageBubble
                    message={message}
                    replyAuthor={message.replyTo ? nameOf(message.replyTo.senderId) : null}
                    showSeen={message.key === seenKey}
                    onReply={() =>
                      message.id &&
                      setReplyTo({
                        id: message.id,
                        senderId: message.isMine ? null : other?.id ?? null,
                        type: message.type,
                        content: message.content,
                        isDeleted: message.isDeleted,
                      })
                    }
                    canReact={conversation.canSend}
                    onReact={(emoji) => message.id && void react(message.id, emoji)}
                    onDelete={() => message.id && setPendingDelete(message.id)}
                    onRetry={() => message.pending && retry(message.pending)}
                    onDiscard={() => message.pending && discard(message.pending)}
                    onLinksExpired={refreshLinks}
                  />
                </Fragment>
              )
            })}
            {typingNames.length > 0 && (
              <div className="flex items-center gap-1 px-1 pt-1" aria-hidden>
                <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.3s]" />
                <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.15s]" />
                <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground" />
              </div>
            )}
          </div>
        )}
      </div>

      {conversation.canSend ? (
        <MessageComposer
          conversationId={conversation.id}
          replyTo={replyTo}
          replyAuthor={replyTo ? (replyTo.senderId ? nameOf(replyTo.senderId) : t("you")) : null}
          onCancelReply={() => setReplyTo(null)}
          onSend={(content, attachments) => {
            send(content, replyTo, attachments)
            setReplyTo(null)
          }}
          onTyping={notifyTyping}
        />
      ) : (
        <div className="flex items-center gap-2 border-t border-border bg-muted/50 px-4 py-3 text-sm text-muted-foreground">
          <Lock className="size-4 shrink-0" />
          {t("cannotSend")}
        </div>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => !open && setPendingDelete(null)}
        title={t("deleteTitle")}
        description={t("deleteDescription")}
        confirmLabel={t("delete")}
        cancelLabel={t("cancel")}
        variant="destructive"
        onConfirm={async () => {
          if (pendingDelete) await remove(pendingDelete)
          setPendingDelete(null)
        }}
      />
    </div>
  )
}
