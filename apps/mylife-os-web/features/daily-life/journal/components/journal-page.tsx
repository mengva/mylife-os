"use client"

import React, { useCallback, useEffect, useMemo, useState } from "react"
import { Plus } from "lucide-react"
import { useT } from "next-i18next/client"
import { addDays, todayDateOnly } from "@/lib/dates/dates"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { NS } from "../journal.constants"
import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import { ConfirmDialog } from "@workspace/ui/components/confirm-dialog"
import { JournalStreakCard } from "./journal-streak-card"
import { JournalCalendarCard } from "./journal-calendar-card"
import { JournalRecentList } from "./journal-recent-list"
import { JournalEditorCard } from "./journal-editor-card"
import { LoadError } from "@/components/common/load-error"
import { Loading } from "@/components/common/loading"
import type { ZodValidationJournalForm } from "@workspace/shared/schema/daily-life"
import { useJournal, useJournalDay } from "../hooks/use-journal"

export default function DailyJournalPage() {
    const { t } = useT(NS)
    const locale = useAppLocale()

    const today = useMemo(() => todayDateOnly(), [])
    const [selected, setSelected] = useState<string>(today)
    const [month, setMonth] = useState<string>(today.slice(0, 7))
    const [search, setSearch] = useState<string>("")
    const { entries, loading, error, refetch, save, remove } = useJournal()
    const [confirmOpen, setConfirmOpen] = useState<boolean>(false)

    // "YYYY-MM-DD" strings compare in date order. A future day cannot have an entry yet.
    const isFutureDate = selected > today
    const day = useJournalDay(selected, !isFutureDate, entries[selected])
    const entry = day.entry

    const [dirty, setDirty] = useState<boolean>(false)
    /** The day to open when the user agrees to lose what is not saved. */
    const [leaveFor, setLeaveFor] = useState<string | null>(null)

    const openDay = useCallback((k: string) => {
        setSelected(k)
        setMonth(k.slice(0, 7))
    }, [])

    const selectDate = useCallback((k: string) => {
        if (dirty && k !== selected) setLeaveFor(k)
        else openDay(k)
    }, [dirty, selected, openDay])

    const writeToday = useCallback(() => selectDate(today), [selectDate, today])

    // Closing or reloading the tab: the browser asks with its own text.
    useEffect(() => {
        if (!dirty) return
        const ask = (event: BeforeUnloadEvent) => event.preventDefault()
        window.addEventListener("beforeunload", ask)
        return () => window.removeEventListener("beforeunload", ask)
    }, [dirty])

    const retry = () => {
        void refetch()
        if (!isFutureDate) day.refetch()
    }

    const shiftMonth = useCallback((delta: number) => {
        // One day before, or 31 days after, the 1st is always in the month next to it.
        setMonth(prev => addDays(`${prev}-01`, delta < 0 ? -1 : 31).slice(0, 7))
    }, [])

    const saveEntry = useCallback(
        async (values: ZodValidationJournalForm) => {
            if (selected > today) return
            await save(selected, values)
        },
        [save, selected, today]
    )

    const handleDelete = useCallback(async () => {
        try {
            await remove(selected)
            openDay(today)
        } catch {
            // The error toast is already shown.
        } finally {
            setConfirmOpen(false)
        }
    }, [remove, selected, today, openDay])

    return (
        <div className="font-body space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="font-display text-xl font-bold tracking-tight text-[var(--p-ink)]">
                        {t("journal.h1")}
                    </h1>
                    <p className="text-sm text-[var(--p-muted)]">{t("journal.sub")}</p>
                </div>
                <Button
                    type="button"
                    onClick={writeToday}
                    className="bg-[var(--p-brand)] text-[var(--p-brand-foreground)] hover:opacity-90 focus-visible:border-[var(--p-brand)] focus-visible:ring-[var(--p-brand)]/30"
                >
                    <Plus className="mr-2 size-4" />
                    {t("journal.today")}
                </Button>
            </div>

            {error && <LoadError message={t("journal.errorLoad")} onRetry={retry} />}

            {loading ? (
                <Loading />
            ) : (
            <div className="grid gap-5 lg:grid-cols-[340px_1fr] lg:items-start">
                <div className="space-y-4">
                    <JournalStreakCard entries={entries} today={today} />
                    <JournalCalendarCard
                        locale={locale}
                        viewMonth={month}
                        selectedDate={selected}
                        entries={entries}
                        today={today}
                        onSelectDate={selectDate}
                        onShiftMonth={shiftMonth}
                    />
                    <JournalRecentList
                        locale={locale}
                        query={search}
                        selectedDate={selected}
                        entries={entries}
                        onQueryChange={setSearch}
                        onSelectDate={selectDate}
                    />
                </div>

                <Card className="border-[var(--p-line)] bg-[var(--p-surface)] text-[var(--p-ink)]">
                    {day.failed && (
                        <LoadError message={t("journal.errorLoadDay")} onRetry={retry} className="border-0" />
                    )}
                    {entry !== undefined ? (
                        <JournalEditorCard
                            selectedDate={selected}
                            entry={entry}
                            dayMoods={day.moods}
                            canSave={day.canSave}
                            isFutureDate={isFutureDate}
                            onSave={saveEntry}
                            onRequestDelete={() => setConfirmOpen(true)}
                            onDirtyChange={setDirty}
                        />
                    ) : (
                        !day.failed && <Loading />
                    )}
                </Card>
            </div>
            )}

            <ConfirmDialog
                open={confirmOpen}
                onOpenChange={setConfirmOpen}
                title={t("journal.confirm")}
                description={
                    <>
                        <span className="block font-medium text-foreground">{entry?.title || t("journal.untitled")}</span>
                        <span className="mt-1 block">{t("journal.confirmTrash")}</span>
                    </>
                }
                confirmLabel={t("journal.del")}
                cancelLabel={t("journal.cancel")}
                variant="destructive"
                onConfirm={handleDelete}
            />

            <ConfirmDialog
                open={leaveFor !== null}
                onOpenChange={(open) => !open && setLeaveFor(null)}
                title={t("journal.leave.title")}
                description={t("journal.leave.text")}
                confirmLabel={t("journal.leave.confirm")}
                cancelLabel={t("journal.leave.stay")}
                variant="destructive"
                onConfirm={() => {
                    if (leaveFor) openDay(leaveFor)
                }}
            />
        </div>
    )
}