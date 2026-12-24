"use client"

import { useState } from "react"
import { SmilePlus } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Popover, PopoverContent, PopoverTrigger } from "@workspace/ui/components/popover"
import { cn } from "@workspace/ui/lib/utils"
import { MESSAGE_REACTIONS, type MessageReactionEmoji } from "@workspace/shared/schema/chat"
import { NS } from "../conversations.constants"
import type { MessageReaction } from "../conversations.types"

interface Props {
  reactions: MessageReaction[]
  /** Called with null to remove my reaction. */
  onReact: (emoji: MessageReactionEmoji | null) => void
}

/** Button that opens the row of emoji to react with. */
export function ReactionPicker({ reactions, onReact }: Props) {
  const { t } = useT(NS)
  const [open, setOpen] = useState(false)
  const mine = reactions.find((reaction) => reaction.isMine)?.emoji

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={<Button size="icon-sm" variant="ghost" title={t("react")} />}>
        <SmilePlus className="size-3.5" />
        <span className="sr-only">{t("react")}</span>
      </PopoverTrigger>
      <PopoverContent side="top" className="w-auto flex-row gap-0.5 rounded-full p-1">
        {MESSAGE_REACTIONS.map((emoji) => (
          <button
            key={emoji}
            type="button"
            aria-pressed={emoji === mine}
            onClick={() => {
              onReact(emoji === mine ? null : emoji)
              setOpen(false)
            }}
            className={cn(
              "grid size-9 place-items-center rounded-full text-xl transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              emoji === mine ? "bg-tint ring-1 ring-primary" : "hover:bg-muted"
            )}
          >
            {emoji}
          </button>
        ))}
      </PopoverContent>
    </Popover>
  )
}

/** The reactions under a message. Clicking one adds the same reaction, or removes mine. */
export function MessageReactions({ reactions, disabled, onReact }: Props & { disabled: boolean }) {
  if (reactions.length === 0) return null

  return (
    <div className="flex flex-wrap gap-1 px-1">
      {reactions.map(({ emoji, count, isMine }) => {
        const offered = MESSAGE_REACTIONS.find((value) => value === emoji)
        return (
          <button
            key={emoji}
            type="button"
            aria-pressed={isMine}
            disabled={disabled || !offered}
            onClick={() => offered && onReact(isMine ? null : offered)}
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs tabular-nums transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
              isMine
                ? "border-primary bg-tint font-semibold text-foreground"
                : "border-border bg-card text-muted-foreground enabled:hover:bg-muted"
            )}
          >
            <span className="text-sm">{emoji}</span>
            {count}
          </button>
        )
      })}
    </div>
  )
}
