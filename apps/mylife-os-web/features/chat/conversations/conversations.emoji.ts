/** Messages with at most this many emoji, and nothing else, are shown large. */
export const LARGE_EMOJI_MAX_COUNT = 3

// One visible emoji: a flag, a keycap, or an emoji with its skin tone / joined parts (family, ❤️‍🔥).
const FLAG = String.raw`\p{Regional_Indicator}{2}`
const KEYCAP = String.raw`[0-9#*]\uFE0F?\u20E3`
const PICTURE = String.raw`(?!\p{Regional_Indicator})(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}(?=\uFE0F|\p{Emoji_Modifier}))`
const SUFFIX = String.raw`\p{Emoji_Modifier}?\uFE0F?[\u{E0020}-\u{E007F}]*`
const JOINED = String.raw`(?:\u200D\p{Extended_Pictographic}${SUFFIX})*`
const LARGE_EMOJI_REGEX = new RegExp(
  `^\\s*(?:(?:${FLAG}|${KEYCAP}|${PICTURE}${SUFFIX}${JOINED})\\s*){1,${LARGE_EMOJI_MAX_COUNT}}$`,
  "u"
)

export function isLargeEmojiMessage(content: string): boolean {
  return LARGE_EMOJI_REGEX.test(content)
}

/**
 * Puts `emoji` at the caret (replacing the selected text) and returns the new caret.
 * Returns null when the result would be longer than `maxLength`.
 */
export function insertEmoji(
  value: string,
  emoji: string,
  selection: { start: number; end: number },
  maxLength: number
): { value: string; caret: number } | null {
  const next = value.slice(0, selection.start) + emoji + value.slice(selection.end)
  if (next.length > maxLength) return null
  return { value: next, caret: selection.start + emoji.length }
}
