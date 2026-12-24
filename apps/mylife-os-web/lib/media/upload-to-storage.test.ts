import { afterEach, describe, expect, it, mock } from "bun:test"
import { safeUploadFileName, StorageUploadError, uploadToStorage, uploadToStorageWithProgress } from "./upload-to-storage"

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

describe("uploadToStorageWithProgress", () => {
  const realRequest = globalThis.XMLHttpRequest
  afterEach(() => {
    globalThis.XMLHttpRequest = realRequest
  })

  /** An XMLHttpRequest whose answer the test decides. */
  class FakeRequest {
    static last: FakeRequest
    upload: { onprogress?: (event: unknown) => void } = {}
    status = 0
    onload?: () => void
    onerror?: () => void
    onabort?: () => void
    onloadend?: () => void
    url = ""
    body?: FormData
    constructor() {
      FakeRequest.last = this
    }
    open(_method: string, url: string) {
      this.url = url
    }
    send(body: FormData) {
      this.body = body
    }
    abort() {
      this.onabort?.()
      this.onloadend?.()
    }
    answer(status: number) {
      this.status = status
      this.onload?.()
      this.onloadend?.()
    }
  }
  const target = { url: "https://storage.test/upload", fields: { signature: "s" } }
  const begin = (signal?: AbortSignal) => {
    globalThis.XMLHttpRequest = FakeRequest as unknown as typeof XMLHttpRequest
    const progress: number[] = []
    const upload = uploadToStorageWithProgress(target, new Blob(["x"]), (percent) => progress.push(percent), signal)
    return { upload, progress, request: FakeRequest.last }
  }

  it("sends the signed fields with the file and reports the progress", async () => {
    const { upload, progress, request } = begin()
    request.upload.onprogress?.({ lengthComputable: true, loaded: 25, total: 100 })
    request.upload.onprogress?.({ lengthComputable: false, loaded: 30, total: 0 })
    request.answer(200)
    await upload
    expect(progress).toEqual([25])
    expect(request.url).toBe(target.url)
    expect(request.body?.get("signature")).toBe("s")
    expect(request.body?.get("file")).toBeInstanceOf(Blob)
  })

  it("fails when storage refuses the file, the network breaks or the upload is stopped", async () => {
    const refused = begin()
    refused.request.answer(400)
    await expect(refused.upload).rejects.toBeInstanceOf(StorageUploadError)

    const offline = begin()
    offline.request.onerror?.()
    await expect(offline.upload).rejects.toBeInstanceOf(StorageUploadError)

    const controller = new AbortController()
    const stopped = begin(controller.signal)
    controller.abort()
    await expect(stopped.upload).rejects.toBeInstanceOf(StorageUploadError)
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
