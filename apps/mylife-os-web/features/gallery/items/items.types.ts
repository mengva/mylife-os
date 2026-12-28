import type { ZodValidationUpdateGalleryItem } from "@workspace/shared/schema/gallery"
import type { RouterOutputs } from "@/lib/trpc/types"

type GalleryOutputs = RouterOutputs["app"]["gallery"]

export type GalleryItem = GalleryOutputs["list"]["items"][number]

export type GalleryItemChanges = Omit<ZodValidationUpdateGalleryItem, "id">

/** A file on its way to the gallery. It leaves the list when it is there. */
export interface GalleryUpload {
  key: string
  file: File
  status: "waiting" | "uploading" | "failed"
  /** 0–100. */
  progress: number
  error: string | null
  /** Set when the file is in storage: a retry then only has to add it. */
  assetId: string | null
}
