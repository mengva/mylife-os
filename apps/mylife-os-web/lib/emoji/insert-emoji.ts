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
