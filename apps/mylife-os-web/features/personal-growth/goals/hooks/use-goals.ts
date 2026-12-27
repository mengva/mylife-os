"use client"

import { useT } from "next-i18next/client"
import trpc from "@/lib/trpc/client"
import { useRefresh } from "@/lib/trpc/use-refresh"
import { runWithToast } from "@/lib/toast/run-with-toast"
import { useTrashUndo } from "@/features/settings/trash"
import { NS } from "../goals.constants"
import type { GoalInput } from "../goals.types"

/** All goals of the user; filtering and search happen on the page so the chip counts stay complete. */
export function useGoals() {
    const { t } = useT(NS)
    const runWithUndo = useTrashUndo()
    const query = trpc.app.personalGrowth.goals.list.useQuery({})

    const { personalGrowth: refresh } = useRefresh()
    const createMutation = trpc.app.personalGrowth.goals.create.useMutation({ onSuccess: refresh })
    const updateMutation = trpc.app.personalGrowth.goals.update.useMutation({ onSuccess: refresh })
    const progressMutation = trpc.app.personalGrowth.goals.updateProgress.useMutation({ onSuccess: refresh })
    // Not waited for: the goal that is open would be asked for again too, several times, and it is gone.
    const removeMutation = trpc.app.personalGrowth.goals.remove.useMutation({ onSuccess: () => void refresh() })

    const fallback = t("error.save")

    return {
        goals: query.data ?? [],
        loading: query.isLoading,
        error: query.isError,
        refetch: query.refetch,
        create: async (input: GoalInput) => {
            await runWithToast(createMutation.mutateAsync(input), fallback)
        },
        update: async (id: string, input: GoalInput) => {
            await runWithToast(updateMutation.mutateAsync({ id, ...input }), fallback)
        },
        updateProgress: async (id: string, progress: number, note: string | null) => {
            await runWithToast(progressMutation.mutateAsync({ id, progress, note }), fallback)
        },
        remove: async (id: string) => {
            await runWithUndo(removeMutation.mutateAsync({ id }), fallback)
        },
    }
}

/** One goal with its progress history (only fetched while the detail dialog is open). */
export function useGoalDetail(id: string | null) {
    const query = trpc.app.personalGrowth.goals.get.useQuery({ id: id ?? "" }, { enabled: id !== null })
    return query.data
}
