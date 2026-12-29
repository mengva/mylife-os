import { EmailHelper } from "../../mylife-os-server/src/utils/util.email"
import { MediaStorage } from "../../mylife-os-server/src/modules/media/media.storage"
import { DATABASE_URL, FAKES_URL } from "./settings"

// Loaded before the server (bun --preload). Replaces the two services that are not reached
// through an address in the environment: mail and image storage. The server's code is unchanged.

// The last line of defence: never run the tests against another database or Redis.
if (process.env.DATABASE_URL !== DATABASE_URL || process.env.UPSTASH_REDIS_REST_URL !== FAKES_URL) {
  console.error("e2e: the server is not using the test database and Redis. Stopped.")
  process.exit(1)
}

const askFakes = async (path: string, init?: RequestInit): Promise<Response> => {
  const response = await fetch(`${FAKES_URL}${path}`, init)
  if (!response.ok && response.status !== 404 && response.status !== 416) throw new Error(`e2e fakes answered ${response.status} for ${path}`)
  return response
}
const imagePath = (publicId: string) => `/images/${encodeURIComponent(publicId)}`

type Transporter = ReturnType<typeof EmailHelper.transporter>
EmailHelper.transporter = () =>
  ({
    sendMail: async (mail: { to: string; subject: string; html: string }) => {
      await askFakes("/mail", { method: "POST", body: JSON.stringify({ to: mail.to, subject: mail.subject, html: mail.html }) })
    },
  }) as unknown as Transporter

MediaStorage.findResource = async (publicId) => {
  const response = await askFakes(`${imagePath(publicId)}/details`)
  return response.status === 404 ? null : ((await response.json()) as Awaited<ReturnType<typeof MediaStorage.findResource>>)
}
MediaStorage.readImage = async (publicId) => {
  const response = await askFakes(imagePath(publicId))
  return response.status === 404 ? null : response.arrayBuffer()
}
MediaStorage.openImage = MediaStorage.openAudio = async (publicId) => {
  const response = await askFakes(imagePath(publicId))
  if (response.status === 404 || !response.body) return null
  return { status: 200, body: response.body, contentLength: response.headers.get("content-length"), contentRange: null }
}
MediaStorage.openVideo = async (publicId, _format, _isPrivate, range) => {
  const response = await askFakes(imagePath(publicId), { headers: range ? { range } : {} })
  if (response.status === 404 || !response.body) return null
  if (response.status === 416) return "range"
  return {
    status: response.status === 206 ? 206 : 200,
    body: response.body,
    contentLength: response.headers.get("content-length"),
    contentRange: response.headers.get("content-range"),
  }
}
MediaStorage.destroy = async (publicId) => {
  await askFakes(imagePath(publicId), { method: "DELETE" })
}
