"use client"

import { useT } from "next-i18next/client"
import trpc from "@/lib/trpc/client"
import { todayDateOnly } from "@/lib/finance/finance-format"
import { runWithToast } from "@/lib/finance/finance-toast"
import { useTrashUndo } from "@/features/settings/trash"
import type { ZodValidationCreateLearningInput, ZodValidationUpdateLearning } from "@workspace/shared/schema/personal-growth"
import { ALL_TOPICS, NO_TOPIC, NS } from "../learning.constants"

export function useLearning(topicFilter: string, search: string) {
  const { t } = useT(NS)
  const utils = trpc.useUtils()
  const runWithUndo = useTrashUndo()
  const today = todayDateOnly()

  const overview = trpc.app.personalGrowth.learning.overview.useQuery({ today })

  // The last record of a topic can be moved or deleted while it is picked: show every topic then.
  const topics = overview.data?.byTopic.map((row) => row.topic ?? NO_TOPIC)
  const activeTopic = topics && !topics.includes(topicFilter) ? ALL_TOPICS : topicFilter
  const topic = activeTopic === ALL_TOPICS ? undefined : activeTopic === NO_TOPIC ? "" : activeTopic
  const list = trpc.app.personalGrowth.learning.list.useQuery(
    { topic, search: search.trim() || undefined },
    { placeholderData: (previous) => previous },
  )

  const refresh = async () => {
    await Promise.all([
      utils.app.personalGrowth.learning.list.invalidate(),
      utils.app.personalGrowth.learning.overview.invalidate(),
      // Shows learning minutes.
      utils.app.reports.invalidate(),
    ])
  }
  const createMutation = trpc.app.personalGrowth.learning.create.useMutation({ onSuccess: refresh })
  const updateMutation = trpc.app.personalGrowth.learning.update.useMutation({ onSuccess: refresh })
  const removeMutation = trpc.app.personalGrowth.learning.remove.useMutation({ onSuccess: refresh })
  const fallback = t("error.save")

  return {
    today,
    activeTopic,
    records: list.data?.items ?? [],
    total: list.data?.total ?? 0,
    isLoading: list.isLoading || overview.isLoading,
    isError: list.isError || overview.isError,
    refetch: () => {
      void list.refetch()
      void overview.refetch()
    },
    overview: overview.data,
    create: async (input: ZodValidationCreateLearningInput) => {
      await runWithToast(createMutation.mutateAsync(input), fallback)
    },
    update: async (input: ZodValidationUpdateLearning) => {
      await runWithToast(updateMutation.mutateAsync(input), fallback)
    },
    remove: async (id: string) => {
      await runWithUndo(removeMutation.mutateAsync({ id }), fallback)
    },
  }
}
