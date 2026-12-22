"use client"

import { Check, Circle } from "lucide-react"
import { useT } from "next-i18next/client"
import { RESET_PASSWORD_NS } from "../reset-password.constants"
import { getPasswordChecks, getPasswordStrength, type PasswordChecks } from "../reset-password.utils"

// Palette tokens per strength level (1-4).
const LEVEL_BAR_CLASS = ["bg-destructive", "bg-health", "bg-income", "bg-brand"] as const
const LEVEL_KEYS = ["weak", "fair", "good", "strong"] as const
const CHECK_KEYS: ReadonlyArray<keyof PasswordChecks> = ["length", "mixedCase", "number", "special"]

/** Strength bar + checklist under the new-password field. Hints only, not validation. */
export function PasswordStrength({ value }: { value: string }) {
  const { t } = useT(RESET_PASSWORD_NS)
  const level = getPasswordStrength(value)
  const checks = getPasswordChecks(value)
  const barClass = level > 0 ? LEVEL_BAR_CLASS[level - 1] : ""

  return (
    <div className="mt-2 space-y-2" aria-live="polite">
      <div className="grid grid-cols-4 gap-1" aria-hidden="true">
        {[1, 2, 3, 4].map((step) => (
          <span
            key={step}
            className={`h-1.5 rounded-full ${step <= level ? barClass : "bg-border"}`}
          />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        {CHECK_KEYS.map((key) => (
          <span
            key={key}
            className={`inline-flex items-center gap-1 ${checks[key] ? "text-brand font-semibold" : ""}`}
          >
            {checks[key] ? (
              <Check className="size-3" aria-hidden="true" />
            ) : (
              <Circle className="size-3" aria-hidden="true" />
            )}
            {t(`strength.rules.${key}`)}
          </span>
        ))}
        {level > 0 && (
          <span className="text-foreground ml-auto font-semibold">
            {t(`strength.${LEVEL_KEYS[level - 1]}`)}
          </span>
        )}
      </div>
    </div>
  )
}
