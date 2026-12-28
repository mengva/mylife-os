import { afterEach, describe, expect, it, mock } from "bun:test"
import { DEFAULT_DATE_SETTINGS, setDateSettings } from "@/lib/dates/date-settings"
import { cameraProblemOf, closeCamera, isMirror, photoFileName } from "./items.camera"

afterEach(() => setDateSettings(DEFAULT_DATE_SETTINGS))

const failed = (name: string) => Object.assign(new Error("x"), { name })
const stream = (facingMode?: string, stop = () => undefined) => {
  const tracks = [{ stop, getSettings: () => ({ facingMode }) }]
  return { getTracks: () => tracks, getVideoTracks: () => tracks } as unknown as MediaStream
}

describe("camera", () => {
  it("knows why it did not open", () => {
    expect(["NotAllowedError", "NotFoundError", "OverconstrainedError", "NotReadableError"].map((name) => cameraProblemOf(failed(name)))).toEqual([
      "denied", "notFound", "notFound", "inUse",
    ])
    // Without HTTPS the browser has no camera at all.
    expect(cameraProblemOf(new TypeError("undefined is not an object"))).toBe("unavailable")
  })

  it("shows a mirror, except with the camera on the back of a phone", () => {
    expect([undefined, "user", "environment"].map((mode) => isMirror(stream(mode)))).toEqual([true, true, false])
  })

  it("is turned off by stopping it", () => {
    const stop = mock(() => undefined)
    closeCamera(stream("user", stop))
    expect(stop).toHaveBeenCalledTimes(1)
  })

  it("names a photo by the user's day and clock", () => {
    setDateSettings({ ...DEFAULT_DATE_SETTINGS, timeZone: "Asia/Vientiane" })
    expect(photoFileName(new Date("2026-12-28T18:13:05.000Z"))).toBe("photo-2026-12-29-011305.jpg")
  })
})
