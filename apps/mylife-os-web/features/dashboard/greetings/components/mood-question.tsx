"use client"

import { useRef } from "react"
import { useT } from "next-i18next/client"
import { MOOD_OPTIONS, NS } from "../greetings.constants"
import type { MoodOption } from "../greetings.types"
import { dayOf, moodQuestionId } from "../greetings.utils"
import { useSaveMood } from "../hooks/use-save-mood"
import { useQuestion } from "../hooks/use-question"
import { AnswerButtons } from "./answer-buttons"
import { EmojiEffect } from "./emoji-effect"
import { PopupFrame } from "./popup-frame"

interface MoodQuestionProps {
  now: string
  scope: string
  name: string
  onAnswering: (answering: boolean) => void
}

/**
 * Asks a signed-in user once a day how they feel, unless the day already has a mood (from the
 * journal or another device). Answers with a message and an effect, and saves the mood of the day;
 * when saving fails the question comes back after the reply.
 */
export function MoodQuestion({ now, scope, name, onAnswering }: MoodQuestionProps) {
  const { t } = useT(NS)
  const frame = useRef<HTMLDivElement>(null)
  const question = useQuestion<MoodOption>({ scope, id: moodQuestionId(now), onAnswering, closeLater: true })
  const { asking, answer } = question
  const dayMood = useSaveMood(dayOf(now), asking)
  if (!answer && !(asking && dayMood.canAsk)) return null

  const choose = (option: MoodOption) => {
    question.choose(option)
    void dayMood.save(option.mood).then((saved) => {
      if (saved) question.settle()
    })
    if (option.key === "angry" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      frame.current?.animate(
        { transform: ["translateX(0)", "translateX(-8px)", "translateX(8px)", "translateX(0)"] },
        { duration: 160, iterations: 4 },
      )
    }
  }

  return (
    <>
      <PopupFrame
        ref={frame}
        emoji={answer?.emoji ?? "💬"}
        title={answer ? t(`mood.options.${answer.key}.replyTitle`) : t(name ? "mood.title" : "mood.titleNoName", { name })}
        message={answer ? t(`mood.options.${answer.key}.reply`) : t("mood.message")}
        onClose={question.dismiss}
        onHold={question.hold}
        onRelease={question.release}
      >
        {!answer && (
          <AnswerButtons options={MOOD_OPTIONS} label={({ key }) => t(`mood.options.${key}.label`)} onChoose={choose} />
        )}
      </PopupFrame>
      {answer && <EmojiEffect effect={answer.effect} particles={answer.particles} />}
    </>
  )
}
