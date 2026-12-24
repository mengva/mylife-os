"use client"

import { useState, type RefObject } from "react"
import { Smile } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@workspace/ui/components/popover"
import { cn } from "@workspace/ui/lib/utils"
import { NS } from "../conversations.constants"
import { EMOJI_CATEGORIES, type EmojiCategoryId } from "../data/emoji-catalog"

interface Props {
  onSelect: (emoji: string) => void
  /** Focused when the picker closes, so the user can keep typing. */
  returnFocusRef: RefObject<HTMLElement | null>
}

/** Emoji button of the composer. The picker stays open, so several emoji can be added. */
export function EmojiPicker({ onSelect, returnFocusRef }: Props) {
  const { t } = useT(NS)
  const [categoryId, setCategoryId] = useState<EmojiCategoryId>("smileys")
  const category = EMOJI_CATEGORIES.find((c) => c.id === categoryId) ?? EMOJI_CATEGORIES[0]

  return (
    <Popover>
      <PopoverTrigger render={<Button type="button" size="icon" variant="ghost" title={t("emoji")} />}>
        <Smile className="size-4" />
        <span className="sr-only">{t("emoji")}</span>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="start"
        sideOffset={8}
        finalFocus={returnFocusRef}
        className="w-80 max-w-[calc(100vw-1.5rem)] gap-2"
      >
        <div className="flex justify-between gap-0.5 border-b border-border pb-2">
          {EMOJI_CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategoryId(c.id)}
              aria-pressed={c.id === category.id}
              aria-label={t(c.labelKey)}
              title={t(c.labelKey)}
              className={cn(
                "grid size-9 place-items-center rounded-lg text-lg transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                c.id === category.id ? "bg-tint ring-1 ring-border" : "hover:bg-muted"
              )}
            >
              {c.emojis[0]}
            </button>
          ))}
        </div>
        <PopoverTitle className="px-1 text-xs text-muted-foreground">{t(category.labelKey)}</PopoverTitle>
        {/* The key resets the scroll position when the category changes. */}
        <div key={category.id} className="grid max-h-52 grid-cols-8 gap-0.5 overflow-y-auto p-0.5">
          {category.emojis.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => onSelect(emoji)}
              className="grid aspect-square place-items-center rounded-lg text-xl transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              {emoji}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}
