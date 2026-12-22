"use client"

import Link from "next/link"
import { UserPlus } from "lucide-react"
import { useT } from "next-i18next/client"
import { buttonVariants } from "@workspace/ui/components/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@workspace/ui/components/dialog"
import { Loading } from "@/components/common/loading"
import trpc from "@/lib/trpc/client"
import { useOpenDirectConversation } from "../hooks/use-conversations"
import { NS } from "../conversations.constants"
import { ChatAvatar } from "./chat-avatar"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  onOpened: (conversationId: string) => void
}

export function NewChatDialog({ open, onOpenChange, onOpened }: Props) {
  const { t } = useT(NS)
  const query = trpc.app.chat.friends.overview.useQuery(undefined, { enabled: open })
  const { open: openDirect, isOpening } = useOpenDirectConversation(t("loadError"))
  const friends = query.data?.friends ?? []

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("newChatTitle")}</DialogTitle>
        </DialogHeader>
        {query.isLoading ? (
          <Loading />
        ) : friends.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-6 text-center">
            <p className="text-sm text-muted-foreground">{t("newChatEmpty")}</p>
            <Link href="/chat/friends" className={buttonVariants({ variant: "outline" })}>
              <UserPlus className="size-4" />
              {t("findFriends")}
            </Link>
          </div>
        ) : (
          <ul className="-mx-2">
            {friends.map(({ user }) => (
              <li key={user.id}>
                <button
                  type="button"
                  disabled={isOpening}
                  onClick={async () => {
                    const conversationId = await openDirect(user.id)
                    if (conversationId) {
                      onOpenChange(false)
                      onOpened(conversationId)
                    }
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-60"
                >
                  <ChatAvatar name={user.displayName} src={user.avatar} isOnline={user.isOnline} />
                  <span className="min-w-0 flex-1 truncate font-medium">{user.displayName}</span>
                  <span className="text-xs text-muted-foreground">{user.isOnline ? t("online") : t("offline")}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  )
}
