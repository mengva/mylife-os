"use client"

import { useMemo } from "react"
import toast from "react-hot-toast"
import { useT } from "next-i18next/client"
import { addDays, momentOf } from "@/lib/dates/dates"
import trpc from "@/lib/trpc/client"
import { useRefresh } from "@/lib/trpc/use-refresh"
import { runWithToast, getApiErrorMessage } from "@/lib/toast/run-with-toast"
import { useTrashUndo } from "@/features/settings/trash"
import type { ZodValidationCreateActivityCategoryInput } from "@workspace/shared/schema/daily-life"
import { NS } from "../activities.constants"
import type { Activity, ActivityInput } from "../activities.types"

/** Activities of one week (7 days from `weekStart`, "YYYY-MM-DD") plus the user's categories. */
export function useActivities(weekStart: string) {
  const { t } = useT(NS)
  const utils = trpc.useUtils()
  const runWithUndo = useTrashUndo()

  const range = useMemo(
    () => ({
      from: momentOf(weekStart),
      to: momentOf(addDays(weekStart, 7)),
    }),
    [weekStart]
  )

  const listQuery = trpc.app.dailyLife.activities.list.useQuery(range)
  const categoriesQuery =
    trpc.app.dailyLife.activities.categories.list.useQuery()

  const { dailyLife: refresh } = useRefresh()

  const createMutation = trpc.app.dailyLife.activities.create.useMutation({
    onSuccess: refresh,
  })
  const updateMutation = trpc.app.dailyLife.activities.update.useMutation({
    onSuccess: refresh,
  })
  const removeMutation = trpc.app.dailyLife.activities.remove.useMutation({
    onSuccess: refresh,
  })
  const toggleMutation = trpc.app.dailyLife.activities.toggle.useMutation()
  const createCategoryMutation =
    trpc.app.dailyLife.activities.categories.create.useMutation({
      onSuccess: (result) => {
        // Show the new category at once (the dialog selects it), then refetch.
        utils.app.dailyLife.activities.categories.list.setData(
          undefined,
          (list) => [...(list ?? []), result.data]
        )
        return utils.app.dailyLife.activities.categories.list.invalidate()
      },
    })

  const fallback = t("error.save")

  /** Marks done / not done right away; reverts when the server refuses. */
  const toggle = async (activity: Activity) => {
    const next = !activity.isCompleted
    const setCompleted = (value: boolean) =>
      utils.app.dailyLife.activities.list.setData(range, (list) =>
        list?.map((item) =>
          item.id === activity.id ? { ...item, isCompleted: value } : item
        )
      )

    setCompleted(next)
    try {
      await toggleMutation.mutateAsync({ id: activity.id, isCompleted: next })
      // The dashboard shows today's activities.
      void utils.app.dashboard.invalidate()
    } catch (error) {
      setCompleted(!next)
      toast.error(getApiErrorMessage(error, fallback))
    }
  }

  return {
    activities: listQuery.data ?? [],
    categories: categoriesQuery.data ?? [],
    loading: listQuery.isLoading,
    error: listQuery.isError || categoriesQuery.isError,
    refetch: () => {
      if (listQuery.isError) void listQuery.refetch()
      if (categoriesQuery.isError) void categoriesQuery.refetch()
    },
    save: async (id: string | null, input: ActivityInput) => {
      if (id)
        await runWithToast(
          updateMutation.mutateAsync({ id, ...input }),
          fallback
        )
      else await runWithToast(createMutation.mutateAsync(input), fallback)
    },
    remove: async (id: string) => {
      await runWithUndo(removeMutation.mutateAsync({ id }), fallback)
    },
    toggle,
    /** Creates a category and returns it, so the dialog can select it. */
    createCategory: async (input: ZodValidationCreateActivityCategoryInput) => {
      const result = await runWithToast(
        createCategoryMutation.mutateAsync(input),
        fallback
      )
      return result.data
    },
  }
}
