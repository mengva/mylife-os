import { describe, expect, it } from "bun:test"
import { chunkForImport, fileKind, htmlToLines, normalizeLyrics, songFromDocument, songsFromSheet } from "./songs.utils"

describe("fileKind", () => {
  it("accepts .docx and .xlsx and names the old formats", () => {
    expect(fileKind("My Song.DOCX")).toBe("docx")
    expect(fileKind("songs.xlsx")).toBe("xlsx")
    expect(fileKind("old.doc")).toBe("legacyWord")
    expect(fileKind("old.xls")).toBe("legacyExcel")
    expect(fileKind("song.pdf")).toBe("unsupported")
  })
})

describe("normalizeLyrics", () => {
  it("unifies line breaks, keeps one empty line between verses and trims", () => {
    expect(normalizeLyrics("\r\n a \r\nb  \r\n\r\n\r\n\r\nc\n\n")).toBe("a\nb\n\nc")
  })
})

describe("Word files", () => {
  // The HTML mammoth gives for a real .docx (checked with mammoth 1.13): an empty
  // paragraph is a verse break, <br /> is a soft line break (Shift+Enter).
  const MAMMOTH_HTML =
    "<p>ດອກຈຳປາ ບານແລ້ວ</p><p>line two</p><p></p><p>verse two a</p><p>verse two b</p><p>soft one<br />soft two</p>"

  it("reads every paragraph and soft line break as a line", () => {
    expect(htmlToLines(MAMMOTH_HTML).map((l) => l.text)).toEqual([
      "ດອກຈຳປາ ບານແລ້ວ", "line two", "", "verse two a", "verse two b", "soft one", "soft two",
    ])
  })

  it("uses the file name as the song name when the file has no header", () => {
    expect(songFromDocument(MAMMOTH_HTML, "Champa_flower.docx")).toEqual({
      title: "Champa flower",
      styles: [],
      lyrics: "ດອກຈຳປາ ບານແລ້ວ\nline two\n\nverse two a\nverse two b\nsoft one\nsoft two",
    })
  })

  it("takes the name and every style from labelled lines at the top", () => {
    const html =
      "<p>ຊື່ເພງ: ດອກຈຳປາ</p><p>Style: Slow ballad, female vocal</p><p>ສະໄຕລ໌: ແຄນ, 70 BPM</p><p></p><p>ເນື້ອເພງ:</p><p>first line</p>"
    expect(songFromDocument(html, "x.docx")).toEqual({
      title: "ດອກຈຳປາ",
      styles: ["Slow ballad, female vocal", "ແຄນ, 70 BPM"],
      lyrics: "first line",
    })
  })

  it("uses a heading at the top as the name and decodes HTML entities", () => {
    const html = "<h1>Rock &amp; Roll</h1><p>I said &quot;hi&quot; &lt;3</p>"
    expect(songFromDocument(html, "x.docx")).toEqual({ title: "Rock & Roll", styles: [], lyrics: 'I said "hi" <3' })
  })

  it("keeps a lyrics line that merely contains a colon", () => {
    expect(songFromDocument("<p>Baby: come home</p>", "Home.docx").lyrics).toBe("Baby: come home")
  })
})

describe("Excel sheets", () => {
  it("finds the header row in English or Lao and reads one song per row", () => {
    const rows = [
      ["My songs", null, null],
      ["ເນື້ອເພງ", "ຊື່ເພງ *", "ສະໄຕລ໌"],
      ["line 1\r\nline 2", "ດອກຈຳປາ", "Ballad"],
      [null, null, null],
      ["only lyrics", null, null],
    ]
    expect(songsFromSheet(rows)).toEqual([
      { title: "ດອກຈຳປາ", styles: ["Ballad"], lyrics: "line 1\nline 2" },
      { title: "", styles: [], lyrics: "only lyrics" },
    ])
  })

  it("reads columns A, B, C when there is no header", () => {
    expect(songsFromSheet([["ດອກຈຳປາ", 2026, "first line"]])).toEqual([{ title: "ດອກຈຳປາ", styles: ["2026"], lyrics: "first line" }])
  })

  it("reads a header without a style column", () => {
    expect(songsFromSheet([["Title", "Lyrics"], ["A", "a"]])).toEqual([{ title: "A", styles: [], lyrics: "a" }])
  })

  it("reads several styles: every style column, and every line of a style cell", () => {
    const rows = [
      ["Song name", "Style 1", "Lyrics", "Style 2"],
      ["A", "Pop\r\nFemale vocal", "a", "Khaen"],
    ]
    expect(songsFromSheet(rows)).toEqual([{ title: "A", styles: ["Pop", "Female vocal", "Khaen"], lyrics: "a" }])
  })
})

describe("chunkForImport", () => {
  it("splits by song count", () => {
    expect(chunkForImport([1, 2, 3, 4, 5], 2, 1_000_000)).toEqual([[1, 2], [3, 4], [5]])
  })

  it("splits by size so a request body stays under the limit (Lao text is 3 bytes a letter)", () => {
    const song = { lyrics: "ກ".repeat(100) } // about 312 bytes as JSON
    const chunks = chunkForImport([song, song, song], 50, 700)
    expect(chunks.map((c) => c.length)).toEqual([2, 1])
  })

  it("never returns an empty chunk", () => {
    expect(chunkForImport([], 50, 100)).toEqual([])
    expect(chunkForImport([{ big: "x".repeat(500) }], 50, 100)).toHaveLength(1)
  })
})
