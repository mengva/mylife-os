import type { RouterOutputs } from "@/lib/trpc/types"

type ContactsOutputs = RouterOutputs["app"]["finance"]["contacts"]

export type Contact = ContactsOutputs["list"]["items"][number]

/** What the form does with the photo when the contact is saved. */
export type PhotoChange =
  | { kind: "keep" }
  /** `previewUrl` is a local object URL; ContactPhotoField releases it when the change is replaced. */
  | { kind: "file"; file: File; previewUrl: string }
  | { kind: "remove" }
