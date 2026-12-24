import { afterEach, describe, expect, it, mock } from "bun:test"
import { safeUploadFileName, StorageUploadError, uploadToStorage } from "./upload-to-storage"

const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
})

describe("uploadToStorage", () => {
  it("posts the signed fields and the file to the signed URL", async () => {
    const calls: [string, RequestInit][] = []
    globalThis.fetch = mock(async (url: string, init: RequestInit) => {
      calls.push([url, init])
      return new Response("{}", { status: 200 })
    }) as unknown as typeof fetch

    await uploadToStorage({ url: "https://storage.test/upload", fields: { signature: "s", public_id: "p" } }, new Blob(["x"]))

    const [url, init] = calls[0]!
    expect(url).toBe("https://storage.test/upload")
    expect(init.method).toBe("POST")
    const body = init.body as FormData
    expect(body.get("signature")).toBe("s")
    expect(body.get("public_id")).toBe("p")
    expect(body.get("file")).toBeInstanceOf(Blob)
  })

  it("fails when storage refuses the file or cannot be reached", async () => {
    globalThis.fetch = mock(async () => new Response("bad", { status: 400 })) as unknown as typeof fetch
    expect(uploadToStorage({ url: "https://storage.test", fields: {} }, new Blob(["x"]))).rejects.toBeInstanceOf(StorageUploadError)

    globalThis.fetch = mock(async () => {
      throw new TypeError("offline")
    }) as unknown as typeof fetch
    expect(uploadToStorage({ url: "https://storage.test", fields: {} }, new Blob(["x"]))).rejects.toBeInstanceOf(StorageUploadError)
  })
})

describe("safeUploadFileName", () => {
  it("keeps ordinary and Lao names, and cleans what the API refuses", () => {
    expect(safeUploadFileName("ໜ້າປົກ (1).png")).toBe("ໜ້າປົກ (1).png")
    expect(safeUploadFileName("my..cover<1>.png")).toBe("my.cover_1_.png")
    expect(safeUploadFileName("   ")).toBe("file")
    expect(safeUploadFileName(`${"a".repeat(300)}.png`)).toHaveLength(255)
    expect(safeUploadFileName(`${"a".repeat(300)}.png`)).toEndWith(".png")
  })
})
