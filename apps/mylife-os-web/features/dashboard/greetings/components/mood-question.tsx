"use client"

import { useRef } from "react"
import { useT } from "next-i18next/client"
import { MOOD_OPTIONS, NS } from "../greetings.constants"
import type { MoodOption } from "../greetings.types"
import { moodQuestionId } from "../greetings.utils"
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
 * Asks a signed-in user once a day how they feel, and answers with a message and an effect. Only
 * for fun: the mood is not sent to the server (the journal keeps the user's moods).
 */
export function MoodQuestion({ now, scope, name, onAnswering }: MoodQuestionProps) {
  const { t } = useT(NS)
  const frame = useRef<HTMLDivElement>(null)
  const question = useQuestion<MoodOption>({ scope, id: moodQuestionId(now), onAnswering })
  const { asking, answer } = question
  if (!asking && !answer) return null

  const choose = (option: MoodOption) => {
    question.choose(option)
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
