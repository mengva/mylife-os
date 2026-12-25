"use client"

import { X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { useMounted } from "@/hooks/use-mounted"
import { NS } from "../greetings.constants"
import { usePopup } from "../hooks/use-popup"

/**
 * Small message at the top of the screen: "good morning" (afternoon, evening, night) once per part
 * of the day, and a reminder shortly before each meal. Works for guests too, without a name.
 */
export function GreetingPopup() {
  const { t } = useT(NS)
  const mounted = useMounted()
  const { popup, name, hold, release, close } = usePopup()
  // The local time and the closed popups are only known in the browser.
  const shown = mounted ? popup : null

  return (
    // Always in the page, so screen readers announce what appears in it.
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 top-18 z-50 flex justify-center px-4 sm:justify-end print:hidden"
    >
      {shown && (
        <div
          key={shown.id}
          onPointerEnter={hold}
          onPointerLeave={release}
          onFocus={hold}
          onBlur={release}
          className="pointer-events-auto relative flex w-full max-w-sm animate-in items-center gap-3 rounded-2xl border border-border bg-popover p-3 pr-11 text-popover-foreground shadow-lg duration-300 fade-in slide-in-from-top-4 motion-reduce:animate-none"
        >
          <span
            aria-hidden="true"
            className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-xl"
          >
            {shown.emoji}
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold wrap-anywhere">
              {shown.kind === "meal"
                ? t(`meals.${shown.key}.title`)
                : t(`dayParts.${shown.key}.${name ? "title" : "titleNoName"}`, { name })}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground wrap-anywhere">
              {shown.kind === "meal"
                ? t(`meals.${shown.key}.message`, { time: shown.time })
                : t(`dayParts.${shown.key}.message`)}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            className="absolute top-2 right-2"
            onClick={close}
            aria-label={t("close")}
            title={t("close")}
          >
            <X className="size-4" />
          </Button>
        </div>
      )}
    </div>
  )
}
