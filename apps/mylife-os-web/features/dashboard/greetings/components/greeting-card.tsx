"use client"

import { X } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { useMounted } from "@/hooks/use-mounted"
import { NS } from "../greetings.constants"
import { useGreeting } from "../hooks/use-greeting"
import { GreetingFireworks } from "./greeting-fireworks"

/** Wishes the user well on a holiday or birthday, and counts down the days before a holiday. */
export function GreetingCard() {
  const { t } = useT(NS)
  const mounted = useMounted()
  const { greeting, name, close } = useGreeting()
  // The date and the closed greetings are only known in the browser.
  if (!mounted || !greeting) return null

  const { id, key, phase, year, daysLeft, emoji } = greeting
  const isDay = phase === "day"
  const title = isDay
    ? t(key === "birthday" && !name ? "occasions.birthday.titleNoName" : `occasions.${key}.title`, { name, year })
    : t("countdown.title", { count: daysLeft, occasion: t(`occasions.${key}.name`, { year }) })
  const message = isDay
    ? t(`occasions.${key}.message`)
    : t(name ? "countdown.message" : "countdown.messageNoName", { name })

  return (
    <section
      aria-labelledby="greeting-title"
      className="relative mb-4 flex items-center gap-4 overflow-hidden rounded-[18px] border border-border bg-secondary p-4 pr-12 text-secondary-foreground"
    >
      {isDay && <GreetingFireworks key={id} greetingId={id} />}
      <span aria-hidden="true" className="relative grid size-12 shrink-0 place-items-center rounded-2xl bg-card text-2xl">
        {emoji}
      </span>
      <div className="relative min-w-0">
        <h2 id="greeting-title" className="text-base font-semibold wrap-anywhere md:text-lg">
          {title}
        </h2>
        <p className="mt-0.5 text-sm wrap-anywhere">{message}</p>
      </div>
      <Button
        variant="ghost"
        size="icon-sm"
        className="absolute top-2 right-2"
        onClick={() => close(id)}
        aria-label={t("close")}
        title={t("close")}
      >
        <X className="size-4" />
      </Button>
    </section>
  )
}
