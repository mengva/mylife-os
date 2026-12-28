import { describe, expect, it } from "bun:test"
import {
  areReady,
  draftToThreadAttachment,
  frameRatio,
  messageTypeOf,
  toSentAttachments,
} from "./conversations.attachments"
import type { ChatMessage, DraftAttachment } from "./conversations.types"
import { getMessagePreview } from "./conversations.utils"

const draft = (values: Partial<DraftAttachment> = {}): DraftAttachment => ({
  key: "k", source: "DEVICE_UPLOAD", assetId: "a", kind: "IMAGE", fileName: "a.jpg", previewUrl: "blob:x",
  progress: 100, status: "ready", error: null, saveToLibrary: false, file: null, ...values,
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
