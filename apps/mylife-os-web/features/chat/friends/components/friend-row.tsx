import type { ReactNode } from "react"
import { ChatAvatar } from "@/features/chat/conversations"
import type { FriendUser } from "../friends.types"

interface Props {
  user: FriendUser
  subtitle?: string
  showPresence?: boolean
  actions?: ReactNode
}

export function FriendRow({ user, subtitle, showPresence = false, actions }: Props) {
  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <ChatAvatar name={user.displayName} src={user.avatar} isOnline={showPresence ? user.isOnline : undefined} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{user.displayName}</p>
        {subtitle && <p className="truncate text-xs text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-1.5">{actions}</div>}
    </li>
  )
}
