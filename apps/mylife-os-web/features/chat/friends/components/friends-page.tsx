"use client"

import { Suspense, useState } from "react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { Ban, Check, MessageCircle, UserMinus, Users, X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { ConfirmDialog } from "@workspace/ui/components/confirm-dialog"
import { cn } from "@workspace/ui/lib/utils"
import { Loading } from "@/components/common/loading"
import { FinanceEmptyState } from "@/components/finance/finance-empty-state"
import { FinancePageHeader } from "@/components/finance/finance-page-header"
import { formatDateOnly } from "@/lib/finance/finance-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { CONVERSATION_QUERY_PARAM, useChatRealtime, useOpenDirectConversation } from "@/features/chat/conversations"
import { useFriends } from "../hooks/use-friends"
import { FRIEND_TAB_QUERY_PARAM, FRIEND_TABS, NS, type FriendTab } from "../friends.constants"
import type { FriendUser } from "../friends.types"
import { toFriendTab } from "../friends.utils"
import { FriendRow } from "./friend-row"
import { FriendSearchCard } from "./friend-search-card"

type PendingConfirm = { kind: "remove" | "block"; user: FriendUser } | null

export default function FriendsPage() {
  // useSearchParams needs a Suspense boundary in the App Router.
  return (
    <Suspense fallback={<Loading />}>
      <FriendsView />
    </Suspense>
  )
}

