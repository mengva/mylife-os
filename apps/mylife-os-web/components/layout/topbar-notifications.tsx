"use client"

import { useState, type ReactNode } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Bell, Check, MessageCircle, UserCheck, X } from "lucide-react"
import toast from "react-hot-toast"
import { useT } from "next-i18next/client"
import { Button, buttonVariants } from "@workspace/ui/components/button"
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@workspace/ui/components/popover"
import { cn } from "@workspace/ui/lib/utils"
import type { FriendRequestAction } from "@workspace/shared/schema/chat"
import { ChatAvatar } from "@/features/chat/conversations/components/chat-avatar"
import { NS as CHAT_NS } from "@/features/chat/conversations/conversations.constants"
import { conversationHref, CONVERSATIONS_PATH } from "@/features/chat/conversations/conversations.links"
import { formatListTime, getMessagePreview } from "@/features/chat/conversations/conversations.utils"
import { useOpenDirectConversation } from "@/features/chat/conversations/hooks/use-conversations"
import { useMessageNotifications } from "@/features/chat/conversations/hooks/use-message-notifications"
import { NS as FRIENDS_NS } from "@/features/chat/friends/friends.constants"
import { friendsTabHref } from "@/features/chat/friends/friends.utils"
import { useAcceptedRequestNotifications } from "@/features/chat/friends/hooks/use-accepted-request-notifications"
import { useFriendRequestNotifications } from "@/features/chat/friends/hooks/use-friend-request-notifications"
import { createDateFormat } from "@/lib/i18n/intl-format"
import { useAppLocale } from "@/lib/i18n/use-app-locale"

const MAX_BADGE_COUNT = 9
const MAX_UNREAD_COUNT = 99

