"use client"

import Link from "next/link"
import { useT } from "next-i18next/client"
import { Button, buttonVariants } from "@workspace/ui/components/button"
import trpc from "@/lib/trpc/client"
import { NS, REGISTER_PATH, VISITOR_OPTIONS, VISITOR_QUESTION_ID, VISITOR_SCOPE } from "../greetings.constants"
import type { VisitorOption } from "../greetings.types"
import { useClosedGreetings } from "../hooks/use-closed-greetings"
import { useQuestion } from "../hooks/use-question"
import { AnswerButtons } from "./answer-buttons"
import { EmojiEffect } from "./emoji-effect"
import { PopupFrame } from "./popup-frame"

/** Asks someone who never signed in on this browser what they think, then offers to sign up. */
export function VisitorQuestion({ onAnswering }: { onAnswering: (answering: boolean) => void }) {
  const { t } = useT(NS)
  const { closedIds } = useClosedGreetings(VISITOR_SCOPE)
  // Self-registration can be turned off (PUBLIC_REGISTRATION); do not offer it then.
  const registration = trpc.app.auth.registrationStatus.useQuery(undefined, {
    enabled: !closedIds.includes(VISITOR_QUESTION_ID),
    retry: false,
    staleTime: 60_000,
  })
  const canSignUp = Boolean(registration.data?.open)
  const question = useQuestion<VisitorOption>({ scope: VISITOR_SCOPE, id: VISITOR_QUESTION_ID, onAnswering }, canSignUp)
  const { asking, answer } = question
  if (!asking && !answer) return null

  const title = answer ? t(canSignUp ? "visitor.signUp" : "visitor.thanks") : t("visitor.title")

  return (
    <>
      <PopupFrame
        emoji={answer?.emoji ?? "👋"}
        title={title}
        message={answer ? t(`visitor.options.${answer.key}.reply`) : t("visitor.message")}
        onClose={question.dismiss}
        onHold={question.hold}
        onRelease={question.release}
      >
        {!answer && (
          <AnswerButtons
            options={VISITOR_OPTIONS}
            label={({ key }) => t(`visitor.options.${key}.label`)}
            onChoose={question.choose}
          />
        )}
        {answer && canSignUp && (
          <div className="mt-3 flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={question.dismiss}>
              {t("visitor.later")}
            </Button>
            <Link href={REGISTER_PATH} className={buttonVariants({ size: "sm" })}>
              {t("visitor.yes")}
            </Link>
          </div>
        )}
      </PopupFrame>
      {answer && <EmojiEffect effect={answer.effect} particles={answer.particles} />}
    </>
  )
}
