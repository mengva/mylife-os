"use client"

import toast from "react-hot-toast"
import { useT } from "next-i18next/client"
import type { MoodTypeValue } from "@workspace/shared/emoji/mood.constants"
import { getApiErrorMessage } from "@/lib/toast/run-with-toast"
import trpc from "@/lib/trpc/client"
import { NS } from "../greetings.constants"

/** The saved mood of a day ("YYYY-MM-DD"), the same one the journal and the mood report use. */
export function useSaveMood(date: string, asking: boolean) {
  const { t } = useT(NS)
  const utils = trpc.useUtils()
  const query = trpc.app.dailyLife.journal.getMood.useQuery({ date }, { enabled: asking })
  const mutation = trpc.app.dailyLife.journal.saveMood.useMutation({
    onSuccess: async ({ data }) => {
      utils.app.dailyLife.journal.getMood.setData({ date: data.date }, data)
      await Promise.all([utils.app.dailyLife.journal.invalidate(), utils.app.reports.invalidate()])
    },
  })

  return {
    /** True only when the server said that the day has no mood yet. */
    canAsk: query.data?.mood === null && !mutation.isPending,
    /** False when saving failed (the error is shown). */
    save: async (mood: MoodTypeValue): Promise<boolean> => {
      try {
        await mutation.mutateAsync({ date, mood })
        return true
      } catch (error) {
        toast.error(getApiErrorMessage(error, t("mood.errorSave")))
        return false
      }
    },
  }
}