function FriendsView() {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const router = useRouter()
  const pathname = usePathname()
  // In the URL, so the notifications in the top bar can open the requests.
  const tab = toFriendTab(useSearchParams().get(FRIEND_TAB_QUERY_PARAM))
  const setTab = (value: FriendTab) =>
    router.replace(`${pathname}?${FRIEND_TAB_QUERY_PARAM}=${value}`, { scroll: false })
  useChatRealtime()

  const [confirm, setConfirm] = useState<PendingConfirm>(null)
  const { overview, isLoading, isError, refetch, sendRequest, respond, cancel, remove, block, unblock } = useFriends()
  const { open: openDirect, isOpening } = useOpenDirectConversation(t("saveError"))

  const run = (action: Promise<unknown>) => action.catch(() => undefined)
  const date = (iso: string) => formatDateOnly(iso.slice(0, 10), locale)

  const message = async (userId: string) => {
    const conversationId = await openDirect(userId)
    if (conversationId) router.push(`/chat/conversations?${CONVERSATION_QUERY_PARAM}=${conversationId}`)
  }

  const counts: Record<FriendTab, number> = {
    friends: overview.friends.length,
    requests: overview.incoming.length + overview.outgoing.length,
    blocked: overview.blocked.length,
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <FinancePageHeader title={t("title")} subtitle={t("subtitle")} />

      <FriendSearchCard
        onAdd={sendRequest}
        onAccept={(id) => respond(id, "ACCEPT")}
        onDecline={(id) => respond(id, "DECLINE")}
        onCancel={cancel}
        onUnblock={unblock}
        onMessage={(userId) => void message(userId)}
      />

      <div role="tablist" className="inline-flex flex-wrap rounded-xl bg-muted p-1">
        {FRIEND_TABS.map((value) => (
          <button
            key={value}
            role="tab"
            type="button"
            aria-selected={tab === value}
            onClick={() => setTab(value)}
            className={cn(
              "relative rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
              tab === value ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {t(`tabs.${value}`, { count: counts[value] })}
            {value === "requests" && overview.incoming.length > 0 && (
              <span aria-hidden className="absolute top-1 right-1 size-2 rounded-full bg-primary" />
            )}
          </button>
        ))}
      </div>

      {isError ? (
        <div className="rounded-2xl bg-card p-6 text-center">
          <p className="mb-3 text-sm text-destructive">{t("loadError")}</p>
          <Button variant="outline" onClick={() => refetch()}>
            {t("retry")}
          </Button>
        </div>
      ) : isLoading ? (
        <Loading />
      ) : tab === "friends" ? (
        overview.friends.length === 0 ? (
          <FinanceEmptyState icon={Users} title={t("emptyFriends")} />
        ) : (
          <ul className="divide-y divide-border rounded-2xl border border-border bg-card px-4">
            {overview.friends.map((friend) => (
              <FriendRow
                key={friend.friendshipId}
                user={friend.user}
                showPresence
                subtitle={friend.user.isOnline ? t("online") : t("friendsSince", { date: date(friend.since) })}
                actions={
                  <>
                    <Button size="sm" onClick={() => void message(friend.user.id)} disabled={isOpening}>
                      <MessageCircle className="size-4" />
                      {t("actions.message")}
                    </Button>
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      onClick={() => setConfirm({ kind: "remove", user: friend.user })}
                      title={t("actions.removeFriend")}
                    >
                      <UserMinus className="size-4" />
                      <span className="sr-only">{t("actions.removeFriend")}</span>
                    </Button>
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      className="text-destructive hover:text-destructive"
                      onClick={() => setConfirm({ kind: "block", user: friend.user })}
                      title={t("actions.block")}
                    >
                      <Ban className="size-4" />
                      <span className="sr-only">{t("actions.block")}</span>
                    </Button>
                  </>
                }
              />
            ))}
          </ul>
        )
      ) : tab === "requests" ? (
        <div className="space-y-4">
          <section>
            <h2 className="mb-2 text-sm font-semibold text-muted-foreground">{t("incoming")}</h2>
            {overview.incoming.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-border bg-card p-4 text-sm text-muted-foreground">
                {t("emptyIncoming")}
              </p>
            ) : (
              <ul className="divide-y divide-border rounded-2xl border border-border bg-card px-4">
                {overview.incoming.map((request) => (
                  <FriendRow
                    key={request.friendshipId}
                    user={request.user}
                    subtitle={t("requestedAt", { date: date(request.createdAt) })}
                    actions={
                      <>
                        <Button size="sm" onClick={() => run(respond(request.friendshipId, "ACCEPT"))}>
                          <Check className="size-4" />
                          {t("actions.accept")}
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => run(respond(request.friendshipId, "DECLINE"))}>
                          <X className="size-4" />
                          {t("actions.decline")}
                        </Button>
                      </>
                    }
                  />
                ))}
              </ul>
            )}
          </section>
          <section>
            <h2 className="mb-2 text-sm font-semibold text-muted-foreground">{t("outgoing")}</h2>
            {overview.outgoing.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-border bg-card p-4 text-sm text-muted-foreground">
                {t("emptyOutgoing")}
              </p>
            ) : (
              <ul className="divide-y divide-border rounded-2xl border border-border bg-card px-4">
                {overview.outgoing.map((request) => (
                  <FriendRow
                    key={request.friendshipId}
                    user={request.user}
                    subtitle={t("requestedAt", { date: date(request.createdAt) })}
                    actions={
                      <Button size="sm" variant="outline" onClick={() => run(cancel(request.friendshipId))}>
                        {t("actions.cancelRequest")}
                      </Button>
                    }
                  />
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : overview.blocked.length === 0 ? (
        <FinanceEmptyState icon={Ban} title={t("emptyBlocked")} />
      ) : (
        <ul className="divide-y divide-border rounded-2xl border border-border bg-card px-4">
          {overview.blocked.map((user) => (
            <FriendRow
              key={user.id}
              user={user}
              actions={
                <Button size="sm" variant="outline" onClick={() => run(unblock(user.id))}>
                  {t("actions.unblock")}
                </Button>
              }
            />
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={
          confirm
            ? t(confirm.kind === "remove" ? "removeTitle" : "blockTitle", { name: confirm.user.displayName })
            : ""
        }
        description={confirm ? t(confirm.kind === "remove" ? "removeDescription" : "blockDescription") : ""}
        confirmLabel={confirm?.kind === "block" ? t("actions.block") : t("actions.removeFriend")}
        cancelLabel={t("cancel")}
        variant="destructive"
        onConfirm={async () => {
          if (confirm) await run(confirm.kind === "remove" ? remove(confirm.user.id) : block(confirm.user.id))
          setConfirm(null)
        }}
      />
    </div>
  )
}
