"use client"

import { useEffect, useRef } from "react"
import type { EffectKind } from "../greetings.types"

const COUNT = 24
const RAINBOW = "🌈"

/** Same "random" number (0-1) for an index every time, so rendering stays pure. */
const spread = (index: number, seed: number) => {
  const value = Math.sin((index + 1) * 12.9898 + seed * 78.233) * 43758.5453
  return value - Math.floor(value)
}

/** Start position and movement of one emoji; everything ends within about 3 seconds. */
function motionOf(effect: EffectKind, i: number) {
  const x = spread(i, 1)
  const delay = spread(i, 2) * 900
  const turn = Math.round(spread(i, 3) * 60 - 30)
  switch (effect) {
    case "burst": {
      const angle = (i / COUNT) * 2 * Math.PI
      const distance = 18 + spread(i, 4) * 24
      const move = `${Math.cos(angle) * distance}vmax, ${Math.sin(angle) * distance}vmax`
      return {
        left: "50%",
        top: "45%",
        frames: [
          { opacity: 0, transform: "translate(0, 0) scale(0.3)" },
          { opacity: 1, transform: `translate(${move}) scale(1.4) rotate(${turn}deg)`, offset: 0.5 },
          { opacity: 0, transform: `translate(${move}) translateY(22vh) scale(1) rotate(${turn * 4}deg)` },
        ],
        timing: { duration: 2_200, delay: (i % 3) * 250, easing: "ease-out" },
      }
    }
    case "rise":
      return {
        left: `${x * 95}%`,
        top: "100%",
        frames: [
          { opacity: 0, transform: "translateY(0) scale(0.7)" },
          { opacity: 1, transform: `translate(${turn}px, -45vh) scale(1.1)`, offset: 0.5 },
          { opacity: 0, transform: `translate(${-turn}px, -95vh) scale(1.3)` },
        ],
        timing: { duration: 2_100, delay, easing: "ease-in-out" },
      }
    case "drift":
      return {
        left: "-5%",
        top: `${x * 85}%`,
        frames: [
          { opacity: 0, transform: "translate(0, 0) rotate(0deg)" },
          { opacity: 1, transform: `translate(50vw, ${turn}px) rotate(180deg)`, offset: 0.5 },
          { opacity: 0, transform: `translate(105vw, ${turn * 3}px) rotate(360deg)` },
        ],
        timing: { duration: 2_300, delay: delay * 0.8, easing: "linear" },
      }
    case "rain":
    case "fall":
      return {
        left: `${x * 97}%`,
        top: "-6%",
        frames: [
          { opacity: 1, transform: "translateY(0)" },
          { opacity: 1, transform: `translateY(85vh) rotate(${effect === "fall" ? turn * 4 : 0}deg)`, offset: 0.85 },
          { opacity: 0, transform: `translateY(105vh) rotate(${effect === "fall" ? turn * 5 : 0}deg)` },
        ],
        timing: { duration: effect === "rain" ? 900 : 2_000, delay, easing: "ease-in" },
      }
  }
}

/**
 * Emojis moving over the whole screen, once, without getting in the way of clicks. Not shown to
 * users who prefer reduced motion.
 */
export function EmojiEffect({ effect, particles }: { effect: EffectKind; particles: readonly string[] }) {
  const container = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const elements = Array.from(container.current?.children ?? [])
    const animations = elements.map((element, i) => {
      if (i < COUNT) {
        const { frames, timing } = motionOf(effect, i)
        return element.animate(frames, timing)
      }
      // The rainbow after the rain.
      return element.animate(
        [
          { opacity: 0, transform: "translate(-50%, -30%) scale(0.5)" },
          { opacity: 1, transform: "translate(-50%, -50%) scale(1)", offset: 0.4 },
          { opacity: 1, transform: "translate(-50%, -50%) scale(1)", offset: 0.75 },
          { opacity: 0, transform: "translate(-50%, -50%) scale(1.1)" },
        ],
        { duration: 1_900, delay: 1_300, easing: "ease-out" },
      )
    })
    return () => animations.forEach((animation) => animation.cancel())
  }, [effect])

  return (
    <div ref={container} aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 overflow-hidden print:hidden">
      {Array.from({ length: COUNT }, (_, i) => {
        const { left, top } = motionOf(effect, i)
        return (
          <span key={i} className="absolute text-3xl opacity-0" style={{ left, top }}>
            {particles[i % particles.length]}
          </span>
        )
      })}
      {effect === "rain" && <span className="absolute top-1/2 left-1/2 text-9xl opacity-0">{RAINBOW}</span>}
    </div>
  )
}
