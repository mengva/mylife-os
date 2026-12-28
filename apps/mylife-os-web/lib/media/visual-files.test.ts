import { describe, expect, it } from "bun:test"
import { pickVisualFiles, toUploadRequest, visualFileError } from "./visual-files"

const MB = 1024 * 1024
const file = (name: string, type: string, size = 10) => new File([new Uint8Array(size)], name, { type })

describe("files chosen on the device", () => {
  it("are checked by type and size, in the user's language", () => {
    expect(visualFileError(file("a.jpg", "image/jpeg", 10 * MB), "en")).toBeNull()
    expect(visualFileError(file("a.mov", "video/quicktime", 11 * MB), "en")).toBeNull()
    expect(visualFileError(file("a.jpg", "image/jpeg", 10 * MB + 1), "lo")).toBe("ໄຟລ໌ຕ້ອງບໍ່ເກີນ 10 MB")
    expect(visualFileError(file("a.mp4", "video/mp4", 50 * MB + 1), "lo")).toBe("ໄຟລ໌ຕ້ອງບໍ່ເກີນ 50 MB")
    for (const [name, type] of [["a.gif", "image/gif"], ["a.pdf", "application/pdf"], ["a", ""]] as const) {
      expect(visualFileError(file(name, type), "en")).toContain("JPG, PNG, WebP")
    }
  })

  it("keeps the good ones up to the limit, and says why each other one was left out", () => {
    const [a, b, c, bad] = [file("a.jpg", "image/jpeg"), file("b.jpg", "image/jpeg"), file("c.jpg", "image/jpeg"), file("d.pdf", "application/pdf")]
    const check = (chosen: File) => (chosen === bad ? "wrong type" : null)

    expect(pickVisualFiles([a, bad, b], 2, check, "too many")).toEqual({ files: [a, b], issues: ["d.pdf: wrong type"] })
    expect(pickVisualFiles([a, b, c], 2, check, "too many")).toEqual({ files: [a, b], issues: ["too many"] })
    expect(pickVisualFiles([a], 0, check, "too many")).toEqual({ files: [], issues: ["too many"] })
  })

  it("asks for an upload with a name the server accepts", () => {
    const request = toUploadRequest(file(`${"n".repeat(400)}.mp4`, "video/mp4", 7))
    expect(request).toMatchObject({ mimeType: "video/mp4", sizeBytes: 7 })
    expect(request.fileName.length).toBeLessThanOrEqual(255)
  })
})
