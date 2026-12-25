"use client"

import { useEffect, useState } from "react"

const CHECK_MS = 30_000

/** `read()` (a text made from the current time), kept up to date while the page stays open. */
export function useClock(read: () => string): string {
  const [value, setValue] = useState(read)
  useEffect(() => {
    const id = setInterval(() => setValue(read()), CHECK_MS)
    return () => clearInterval(id)
  }, [read])
  return value
}
