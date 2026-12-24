import { describe, expect, it } from "bun:test"
import { splitLinks } from "./conversations.linkify"

const links = (content: string) => splitLinks(content).flatMap((part) => (part.href ? [part.text] : []))

describe("splitLinks", () => {
  it("finds http, https and www addresses", () => {
    expect(splitLinks("see https://example.com/a?b=1&c=2#d ok")).toEqual([
      { text: "see " },
      { text: "https://example.com/a?b=1&c=2#d", href: "https://example.com/a?b=1&c=2#d" },
      { text: " ok" },
    ])
    expect(splitLinks("www.example.com")).toEqual([{ text: "www.example.com", href: "https://www.example.com/" }])
    expect(links("http://a.com\nhttps://b.com")).toEqual(["http://a.com", "https://b.com"])
  })

  it("stops before Lao text written without a space", () => {
    expect(links("ເບິ່ງhttps://example.com/aເບິ່ງແດ່")).toEqual(["https://example.com/a"])
  })

  it("leaves the punctuation of the sentence out", () => {
    expect(links("Go to https://example.com/a.")).toEqual(["https://example.com/a"])
    expect(links("(https://example.com/a), ok?")).toEqual(["https://example.com/a"])
    expect(links("https://en.wikipedia.org/wiki/Lao_(word)")).toEqual(["https://en.wikipedia.org/wiki/Lao_(word)"])
  })

  it("never links other schemes or plain words", () => {
    for (const text of ["javascript:alert(1)", "data:text/html,x", "file:///etc/passwd", "awww.nice", "https://", "www.", "hello"]) {
      expect(links(text)).toEqual([])
    }
  })

  it("keeps the message unchanged", () => {
    for (const text of ["", "hi", "a https://b.com, c www.d.com! e", "https://a.comhttps://b.com"]) {
      expect(splitLinks(text).map((part) => part.text).join("")).toBe(text)
    }
  })
})
