import { describe, expect, it } from "bun:test"
import { MEDIA_IMAGE_MAX_BYTES } from "@workspace/shared/schema/media"
import { imageFileError } from "./use-image-upload"

const file = (name: string, type: string, size: number) => new File([new Uint8Array(size)], name, { type })

describe("imageFileError", () => {
  it("accepts JPG, PNG and WebP within the limit, cleaning odd names instead of refusing them", () => {
    expect(imageFileError("PROFILE_AVATAR", file("me.jpg", "image/jpeg", 10), "lo")).toBeNull()
    expect(imageFileError("SONG_COVER", file("cover..final<1>.webp", "image/webp", 10), "en")).toBeNull()
  })

  it("explains other types and sizes in the user's language", () => {
    expect(imageFileError("PROFILE_AVATAR", file("me.gif", "image/gif", 10), "lo")).toBe("ອັບໂຫຼດໄດ້ສະເພາະຮູບ JPG, PNG, WebP")
    expect(imageFileError("PROFILE_AVATAR", file("big.png", "image/png", MEDIA_IMAGE_MAX_BYTES + 1), "en")).toBe("The file must be at most 5 MB")
    expect(imageFileError("PROFILE_AVATAR", file("empty.png", "image/png", 0), "lo")).toBe("ໄຟລ໌ບໍ່ມີຂໍ້ມູນ")
  })
})
