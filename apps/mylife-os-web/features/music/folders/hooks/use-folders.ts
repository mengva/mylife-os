"use client"

import { useState } from "react"
import { useT } from "next-i18next/client"
import trpc from "@/lib/trpc/client"
import { runWithToast } from "@/lib/toast/run-with-toast"
import { NS } from "../folders.constants"

/** The caller's folders by name. */
export function useFolders() {
  const query = trpc.app.music.folders.list.useQuery()
  return { folders: query.data ?? [], isLoading: query.isLoading, isError: query.isError, refetch: query.refetch }
}

/** The folder a page shows. One that was deleted meanwhile is not chosen any more. */
export function useFolderFilter() {
  const { folders } = useFolders()
  const [picked, setFolderId] = useState<string | undefined>(undefined)
  return { folders, folderId: folders.some((folder) => folder.id === picked) ? picked : undefined, setFolderId }
}

/** Create, rename and delete; each shows the server's localized message. */
export function useFolderMutations() {
  const { t } = useT(NS)
  const utils = trpc.useUtils()
  const createMutation = trpc.app.music.folders.create.useMutation({ onSuccess: () => utils.app.music.folders.invalidate() })
  // Songs show the name of their folder.
  const refresh = () =>
    Promise.all([utils.app.music.folders.invalidate(), utils.app.music.songs.invalidate(), utils.app.music.library.list.invalidate()])
  const updateMutation = trpc.app.music.folders.update.useMutation({ onSuccess: refresh })
  const removeMutation = trpc.app.music.folders.remove.useMutation({ onSuccess: refresh })

  return {
    create: async (name: string) => (await runWithToast(createMutation.mutateAsync({ name }), t("error.save"))).data,
    rename: async (id: string, name: string) => {
      await runWithToast(updateMutation.mutateAsync({ id, name }), t("error.save"))
    },
    remove: async (id: string) => {
      await runWithToast(removeMutation.mutateAsync({ id }), t("error.delete"))
    },
  }
}
