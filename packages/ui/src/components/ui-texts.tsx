"use client"

import { createContext, useContext, type ReactNode } from "react"

/** Texts that the components of this package say themselves. */
export interface UiTexts {
  /** Name of the X button of a dialog. */
  close: string
}

const UiTextsContext = createContext<UiTexts>({ close: "Close" })

/** This package has no translations: the app gives the texts in the user's language, once, around everything. */
export function UiTextsProvider({ texts, children }: { texts: UiTexts; children: ReactNode }) {
  return <UiTextsContext.Provider value={texts}>{children}</UiTextsContext.Provider>
}

/** "Close" in the user's language. */
export function CloseText() {
  return useContext(UiTextsContext).close
}
