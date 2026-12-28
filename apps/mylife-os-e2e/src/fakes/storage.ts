// Image, audio and video storage in place of Cloudinary. It keeps the file as it was sent: resizing and the
// check of the signature are Cloudinary's work and are not tested here.

/** By public id: WebP images, WAV audio and WebM videos. */
const images = new Map<string, Uint8Array<ArrayBuffer>>()

/** The browser's upload: the fields signed by the server, and the file. */
export async function handleUpload(request: Request): Promise<Response> {
  const form = await request.formData()
  const publicId = form.get("public_id")
  const file = form.get("file")
  if (typeof publicId !== "string" || !form.get("signature") || !(file instanceof Blob) || file.size === 0) {
    return Response.json({ error: { message: "Missing public_id, signature or file" } }, { status: 400 })
  }
  images.set(publicId, new Uint8Array(await file.arrayBuffer()))
  return Response.json({ public_id: publicId })
}

/** Size of a simple (lossy, "VP8 ") WebP image, the kind in tests/helpers/receipt-image.ts. */
const sizeOf = (image: Uint8Array<ArrayBuffer>) => {
  const view = new DataView(image.buffer)
  return { width: view.getUint16(26, true) & 0x3fff, height: view.getUint16(28, true) & 0x3fff }
}

const isWav = (file: Uint8Array<ArrayBuffer>) => new TextDecoder().decode(file.subarray(8, 12)) === "WAVE"
/** Length of a WAV file with the usual 44 byte header, the kind in tests/helpers/music.ts. */
const secondsOf = (wav: Uint8Array<ArrayBuffer>) => (wav.length - 44) / new DataView(wav.buffer).getUint32(28, true)

/** WebM files begin with these bytes. Their size and length are not read: always the ones of tests/helpers/chat.ts. */
const isWebm = (file: Uint8Array<ArrayBuffer>) => file[0] === 0x1a && file[1] === 0x45 && file[2] === 0xdf && file[3] === 0xa3

const typeOf = (file: Uint8Array<ArrayBuffer>) => (isWav(file) ? "audio/wav" : isWebm(file) ? "video/webm" : "image/webp")

const detailsOf = (file: Uint8Array<ArrayBuffer>) =>
  isWebm(file)
    ? { format: "webm", bytes: file.length, width: 160, height: 120, durationSeconds: 1 }
    : isWav(file)
    ? { format: "wav", bytes: file.length, width: null, height: null, durationSeconds: secondsOf(file) }
    : { format: "webp", bytes: file.length, ...sizeOf(file) }

/** /images/<publicId> and /images/<publicId>/details, asked by the server (api-preload.ts). */
export function handleImages(request: Request, pathname: string): Response {
  const [, , encodedId = "", part] = pathname.split("/")
  const publicId = decodeURIComponent(encodedId)
  const image = images.get(publicId)
  if (!image) return new Response("Not found", { status: 404 })
  if (request.method === "DELETE") {
    images.delete(publicId)
    return new Response(null, { status: 204 })
  }
  if (part === "details") return Response.json(detailsOf(image))
  const headers = { "Content-Type": typeOf(image) }
  // One part of the file ("bytes=0-" or "bytes=5-9"), as a browser asks for a video.
  const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.get("range") ?? "")
  if (!range) return new Response(image, { headers })
  const start = Number(range[1])
  if (start >= image.length) return new Response(null, { status: 416 })
  const end = Math.min(range[2] ? Number(range[2]) : Infinity, image.length - 1)
  return new Response(image.slice(start, end + 1), {
    status: 206,
    headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${image.length}` },
  })
}
