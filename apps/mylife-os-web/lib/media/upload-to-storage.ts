/** A signed upload from the API (`media.createImageUpload`): where to send the file and the signed fields. */
export interface SignedUpload {
  url: string
  fields: Record<string, string>
}

/** The file did not reach storage (network error or refused by storage). */
export class StorageUploadError extends Error {
  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options)
    this.name = "StorageUploadError"
  }
}

/**
 * Sends a file straight to storage with the fields the API signed. The file never passes
 * through our API (its body limit is 1 MB); the API checks the stored file afterwards.
 */
export async function uploadToStorage(upload: SignedUpload, file: Blob, signal?: AbortSignal): Promise<void> {
  const body = new FormData()
  for (const [name, value] of Object.entries(upload.fields)) body.append(name, value)
  body.append("file", file)

  let response: Response
  try {
    response = await fetch(upload.url, { method: "POST", body, signal })
  } catch (error) {
    throw new StorageUploadError("Upload failed (network)", { cause: error })
  }
  if (!response.ok) throw new StorageUploadError(`Upload refused (${response.status})`)
}

/** A file name the API accepts: no folders, "..", control characters or angle brackets. */
export function safeUploadFileName(name: string, maxLength = 255): string {
  const cleaned = [...name]
    .map((char) => (char.charCodeAt(0) < 0x20 || "<>\\/".includes(char) ? "_" : char))
    .join("")
    .replace(/\.{2,}/g, ".")
    .trim()
  return (cleaned || "file").slice(-maxLength)
}
