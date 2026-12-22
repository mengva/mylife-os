"use client"

import { useMemo, useState } from "react"
import { MessageCirclePlus, MessagesSquare, Search } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { cn } from "@workspace/ui/lib/utils"
import { Loading } from "@/components/common/loading"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { NS } from "../conversations.constants"
import type { Conversation } from "../conversations.types"
import { formatListTime } from "../conversations.utils"
import { ChatAvatar } from "./chat-avatar"

interface Props {
  conversations: Conversation[]
  selectedId: string | null
  isLoading: boolean
  isError: boolean
  onRetry: () => void
  onSelect: (conversationId: string) => void
  onNewChat: () => void
}

export function ConversationList({ conversations, selectedId, isLoading, isError, onRetry, onSelect, onNewChat }: Props) {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const [search, setSearch] = useState("")

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return term ? conversations.filter((c) => c.title.toLowerCase().includes(term)) : conversations
  }, [conversations, search])

  const preview = (c: Conversation): string => {
    const last = c.lastMessage
    if (!last) return ""
    const text = last.isDeleted ? t("deletedMessage") : last.content ?? ""
    return last.isMine ? `${t("you")}: ${text}` : text
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-border p-4">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold">{t("title")}</h1>
          <p className="truncate text-sm text-muted-foreground">{t("subtitle")}</p>
        </div>
        <Button size="icon" onClick={onNewChat} title={t("newChat")}>
          <MessageCirclePlus className="size-4" />
          <span className="sr-only">{t("newChat")}</span>
        </Button>
      </div>

      <div className="border-b border-border p-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("searchPlaceholder")}
            aria-label={t("searchPlaceholder")}
            className="pl-9"
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {isError ? (
          <div className="p-6 text-center">
            <p className="mb-3 text-sm text-destructive">{t("loadError")}</p>
            <Button variant="outline" onClick={onRetry}>
              {t("retryLoad")}
            </Button>
          </div>
        ) : isLoading ? (
          <Loading />
        ) : conversations.length === 0 ? (
          <div className="flex flex-col items-center gap-3 p-8 text-center">
            <div className="grid size-12 place-items-center rounded-2xl bg-muted text-muted-foreground">
              <MessagesSquare className="size-6" />
            </div>
            <p className="font-medium">{t("empty")}</p>
            <p className="text-sm text-muted-foreground">{t("emptyHint")}</p>
            <Button variant="outline" onClick={onNewChat}>
              {t("newChat")}
            </Button>
          </div>
        ) : filtered.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted-foreground">{t("noSearchResult")}</p>
        ) : (
          <ul className="p-2">
            {filtered.map((c) => {
              const active = c.id === selectedId
              const unread = c.unreadCount > 0
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(c.id)}
                    aria-current={active ? "true" : undefined}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                      active ? "bg-tint" : "hover:bg-muted"
                    )}
                  >
                    <ChatAvatar name={c.title} src={c.avatar} isOnline={c.otherUser?.isOnline} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className={cn("truncate", unread ? "font-semibold" : "font-medium")}>{c.title}</span>
                        <span className="shrink-0 text-xs text-muted-foreground">{formatListTime(c.lastMessageAt, locale)}</span>
                      </span>
                      <span className="flex items-center justify-between gap-2">
                        <span className={cn("truncate text-sm", unread ? "text-foreground" : "text-muted-foreground")}>
                          {preview(c)}
                        </span>
                        {unread && (
                          <span
                            className="grid min-w-5 shrink-0 place-items-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground"
                            aria-label={t("unread", { count: c.unreadCount })}
                          >
                            {c.unreadCount > 99 ? "99+" : c.unreadCount}
                          </span>
                        )}
                      </span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
