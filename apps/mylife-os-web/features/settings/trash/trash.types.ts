import type { inferRouterOutputs } from "@trpc/server"
import type { AppRouter } from "@/server/server/trpc/trpc.router"
import type { TrashEntity } from "@workspace/shared/schema/settings"
import type { useT } from "next-i18next/client"
import type { ALL, NS } from "./trash.constants"

type TrashOutputs = inferRouterOutputs<AppRouter>["app"]["settings"]["trash"]

export type TrashPageResult = TrashOutputs["list"]
/** One item; checking `entity` narrows `summary`. */
export type TrashItem = TrashPageResult["items"][number]
export type { TrashEntity }
export type TrashEntityFilter = TrashEntity | typeof ALL

/** What a delete that moves data to the trash answers: its message, and the item to undo. */
export interface TrashedResult {
  message: string
  data: { trashItemId: string }
}

/** The `t` of this page's namespace, for helpers that build display text. */
export type TrashTranslate = ReturnType<typeof useT<typeof NS>>["t"]