/** The bell in the top bar: received friend requests, answered in place, accepted ones, and unread chats. */
export function TopbarNotifications() {
  const { t } = useT("layout/topbar")
  const { t: tFriends } = useT(FRIENDS_NS)
  const { t: tChat } = useT(CHAT_NS)
  const locale = useAppLocale()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [answeringId, setAnsweringId] = useState<string | null>(null)
  const friends = useFriendRequestNotifications((request) =>
    // The id keeps one toast per request.
    toast(t("topbar.friendRequestToast", { name: request.user.displayName }), {
      id: `friend-request-${request.friendshipId}`,
      icon: <Bell className="size-4 text-primary" aria-hidden="true" />,
    })
  )
  const { accepted, markSeen } = useAcceptedRequestNotifications((friend) =>
    toast(t("topbar.requestAcceptedToast", { name: friend.user.displayName }), {
      id: `friend-accepted-${friend.friendshipId}`,
      icon: <UserCheck className="size-4 shrink-0 text-primary" aria-hidden="true" />,
    })
  )
  const { open: openDirect, isOpening } = useOpenDirectConversation(tFriends("saveError"))
  const chats = useMessageNotifications((message, conversation) => {
    // One toast per conversation: a newer message replaces the text.
    const id = `chat-message-${conversation.id}`
    toast(
      <Link href={conversationHref(conversation.id)} onClick={() => toast.dismiss(id)} className="block">
        <b className="line-clamp-1 font-semibold wrap-anywhere">{conversation.title}</b>
        <span className="line-clamp-2 wrap-anywhere">{message.content ?? t("topbar.newMessage")}</span>
      </Link>,
      { id, icon: <MessageCircle className="size-4 shrink-0 text-primary" aria-hidden="true" /> }
    )
  })

  // Accepted requests need no answer: seeing them once in the open list is enough.
  const changeOpen = (next: boolean) => {
    if (open && !next) markSeen()
    setOpen(next)
  }
  const close = () => changeOpen(false)

  // Chats, not messages: twenty messages from one person count as one.
  const count = friends.requests.length + accepted.length + chats.unread.length
  const dateFormat = createDateFormat(locale, { dateStyle: "medium", timeStyle: "short" })
  const previewLabels = { deleted: tChat("deletedMessage"), you: tChat("you") }

  const answer = async (friendshipId: string, action: FriendRequestAction) => {
    setAnsweringId(friendshipId)
    // The result toast is already shown.
    await friends.respond(friendshipId, action).catch(() => undefined)
    setAnsweringId(null)
  }

  const message = async (userId: string) => {
    const conversationId = await openDirect(userId)
    if (!conversationId) return
    close()
    router.push(conversationHref(conversationId))
  }

  const retry = () => {
    if (friends.isError) void friends.refetch()
    if (chats.isError) void chats.refetch()
  }

  return (
    <Popover open={open} onOpenChange={changeOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="relative size-10 rounded-xl border-border bg-surface hover:bg-brand-soft"
            aria-label={count > 0 ? t("topbar.notificationsCount", { count }) : t("topbar.notifications")}
          />
        }
      >
        <Bell className="size-[18px]" aria-hidden="true" />
        {count > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-1 -right-1 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-primary px-1 text-[11px] leading-none font-bold text-primary-foreground"
          >
            {count > MAX_BADGE_COUNT ? `${MAX_BADGE_COUNT}+` : count}
          </span>
        )}
      </PopoverTrigger>

      <PopoverContent align="end" sideOffset={8} className="w-88 max-w-[calc(100vw-2rem)] gap-0 rounded-xl p-0">
        <PopoverTitle className="px-4 py-3 text-sm font-semibold">{t("topbar.notifications")}</PopoverTitle>

        <div className="max-h-[min(26rem,60dvh)] overflow-y-auto border-t border-border">
          {(friends.isError || chats.isError) && (
            <div className="px-4 py-6 text-center">
              <p className="mb-3 text-destructive">{tChat("loadError")}</p>
              <Button variant="outline" size="sm" onClick={retry}>
                {tChat("retryLoad")}
              </Button>
            </div>
          )}

          {count === 0 && !friends.isError && !chats.isError && (
            <p className="px-4 py-8 text-center text-muted-foreground">{t("topbar.noNotifications")}</p>
          )}

          {friends.requests.length > 0 && (
            <Section title={t("topbar.friendRequests")}>
              {friends.requests.map(({ friendshipId, user, createdAt }) => (
                <li key={friendshipId} className="flex gap-3 px-4 py-2.5">
                  <ChatAvatar name={user.displayName} src={user.avatar} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{user.displayName}</p>
                    <p className="text-muted-foreground">{t("topbar.friendRequest")}</p>
                    <time dateTime={createdAt} className="text-xs text-muted-foreground">
                      {dateFormat.format(new Date(createdAt))}
                    </time>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <Button size="sm" disabled={answeringId !== null} onClick={() => void answer(friendshipId, "ACCEPT")}>
                        <Check className="size-4" />
                        {tFriends("actions.accept")}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={answeringId !== null}
                        onClick={() => void answer(friendshipId, "DECLINE")}
                      >
                        <X className="size-4" />
                        {tFriends("actions.decline")}
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </Section>
          )}

          {accepted.length > 0 && (
            <Section title={t("topbar.acceptedRequests")}>
              {accepted.map(({ friendshipId, user, since }) => (
                <li key={friendshipId} className="flex gap-3 px-4 py-2.5">
                  <ChatAvatar name={user.displayName} src={user.avatar} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{user.displayName}</p>
                    <p className="text-muted-foreground">{t("topbar.requestAccepted")}</p>
                    <time dateTime={since} className="text-xs text-muted-foreground">
                      {dateFormat.format(new Date(since))}
                    </time>
                    <div className="mt-2">
                      <Button size="sm" variant="outline" disabled={isOpening} onClick={() => void message(user.id)}>
                        <MessageCircle className="size-4" />
                        {tFriends("actions.message")}
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </Section>
          )}

          {chats.unread.length > 0 && (
            <Section title={t("topbar.messages")}>
              {chats.unread.map((chat) => (
                <li key={chat.id}>
                  <Link
                    href={conversationHref(chat.id)}
                    onClick={close}
                    className="flex items-center gap-3 px-4 py-2.5 transition-colors hover:bg-brand-soft focus-visible:bg-brand-soft focus-visible:outline-none"
                  >
                    <ChatAvatar name={chat.title} src={chat.avatar} isOnline={chat.otherUser?.isOnline} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <b className="truncate font-semibold">{chat.title}</b>
                        <span className="shrink-0 text-xs text-muted-foreground">{formatListTime(chat.lastMessageAt, locale)}</span>
                      </span>
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-muted-foreground">{getMessagePreview(chat.lastMessage, previewLabels)}</span>
                        <span
                          className="grid min-w-5 shrink-0 place-items-center rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-foreground"
                          aria-label={tChat("unread", { count: chat.unreadCount })}
                        >
                          {chat.unreadCount > MAX_UNREAD_COUNT ? `${MAX_UNREAD_COUNT}+` : chat.unreadCount}
                        </span>
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </Section>
          )}
        </div>

        <div className="flex gap-1 border-t border-border p-1.5">
          <FooterLink href={friendsTabHref("requests")} onClick={close}>
            {t("topbar.viewRequests")}
          </FooterLink>
          <FooterLink href={CONVERSATIONS_PATH} onClick={close}>
            {t("topbar.openChat")}
          </FooterLink>
        </div>
      </PopoverContent>
    </Popover>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-border py-1.5 not-first:border-t">
      <h3 className="px-4 pt-1.5 pb-1 text-xs font-semibold text-muted-foreground">{title}</h3>
      <ul>{children}</ul>
    </section>
  )
}

function FooterLink({ href, onClick, children }: { href: string; onClick: () => void; children: ReactNode }) {
  return (
    <Link href={href} onClick={onClick} className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "flex-1")}>
      {children}
    </Link>
  )
}
