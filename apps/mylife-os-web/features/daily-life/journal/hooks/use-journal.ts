"use client"

import { useMemo } from "react"
import { useT } from "next-i18next/client"
import trpc from "@/lib/trpc/client"
import { runWithToast } from "@/lib/finance/finance-toast"
import { useTrashUndo } from "@/features/settings/trash"
import type { ZodValidationJournalForm } from "@workspace/shared/schema/daily-life"
import { NS } from "../journal.constants"
import type { JournalDto, JournalEntry } from "../journal.types"

const toEntry = (dto: JournalDto): JournalEntry => ({
    id: dto.id,
    mood: dto.mood,
    title: dto.title ?? "",
    content: dto.content,
    high: dto.highlights ?? "",
    grat: dto.gratitude ?? "",
    less: dto.lessons ?? "",
})

/**
 * The mood of a day, also when it has no entry yet (picked in the mood question).
 * `mood` is undefined while it is loading.
 */
export function useDayMood(date: string, enabled: boolean) {
    const query = trpc.app.dailyLife.journal.getMood.useQuery({ date }, { enabled })
    return { mood: query.data?.mood, loading: query.isLoading }
}

/** The user's recent journal entries, keyed by day ("YYYY-MM-DD"). */
export function useJournal() {
    const { t } = useT(NS)
    const utils = trpc.useUtils()
    const runWithUndo = useTrashUndo()
    const query = trpc.app.dailyLife.journal.list.useQuery()

    const refresh = () => utils.app.dailyLife.journal.invalidate()
    const saveMutation = trpc.app.dailyLife.journal.save.useMutation({ onSuccess: refresh })
    const removeMutation = trpc.app.dailyLife.journal.remove.useMutation({ onSuccess: refresh })

    const entries = useMemo<Record<string, JournalEntry>>(
        () => Object.fromEntries((query.data ?? []).map((dto) => [dto.date, toEntry(dto)])),
        [query.data]
    )

    const fallback = t("journal.errorSave")

    return {
        entries,
        loading: query.isLoading,
        error: query.isError,
        save: async (date: string, values: ZodValidationJournalForm) => {
            await runWithToast(saveMutation.mutateAsync({ date, ...values }), fallback)
        },
        remove: async (date: string) => {
            await runWithUndo(removeMutation.mutateAsync({ date }), fallback)
        },
    }
}
