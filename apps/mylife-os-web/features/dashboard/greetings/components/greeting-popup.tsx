"use client"

import { useContext, useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { useT } from "next-i18next/client"
import { useMounted } from "@/hooks/use-mounted"
import { UserAuthContext } from "@/lib/auth/user-auth-context"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { MOOD_QUESTION_PATH, NS, VISITOR_QUESTION_ID, VISITOR_SCOPE } from "../greetings.constants"
import { nowMinute } from "../greetings.utils"
import { useClock } from "../hooks/use-clock"
import { useClosedGreetings } from "../hooks/use-closed-greetings"
import { usePopup } from "../hooks/use-popup"
import { MoodQuestion } from "./mood-question"
import { PopupFrame } from "./popup-frame"
import { VisitorQuestion } from "./visitor-question"

/**
 * Small messages at the top of the screen, one at a time: "good morning" (afternoon, evening,
 * night) once per part of the day, a reminder shortly before each meal, then a question: how a
 * signed-in user feels today (on the dashboard), or what a new visitor thinks. Guests are greeted without a name.
 */
export function GreetingPopup() {
  const { t } = useT(NS)
  const locale = useAppLocale()
  const pathname = usePathname()
  const mounted = useMounted()
  const now = useClock(nowMinute)
  const auth = useContext(UserAuthContext)
  const userId = auth?.userId
  const [answering, setAnswering] = useState(false)
  const scope = `popup:${userId || "guest"}`
  const { popup, hold, release, close } = usePopup(now, scope, answering)

  // Someone who signed in on this browser is not a new visitor after signing out.
  const { close: closeForVisitors } = useClosedGreetings(VISITOR_SCOPE)
  useEffect(() => {
    if (userId) closeForVisitors(VISITOR_QUESTION_ID)
  }, [userId, closeForVisitors])

  const user = auth && "firstName" in auth.userData ? auth.userData : null
  const name = (locale === "en" && user?.englishFirstName) || user?.firstName || ""

  let content = null
  // The local time and what was closed are only known in the browser.
  if (mounted && popup) {
    const isMeal = popup.kind === "meal"
    content = (
      <PopupFrame
        key={popup.id}
        emoji={popup.emoji}
        title={
          isMeal ? t(`meals.${popup.key}.title`) : t(`dayParts.${popup.key}.${name ? "title" : "titleNoName"}`, { name })
        }
        message={isMeal ? t(`meals.${popup.key}.message`, { time: popup.time }) : t(`dayParts.${popup.key}.message`)}
        onClose={close}
        onHold={hold}
        onRelease={release}
      />
    )
  } else if (mounted && !userId) {
    content = <VisitorQuestion onAnswering={setAnswering} />
  } else if (mounted && pathname === MOOD_QUESTION_PATH) {
    content = <MoodQuestion now={now} scope={scope} name={name} onAnswering={setAnswering} />
  }

  return (
    // Always in the page, so screen readers announce what appears in it.
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 top-18 z-50 flex justify-center px-4 sm:justify-end print:hidden"
    >
      {content}
    </div>
  )
}
