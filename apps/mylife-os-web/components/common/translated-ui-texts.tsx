"use client"

import { useMemo, type ReactNode } from "react"
import { useT } from "next-i18next/client"
import { UiTextsProvider } from "@workspace/ui/components/ui-texts"

/** Gives the components of `packages/ui` their own few texts in the user's language. */
export function TranslatedUiTexts({ children }: { children: ReactNode }) {
  const { t } = useT("translation")
  const texts = useMemo(() => ({ close: t("close") }), [t])
  return <UiTextsProvider texts={texts}>{children}</UiTextsProvider>
}
