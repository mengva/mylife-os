import { describe, expect, it } from "bun:test"
import {
  areReady,
  chatFileError,
  draftToThreadAttachment,
  frameRatio,
  messageTypeOf,
  pickChatFiles,
  toSentAttachments,
  toUploadRequest,
} from "./conversations.attachments"
import type { ChatMessage, DraftAttachment } from "./conversations.types"
import { getMessagePreview } from "./conversations.utils"

const MB = 1024 * 1024
const file = (name: string, type: string, size = 10) => new File([new Uint8Array(size)], name, { type })
const draft = (values: Partial<DraftAttachment> = {}): DraftAttachment => ({
  key: "k", source: "DEVICE_UPLOAD", assetId: "a", kind: "IMAGE", fileName: "a.jpg", previewUrl: "blob:x",
  progress: 100, status: "ready", error: null, saveToLibrary: false, file: null, ...values,
})

describe("files chosen on the device", () => {
  it("are checked by type and size, in the user's language", () => {
    expect(chatFileError(file("a.jpg", "image/jpeg", 10 * MB), "en")).toBeNull()
    expect(chatFileError(file("a.mov", "video/quicktime", 11 * MB), "en")).toBeNull()
    expect(chatFileError(file("a.jpg", "image/jpeg", 10 * MB + 1), "lo")).toBe("ໄຟລ໌ຕ້ອງບໍ່ເກີນ 10 MB")
    expect(chatFileError(file("a.mp4", "video/mp4", 50 * MB + 1), "lo")).toBe("ໄຟລ໌ຕ້ອງບໍ່ເກີນ 50 MB")
    for (const [name, type] of [["a.gif", "image/gif"], ["a.pdf", "application/pdf"], ["a", ""]] as const) {
      expect(chatFileError(file(name, type), "en")).toContain("JPG, PNG, WebP")
    }
  })

  it("keeps the good ones up to the limit, and says why each other one was left out", () => {
    const [a, b, c, bad] = [file("a.jpg", "image/jpeg"), file("b.jpg", "image/jpeg"), file("c.jpg", "image/jpeg"), file("d.pdf", "application/pdf")]
    const check = (chosen: File) => (chosen === bad ? "wrong type" : null)

    expect(pickChatFiles([a, bad, b], 2, check, "too many")).toEqual({ files: [a, b], issues: ["d.pdf: wrong type"] })
    expect(pickChatFiles([a, b, c], 2, check, "too many")).toEqual({ files: [a, b], issues: ["too many"] })
    expect(pickChatFiles([a], 0, check, "too many")).toEqual({ files: [], issues: ["too many"] })
  })

  it("asks for an upload with a name the server accepts", () => {
    const request = toUploadRequest(file(`${"n".repeat(400)}.mp4`, "video/mp4", 7))
    expect(request).toMatchObject({ mimeType: "video/mp4", sizeBytes: 7 })
    expect(request.fileName.length).toBeLessThanOrEqual(255)
  })
})

describe("files of a message", () => {
  it("can be sent only when every upload is finished", () => {
    expect(areReady([])).toBe(true)
    expect(areReady([draft(), draft({ status: "uploading" })])).toBe(false)
    expect(areReady([draft({ status: "failed" })])).toBe(false)
  })

  it("are sent by id, without an address or type", () => {
    expect(toSentAttachments([draft({ saveToLibrary: true }), draft({ assetId: null })])).toEqual([
      { source: "DEVICE_UPLOAD", assetId: "a", saveToLibrary: true },
    ])
  })

  it("give the message its type, and are shown while it is being sent", () => {
    expect(messageTypeOf([])).toBe("TEXT")
    expect(messageTypeOf([draft({ kind: "VIDEO" }), draft()])).toBe("VIDEO")
    expect(draftToThreadAttachment(draft())).toMatchObject({ key: "k", kind: "IMAGE", url: "blob:x" })
  })

  it("get a frame of their own shape, but never a very long one", () => {
    expect(frameRatio(400, 300)).toBeCloseTo(4 / 3)
    expect(frameRatio(100, 1000)).toBe(0.6)
    expect(frameRatio(1000, 100)).toBe(1.8)
    expect(frameRatio(null, 100)).toBe(1)
  })
})

describe("the last message in the list", () => {
  const message = (values: Partial<ChatMessage>) => ({ type: "TEXT", content: null, isDeleted: false, isMine: false, ...values }) as ChatMessage
  const labels = { deleted: "Deleted", you: "You", photo: "Photo", video: "Video" }

  it("says photo or video when it has no text", () => {
    expect(getMessagePreview(message({ type: "IMAGE" }), labels)).toBe("📷 Photo")
    expect(getMessagePreview(message({ type: "VIDEO", isMine: true }), labels)).toBe("You: 🎥 Video")
    expect(getMessagePreview(message({ type: "IMAGE", content: "Look" }), labels)).toBe("Look")
    expect(getMessagePreview(message({ type: "IMAGE", isDeleted: true }), labels)).toBe("Deleted")
    // The notification list outside the chat has no words for it.
    expect(getMessagePreview(message({ type: "IMAGE" }), { deleted: "Deleted", you: "You" })).toBe("📷")
  })
})
