"use client"

import { useEffect, useRef } from "react"

const COLORS = ["var(--p-brand)", "var(--p-sun)", "var(--p-expense)", "var(--p-needs)", "var(--p-income)"]
const BURSTS = [
  { left: "22%", top: "45%", delay: 0 },
  { left: "78%", top: "40%", delay: 350 },
  { left: "50%", top: "50%", delay: 700 },
]
const SPARKS_PER_BURST = 14
const SPARK_MS = 1_400

const SPARKS = BURSTS.flatMap((burst, b) =>
  Array.from({ length: SPARKS_PER_BURST }, (_, i) => {
    const angle = (i / SPARKS_PER_BURST) * 2 * Math.PI
    const distance = i % 2 === 0 ? 90 : 55
    return {
      id: `${b}-${i}`,
      ...burst,
      x: Math.round(Math.cos(angle) * distance),
      y: Math.round(Math.sin(angle) * distance),
      color: COLORS[(b + i) % COLORS.length],
    }
  }),
)

/** Greetings that already had their fireworks since the page was loaded. */
const played = new Set<string>()

/** A short burst of sparks behind the greeting, once. Not shown to users who prefer reduced motion. */
export function GreetingFireworks({ greetingId }: { greetingId: string }) {
  const container = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (played.has(greetingId) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    played.add(greetingId)
    Array.from(container.current?.children ?? []).forEach((element, index) => {
      const spark = SPARKS[index]
      if (!spark) return
      element.animate(
        [
          { opacity: 1, transform: "translate(0, 0) scale(1)" },
          { opacity: 1, transform: `translate(${spark.x * 0.8}px, ${spark.y * 0.8}px) scale(1)`, offset: 0.6 },
          { opacity: 0, transform: `translate(${spark.x}px, ${spark.y + 16}px) scale(0.4)` },
        ],
        { duration: SPARK_MS, delay: spark.delay, easing: "ease-out" },
      )
    })
  }, [greetingId])

  return (
    <div ref={container} aria-hidden="true" className="pointer-events-none absolute inset-0">
      {SPARKS.map((spark) => (
        <span
          key={spark.id}
          className="absolute size-1.5 rounded-full opacity-0"
          style={{ left: spark.left, top: spark.top, background: spark.color }}
        />
      ))}
    </div>
  )
}
