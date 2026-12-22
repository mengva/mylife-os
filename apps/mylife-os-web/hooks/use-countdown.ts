"use client"

import { useEffect, useState } from "react"

/** A seconds countdown (e.g. "Resend in 42s"). `start(n)` restarts it from n. */
export function useCountdown(initialSeconds = 0) {
  const [seconds, setSeconds] = useState(initialSeconds)

  useEffect(() => {
    if (seconds <= 0) return
    const timer = window.setTimeout(
      () => setSeconds((remaining) => Math.max(remaining - 1, 0)),
      1000
    )
    return () => window.clearTimeout(timer)
  }, [seconds])

  return { seconds, start: setSeconds }
}
