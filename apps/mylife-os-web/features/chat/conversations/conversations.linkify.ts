export interface TextPart {
  text: string
  /** Set when this part is a link. Always http(s). */
  href?: string
}

/**
 * http(s):// and www. addresses. Only ASCII characters belong to the address: Lao is written
 * without spaces, so "https://example.com/aເບິ່ງແດ່" must stop before the Lao text.
 */
const LINK_REGEX = /(?:https?:\/\/|www\.)[!#-;=?-~]+/gi

/** Punctuation that ends the sentence, not the address. */
const TRAILING_REGEX = /[.,!?;:'*_~|]$/

const CLOSERS: Record<string, string> = { ")": "(", "]": "[", "}": "{" }

const countOf = (text: string, char: string) => text.split(char).length - 1

/** Drops the end of a match that belongs to the sentence: "(see https://a.com/b)." → "https://a.com/b" */
const trimEnd = (match: string): string => {
  let link = match
  while (link) {
    const last = link.slice(-1)
    const opener = CLOSERS[last]
    // A closing bracket is part of the address only when it was opened there.
    const isUnopened = opener !== undefined && countOf(link, last) > countOf(link, opener)
    if (!TRAILING_REGEX.test(last) && !isUnopened) break
    link = link.slice(0, -1)
  }
  return link
}

const toHref = (link: string): string | null => {
  try {
    const url = new URL(/^www\./i.test(link) ? `https://${link}` : link)
    const isWeb = url.protocol === "https:" || url.protocol === "http:"
    return isWeb && url.hostname.replace(/^www\./, "").includes(".") ? url.href : null
  } catch {
    return null
  }
}

/** Splits a message into plain text and links. Joining the parts gives the message back unchanged. */
export function splitLinks(content: string): TextPart[] {
  const parts: TextPart[] = []
  let end = 0
  for (const match of content.matchAll(LINK_REGEX)) {
    const start = match.index
    // "awww.nice" is a word, not an address.
    if (/^www/i.test(match[0]) && /[a-z0-9@._-]/i.test(content.charAt(start - 1))) continue
    const text = trimEnd(match[0])
    const href = toHref(text)
    if (!href) continue
    if (start > end) parts.push({ text: content.slice(end, start) })
    parts.push({ text, href })
    end = start + text.length
  }
  if (end < content.length) parts.push({ text: content.slice(end) })
  return parts
}
