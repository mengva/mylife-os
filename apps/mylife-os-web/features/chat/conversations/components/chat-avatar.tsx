import { Avatar, AvatarFallback, AvatarImage } from "@workspace/ui/components/avatar"
import { cn } from "@workspace/ui/lib/utils"
import { getInitials } from "../conversations.utils"

interface Props {
  name: string
  src?: string | null
  /** Shows a presence dot when set. */
  isOnline?: boolean
  size?: "sm" | "default" | "lg"
  className?: string
}

export function ChatAvatar({ name, src, isOnline, size = "default", className }: Props) {
  return (
    <span className={cn("relative inline-flex shrink-0", className)}>
      <Avatar size={size}>
        {src && <AvatarImage src={src} alt="" />}
        <AvatarFallback className="bg-tint text-xs font-semibold text-foreground">{getInitials(name)}</AvatarFallback>
      </Avatar>
      {isOnline !== undefined && (
        <span
          aria-hidden
          className={cn(
            "absolute -right-0.5 -bottom-0.5 size-3 rounded-full border-2 border-card",
            isOnline ? "bg-income" : "bg-muted-foreground/40"
          )}
        />
      )}
    </span>
  )
}
