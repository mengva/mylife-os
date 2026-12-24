import { describe, expect, it } from "bun:test"
import { MEDIA_AUDIO_MAX_BYTES } from "@workspace/shared/schema/media"
import { audioFileError } from "./upload.utils"

describe("audioFileError", () => {
  it("accepts audio by its extension, cleaning odd names instead of refusing them", () => {
    expect(audioFileError({ name: "ເດໂມ..final<2>.MP3", size: 10 }, "lo")).toBeNull()
    expect(audioFileError({ name: `${"a".repeat(300)}.flac`, size: MEDIA_AUDIO_MAX_BYTES }, "en")).toBeNull()
  })

  it("explains other types and sizes in the user's language", () => {
    expect(audioFileError({ name: "cover.png", size: 10 }, "en")).toBe("Only MP3, WAV, M4A, FLAC, OGG audio files can be uploaded")
    expect(audioFileError({ name: "big.wav", size: MEDIA_AUDIO_MAX_BYTES + 1 }, "lo")).toBe("ໄຟລ໌ຕ້ອງບໍ່ເກີນ 50 MB")
    expect(audioFileError({ name: "empty.wav", size: 0 }, "en")).toBe("The file is empty")
  })
})
