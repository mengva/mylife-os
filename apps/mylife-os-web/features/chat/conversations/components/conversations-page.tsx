"use client"

import { Suspense, useState } from "react"
import { MessagesSquare, WifiOff } from "lucide-react"
import { useRouter, useSearchParams } from "next/navigation"
import { useT } from "next-i18next/client"
import { cn } from "@workspace/ui/lib/utils"
import { Loading } from "@/components/common/loading"
import { useRealtimeStatus } from "@/lib/realtime"
import { useConversation, useConversations } from "../hooks/use-conversations"
import { NS } from "../conversations.constants"
import { CONVERSATION_QUERY_PARAM, CONVERSATIONS_PATH } from "../conversations.links"
import { ConversationList } from "./conversation-list"
import { MessageThread } from "./message-thread"
import { NewChatDialog } from "./new-chat-dialog"

export default function ConversationsPage() {
  // useSearchParams needs a Suspense boundary in the App Router.
  return (
    <Suspense fallback={<Loading />}>
      <ConversationsView />
    </Suspense>
  )
}

function ConversationsView() {
  const { t } = useT(NS)
  const router = useRouter()
  const searchParams = useSearchParams()
  const selectedId = searchParams.get(CONVERSATION_QUERY_PARAM)
  const [newChatOpen, setNewChatOpen] = useState(false)

  const status = useRealtimeStatus()
  const { conversations, isLoading, isError, refetch } = useConversations()
  // A new direct chat has no messages yet, so it is not in the list: load it on its own.
  const fromList = conversations.find((c) => c.id === selectedId) ?? null
  const single = useConversation(fromList ? null : selectedId)
  const selected = fromList ?? single.conversation

  const select = (conversationId: string | null) => {
    const params = new URLSearchParams(searchParams.toString())
    if (conversationId) params.set(CONVERSATION_QUERY_PARAM, conversationId)
    else params.delete(CONVERSATION_QUERY_PARAM)
    const query = params.toString()
    router.replace(query ? `${CONVERSATIONS_PATH}?${query}` : CONVERSATIONS_PATH, { scroll: false })
  }

  return (
    <div className="space-y-3">
      {status === "closed" && (
        <div role="status" className="flex items-center gap-2 rounded-xl bg-muted px-4 py-2 text-sm text-muted-foreground">
          <WifiOff className="size-4 shrink-0" />
          {t("reconnecting")}
        </div>
      )}

      <div className="flex h-[calc(100dvh-7.5rem-var(--player-height,0px))] min-h-[520px] overflow-hidden rounded-2xl border border-border bg-card">
        <aside
          className={cn(
            "min-h-0 w-full flex-col border-border md:flex md:w-80 md:shrink-0 md:border-r",
            selectedId ? "hidden" : "flex"
          )}
        >
          <ConversationList
            conversations={conversations}
            selectedId={selectedId}
            isLoading={isLoading}
            isError={isError}
            onRetry={() => refetch()}
            onSelect={select}
            onNewChat={() => setNewChatOpen(true)}
          />
        </aside>

        <section className={cn("min-h-0 min-w-0 flex-1 flex-col", selectedId ? "flex" : "hidden md:flex")}>
          {selected ? (
            <MessageThread conversation={selected} onBack={() => select(null)} />
          ) : selectedId && single.isLoading ? (
            <Loading />
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center text-muted-foreground">
              <div className="grid size-14 place-items-center rounded-2xl bg-tint text-primary">
                <MessagesSquare className="size-7" />
              </div>
              <p>{selectedId && single.isError ? t("loadError") : t("selectConversation")}</p>
            </div>
          )}
        </section>
      </div>

      <NewChatDialog open={newChatOpen} onOpenChange={setNewChatOpen} onOpened={select} />
    </div>
  )
}
