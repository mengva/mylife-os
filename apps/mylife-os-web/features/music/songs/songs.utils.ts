import { DOCUMENT_LABELS, SHEET_HEADER_SEARCH_ROWS, SHEET_HEADERS } from "./songs.constants"
import type { SongFormValues } from "./songs.types"

// Pure helpers of the songwriting feature: reading songs out of Word and Excel content.

type FileKind = "docx" | "xlsx" | "legacyWord" | "legacyExcel" | "unsupported"

/** What a file is, by its extension. Old .doc / .xls files cannot be read in the browser. */
export function fileKind(fileName: string): FileKind {
  const ext = fileName.toLowerCase().split(".").pop() ?? ""
  if (ext === "docx") return "docx"
  if (ext === "xlsx") return "xlsx"
  if (ext === "doc") return "legacyWord"
  if (ext === "xls") return "legacyExcel"
  return "unsupported"
}

/** "\r\n" and "\r" become "\n"; more than one empty line in a row becomes one; ends trimmed. */
export function normalizeLyrics(text: string): string {
  return text
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[ \t\u00a0]+$/g, ""))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " }

const decodeEntities = (text: string) =>
  text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] === "#") {
      const n = code[1]?.toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10)
      return Number.isFinite(n) ? String.fromCodePoint(n) : match
    }
    return ENTITIES[code.toLowerCase()] ?? match
  })

/**
 * Lines of the HTML mammoth makes from a Word file: every paragraph, heading, list
 * item or table cell is a line, a soft line break (Shift+Enter) too, and an empty
 * paragraph is an empty line (a break between verses).
 */
export function htmlToLines(html: string): { text: string; heading: boolean }[] {
  const lines: { text: string; heading: boolean }[] = []
  const blocks = html.match(/<(p|h[1-6]|li|td|th)\b[^>]*>[\s\S]*?<\/\1>/gi) ?? []
  for (const block of blocks) {
    const heading = /^<h[1-6]\b/i.test(block)
    const inner = block.replace(/^<[^>]+>|<\/[^>]+>$/g, "")
    for (const part of inner.split(/<br\s*\/?>/i)) {
      lines.push({ text: decodeEntities(part.replace(/<[^>]*>/g, "")).replace(/\u00a0/g, " ").trim(), heading })
    }
  }
  return lines
}

const simplify = (value: string) => value.trim().toLowerCase().replace(/[:：*]+$/g, "").trim()

/** A header without its number: "Style 2" / "ສະໄຕລ໌ #3" → "style" / "ສະໄຕລ໌". */
const withoutNumber = (value: string) => value.replace(/\s*#?\s*\d+$/, "").trim()

/** One style per line of a cell or a "Style:" value. */
const splitStyles = (text: string): string[] =>
  text
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((style) => style.replace(/\s+/g, " ").trim())
    .filter(Boolean)

/** "Style: Slow pop" → ["style", "Slow pop"] when the label is one of `labels`. */
const labelled = (line: string, labels: readonly string[]): string | null => {
  const match = /^([^:：]{1,30})[:：]\s*(.*)$/.exec(line)
  if (!match || !labels.includes(simplify(match[1] ?? ""))) return null
  return (match[2] ?? "").trim()
}

const fileTitle = (fileName: string) => fileName.replace(/\.[^.]+$/, "").replace(/[_]+/g, " ").trim()

/**
 * One song from a Word file. The name is a "Song name: …" line or a heading at the
 * top, otherwise the file name; every "Style: …" line at the top adds a style;
 * everything after that is the lyrics.
 */
export function songFromDocument(html: string, fileName: string): SongFormValues {
  const lines = htmlToLines(html)
  let title = ""
  const styles: string[] = []
  let start = 0

  // Read the header lines at the top: labels, or a heading used as the name.
  while (start < lines.length) {
    const line = lines[start]!
    if (!line.text) {
      start++
      continue
    }
    const labelTitle = labelled(line.text, DOCUMENT_LABELS.title)
    const labelStyle = labelled(line.text, DOCUMENT_LABELS.style)
    const labelLyrics = labelled(line.text, DOCUMENT_LABELS.lyrics)
    if (labelTitle !== null && !title) title = labelTitle
    else if (labelStyle !== null) styles.push(...splitStyles(labelStyle))
    else if (labelLyrics !== null) {
      // "Lyrics:" ends the header; text after the colon is the first lyrics line.
      if (labelLyrics) lines[start] = { text: labelLyrics, heading: false }
      else start++
      break
    } else if (line.heading && !title) title = line.text
    else break
    start++
  }

  return {
    title: title || fileTitle(fileName),
    styles,
    lyrics: normalizeLyrics(lines.slice(start).map((l) => l.text).join("\n")),
  }
}

/** A spreadsheet cell as text (numbers, dates and booleans included). */
const cellText = (cell: unknown): string => {
  if (cell == null) return ""
  if (cell instanceof Date) return Number.isNaN(cell.getTime()) ? "" : cell.toISOString().slice(0, 10)
  return String(cell)
}

type Columns = { title: number; styles: number[]; lyrics: number }

/** The header row and its columns, if one of the first rows names at least the name and lyrics columns. */
function findHeader(rows: unknown[][]): { row: number; columns: Columns } | null {
  for (let r = 0; r < Math.min(rows.length, SHEET_HEADER_SEARCH_ROWS); r++) {
    const cells = (rows[r] ?? []).map((c) => simplify(cellText(c)))
    const find = (names: readonly string[]) => cells.findIndex((c) => names.includes(c))
    const styleNames: readonly string[] = SHEET_HEADERS.style
    const columns = {
      title: find(SHEET_HEADERS.title),
      // Every style column: "Style", "Style 2", "ສະໄຕລ໌ 3", ...
      styles: cells.flatMap((c, i) => (styleNames.includes(withoutNumber(c)) ? [i] : [])),
      lyrics: find(SHEET_HEADERS.lyrics),
    }
    if (columns.title >= 0 && columns.lyrics >= 0) return { row: r, columns }
  }
  return null
}

/** Songs of one sheet: one row per song; each line of a style cell is a style. Empty rows are skipped. */
export function songsFromSheet(rows: unknown[][]): SongFormValues[] {
  const header = findHeader(rows)
  const columns = header?.columns ?? { title: 0, styles: [1], lyrics: 2 }
  const at = (row: unknown[], index: number) => (index >= 0 ? cellText(row[index]) : "")

  return rows.slice(header ? header.row + 1 : 0).flatMap((row) => {
    const song = {
      title: at(row, columns.title).replace(/\s+/g, " ").trim(),
      styles: columns.styles.flatMap((index) => splitStyles(at(row, index))),
      lyrics: normalizeLyrics(at(row, columns.lyrics)),
    }
    return song.title || song.lyrics ? [song] : []
  })
}

/**
 * Splits songs into import requests: at most `maxSongs` each, and small enough that
 * the JSON body stays under `maxBytes` (the server refuses bodies over 1 MB).
 */
export function chunkForImport<T>(songs: T[], maxSongs: number, maxBytes: number): T[][] {
  const encoder = new TextEncoder()
  const chunks: T[][] = []
  let current: T[] = []
  let bytes = 0
  for (const song of songs) {
    const size = encoder.encode(JSON.stringify(song)).length + 1
    if (current.length > 0 && (current.length >= maxSongs || bytes + size > maxBytes)) {
      chunks.push(current)
      current = []
      bytes = 0
    }
    current.push(song)
    bytes += size
  }
  if (current.length > 0) chunks.push(current)
  return chunks
}
