import { clockTime, dayKey } from "@/lib/dates/dates"

// Taking a photo with the camera of the computer or phone. Pictures only: the microphone is never used.

/** Seconds between the button and the photo; 0 = right away. */
export const CAMERA_TIMERS = [0, 3, 5, 10] as const

export type CameraTimer = (typeof CAMERA_TIMERS)[number]

export type CameraProblem = "denied" | "notFound" | "inUse" | "unavailable"

/** Why the camera did not open, from the error of the browser. */
export function cameraProblemOf(error: unknown): CameraProblem {
  switch (error instanceof Error ? error.name : "") {
    case "NotAllowedError":
    case "SecurityError":
      return "denied"
    case "NotFoundError":
    case "OverconstrainedError":
      return "notFound"
    case "NotReadableError":
    case "AbortError":
      return "inUse"
    default:
      return "unavailable"
  }
}

/** Opens a camera as sharp as it can. Without an id: the one that faces the user. */
export function openCamera(deviceId?: string): Promise<MediaStream> {
  return navigator.mediaDevices.getUserMedia({
    audio: false,
    video: {
      width: { ideal: 4096 },
      height: { ideal: 2160 },
      ...(deviceId ? { deviceId: { exact: deviceId } } : { facingMode: "user" }),
    },
  })
}

/** Turns the camera off, with its light. */
export const closeCamera = (stream: MediaStream): void => stream.getTracks().forEach((track) => track.stop())

/** Only the camera on the back of a phone is not a mirror. */
export const isMirror = (stream: MediaStream): boolean =>
  stream.getVideoTracks()[0]?.getSettings().facingMode !== "environment"

/** e.g. "photo-2026-12-28-161305.jpg", on the user's clock. */
export const photoFileName = (now: Date): string =>
  `photo-${dayKey(now)}-${clockTime(now).replace(":", "")}${String(now.getUTCSeconds()).padStart(2, "0")}.jpg`

/** The picture the camera shows now, in its full size and never mirrored. */
export async function takePhoto(video: HTMLVideoElement): Promise<File> {
  const canvas = document.createElement("canvas")
  canvas.width = video.videoWidth
  canvas.height = video.videoHeight
  canvas.getContext("2d")?.drawImage(video, 0, 0)
  const picture = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92))
  if (!picture) throw new Error("The camera gave no picture")
  const now = new Date()
  return new File([picture], photoFileName(now), { type: "image/jpeg", lastModified: now.getTime() })
}
