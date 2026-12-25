"use client"

import { useCallback, useState } from "react"
import { useAutoClose } from "./use-auto-close"
import { useClosedGreetings } from "./use-closed-greetings"

interface QuestionOptions {
  /** The question is not asked again in this scope once `id` was answered or closed. */
  scope: string
  id: string
  /** True from the answer until the reply is closed. */
  onAnswering: (answering: boolean) => void
}

/** A question in the popup: ask, then a reply to the answer that closes by itself (`keepReply`: not). */
export function useQuestion<Answer extends { key: string }>({ scope, id, onAnswering }: QuestionOptions, keepReply = false) {
  const { closedIds, close } = useClosedGreetings(scope)
  const [answer, setAnswer] = useState<Answer | null>(null)

  const finish = useCallback(() => {
    setAnswer(null)
    onAnswering(false)
  }, [onAnswering])
  const { hold, release } = useAutoClose(answer && !keepReply ? answer.key : undefined, finish)

  return {
    asking: !answer && !closedIds.includes(id),
    answer,
    choose: (chosen: Answer) => {
      // The chosen button disappears with the pointer and focus on it: no "leave" event follows.
      release()
      setAnswer(chosen)
      onAnswering(true)
      close(id)
    },
    dismiss: () => {
      close(id)
      finish()
    },
    hold,
    release,
  }
}
