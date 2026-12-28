"use client"

import { useMemo } from "react"
import { useT } from "next-i18next/client"
import trpc from "@/lib/trpc/client"
import { useRefresh } from "@/lib/trpc/use-refresh"
import { runWithToast } from "@/lib/toast/run-with-toast"
import { useTrashUndo } from "@/features/settings/trash"
import type { ZodValidationJournalForm } from "@workspace/shared/schema/daily-life"
import { NS } from "../journal.constants"
import type { JournalDto, JournalEntry } from "../journal.types"
import { journalDayState } from "../journal.utils"

const toEntry = (dto: JournalDto): JournalEntry => ({
    id: dto.id,
    moods: dto.moods,
    title: dto.title ?? "",
    content: dto.content,
    high: dto.highlights ?? "",
    grat: dto.gratitude ?? "",
    less: dto.lessons ?? "",
})

/**
 * The entry and the moods of the day that is open. The day is asked for by itself: the list has only the
 * newest entries, so a day that is missing there can have one, and saving would replace it.
 * `listed` is the entry from the list, shown until the answer is there.
 */
export function useJournalDay(date: string, enabled: boolean, listed: JournalEntry | undefined) {
    const entryQuery = trpc.app.dailyLife.journal.getByDate.useQuery({ date }, { enabled })
    // A day can have moods without an entry (picked in the mood question).
    const moodQuery = trpc.app.dailyLife.journal.getMood.useQuery({ date }, { enabled })

    const dto = entryQuery.data
    const entry = useMemo(() => {
        if (!enabled) return listed ?? null
        return dto === undefined ? listed : dto && toEntry(dto)
    }, [enabled, dto, listed])
    const mood = moodQuery.data?.mood

    return {
        /** null: the day has no entry; undefined: not known (yet). */
        entry,
        /** undefined while they are not known (yet). */
        moods: moodQuery.data?.moods,
        ...journalDayState({
            entry,
            mood,
            moodLoading: moodQuery.isLoading,
            fetching: entryQuery.isFetching || moodQuery.isFetching,
            failed: entryQuery.isError || moodQuery.isError,
        }),
        refetch: () => {
            void entryQuery.refetch()
            void moodQuery.refetch()
        },
    }
}

/** The user's recent journal entries, keyed by day ("YYYY-MM-DD"). */
export function useJournal() {
    const { t } = useT(NS)
    const utils = trpc.useUtils()
    const runWithUndo = useTrashUndo()
    const query = trpc.app.dailyLife.journal.list.useQuery()

    const { dailyLife: refresh } = useRefresh()
    const saveMutation = trpc.app.dailyLife.journal.save.useMutation({
        onSuccess: ({ data }) => {
            utils.app.dailyLife.journal.getByDate.setData({ date: data.date }, data)
            return refresh()
        },
    })
    const removeMutation = trpc.app.dailyLife.journal.remove.useMutation({
        onSuccess: ({ data }) => {
            utils.app.dailyLife.journal.getByDate.setData({ date: data.date }, null)
            return refresh()
        },
    })

    const entries = useMemo<Record<string, JournalEntry>>(
        () => Object.fromEntries((query.data ?? []).map((dto) => [dto.date, toEntry(dto)])),
        [query.data]
    )

    const fallback = t("journal.errorSave")

    return {
        entries,
        loading: query.isLoading,
        error: query.isError,
        refetch: query.refetch,
        save: async (date: string, values: ZodValidationJournalForm) => {
            await runWithToast(saveMutation.mutateAsync({ date, ...values }), fallback)
        },
        remove: async (date: string) => {
            await runWithUndo(removeMutation.mutateAsync({ date }), fallback)
        },
    }
}
