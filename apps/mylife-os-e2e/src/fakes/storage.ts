// Image and audio storage in place of Cloudinary. It keeps the file as it was sent: resizing and the
// check of the signature are Cloudinary's work and are not tested here.

/** By public id: WebP images and WAV audio. */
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

const detailsOf = (file: Uint8Array<ArrayBuffer>) =>
  isWav(file)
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
  return new Response(image, { headers: { "Content-Type": isWav(image) ? "audio/wav" : "image/webp" } })
}
