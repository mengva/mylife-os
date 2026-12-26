"use client"

import { useT } from "next-i18next/client"
import toast from "react-hot-toast"
import trpc from "@/lib/trpc/client"
import { getApiErrorMessage, todayDateOnly } from "@/lib/finance/finance-format"
import { runWithToast } from "@/lib/finance/finance-toast"
import { useTrashUndo } from "@/features/settings/trash"
import type { ZodValidationCreateHabitInput, ZodValidationUpdateHabit } from "@workspace/shared/schema/personal-growth"
import { NS } from "../habits.constants"

export function useHabits() {
  const { t } = useT(NS)
  const utils = trpc.useUtils()
  const runWithUndo = useTrashUndo()
  // "Today" comes from the browser so days and streaks follow the user's own calendar.
  const today = todayDateOnly()
  const query = trpc.app.personalGrowth.habits.overview.useQuery({ today }, { placeholderData: (previous) => previous })

  const refresh = () =>
    Promise.all([
      utils.app.personalGrowth.habits.overview.invalidate(),
      // Both show habit rates.
      utils.app.dashboard.invalidate(),
      utils.app.reports.invalidate(),
    ])
  const createMutation = trpc.app.personalGrowth.habits.create.useMutation({ onSuccess: refresh })
  const updateMutation = trpc.app.personalGrowth.habits.update.useMutation({ onSuccess: refresh })
  const activeMutation = trpc.app.personalGrowth.habits.setActive.useMutation({ onSuccess: refresh })
  const removeMutation = trpc.app.personalGrowth.habits.remove.useMutation({ onSuccess: refresh })
  const toggleMutation = trpc.app.personalGrowth.habits.toggleLog.useMutation({ onSettled: refresh })

  const fallback = t("error.save")

  return {
    today,
    overview: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    pendingToggle: toggleMutation.isPending ? toggleMutation.variables : undefined,
    create: async (input: ZodValidationCreateHabitInput) => {
      await runWithToast(createMutation.mutateAsync(input), fallback)
    },
    update: async (input: ZodValidationUpdateHabit) => {
      await runWithToast(updateMutation.mutateAsync(input), fallback)
    },
    setActive: async (id: string, isActive: boolean) => {
      await runWithToast(activeMutation.mutateAsync({ id, isActive }), fallback)
    },
    remove: async (id: string) => {
      await runWithUndo(removeMutation.mutateAsync({ id }), fallback)
    },
    /** Ticking is frequent, so only errors get a toast. */
    toggle: (habitId: string, date: string, done: boolean) => {
      toggleMutation.mutate(
        { habitId, date, done },
        { onError: (error) => toast.error(getApiErrorMessage(error, fallback)) },
      )
    },
  }
}
