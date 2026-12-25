"use client"

import type { ReactNode, Ref } from "react"
import { X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { NS } from "../greetings.constants"

interface PopupFrameProps {
  emoji: string
  title: string
  message: string
  onClose: () => void
  onHold: () => void
  onRelease: () => void
  /** Buttons under the text. */
  children?: ReactNode
  ref?: Ref<HTMLDivElement>
}

/** The box of every message at the top of the screen. */
export function PopupFrame({ emoji, title, message, onClose, onHold, onRelease, children, ref }: PopupFrameProps) {
  const { t } = useT(NS)

  return (
    <div
      ref={ref}
      onPointerEnter={onHold}
      onPointerLeave={onRelease}
      onFocus={onHold}
      onBlur={onRelease}
      className="pointer-events-auto relative w-full max-w-sm animate-in rounded-2xl border border-border bg-popover p-3 text-popover-foreground shadow-lg duration-300 fade-in slide-in-from-top-4 motion-reduce:animate-none"
    >
      <div className="flex items-center gap-3 pr-8">
        <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-xl">
          {emoji}
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold wrap-anywhere">{title}</p>
          <p className="mt-0.5 text-xs text-muted-foreground wrap-anywhere">{message}</p>
        </div>
      </div>
      {children}
      <Button
        variant="ghost"
        size="icon-sm"
        className="absolute top-2 right-2"
        onClick={onClose}
        aria-label={t("close")}
        title={t("close")}
      >
        <X className="size-4" />
      </Button>
    </div>
  )
}
