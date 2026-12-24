import type { inferRouterOutputs } from "@trpc/server"
import type { AppRouter } from "@/server/server/trpc/trpc.router"

type ContactsOutputs = inferRouterOutputs<AppRouter>["app"]["finance"]["contacts"]

export type Contact = ContactsOutputs["list"]["items"][number]

/** What the form does with the photo when the contact is saved. */
export type PhotoChange =
  | { kind: "keep" }
  /** `previewUrl` is a local object URL; ContactPhotoField releases it when the change is replaced. */
  | { kind: "file"; file: File; previewUrl: string }
  | { kind: "remove" }
