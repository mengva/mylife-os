"use client"

import React, { useCallback, useMemo, useState } from "react"
import { Plus } from "lucide-react"
import { useT } from "next-i18next/client"
import { NS } from "../journal.constants"
import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import { ConfirmDialog } from "@workspace/ui/components/confirm-dialog"
import { JournalStreakCard } from "./journal-streak-card"
import { JournalCalendarCard } from "./journal-calendar-card"
import { JournalRecentList } from "./journal-recent-list"
import { JournalEditorCard } from "./journal-editor-card"
import type { JournalEntry } from "../journal.types"
import { iso, parseDate } from "../data/mood-catalog"

export default function DailyJournalPage() {
    const { t, i18n } = useT(NS)
    const lang: "lo" | "en" = i18n.language?.startsWith("en") ? "en" : "lo"
    const locale = lang === "lo" ? "lo-LA" : "en-GB"

    const today = useMemo(() => iso(new Date()), [])
    const [selected, setSelected] = useState<string>(today)
    const [month, setMonth] = useState<string>(today.slice(0, 7))
    const [search, setSearch] = useState<string>("")
    const [entries, setEntries] = useState<Record<string, JournalEntry>>({})
    const [confirmOpen, setConfirmOpen] = useState<boolean>(false)

    const entry = entries[selected] ?? null

    const selectDate = useCallback((k: string) => {
        setSelected(k)
        setMonth(k.slice(0, 7))
    }, [])

    const writeToday = useCallback(() => {
        setSelected(today)
        setMonth(today.slice(0, 7))
    }, [today])

    const shiftMonth = useCallback((delta: number) => {
        setMonth(prev => {
            const d = parseDate(`${prev}-01`)
            if (!d) return "";
            d.setMonth(d.getMonth() + delta)
            return iso(d).slice(0, 7)
        })
    }, [])

    const saveEntry = useCallback(
        (next: JournalEntry) => {
            setEntries((prev) => ({ ...prev, [selected]: next }))
        },
        [selected]
    )

    const handleDelete = useCallback(() => {
        setEntries((prev) => {
            const next = { ...prev }
            delete next[selected]
            return next
        })
        setSelected(today)
        setMonth(today.slice(0, 7))
        setConfirmOpen(false)
    }, [selected, today])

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
                    <JournalEditorCard
                        lang={lang}
                        locale={locale}
                        selectedDate={selected}
                        entry={entry}
                        onSave={saveEntry}
                        onRequestDelete={() => setConfirmOpen(true)}
                    />
                </Card>
            </div>

            <ConfirmDialog
                open={confirmOpen}
                onOpenChange={setConfirmOpen}
                title={t("journal.confirm")}
                description={entry?.title || t("journal.untitled")}
                confirmLabel={t("journal.del")}
                cancelLabel={t("journal.cancel")}
                variant="destructive"
                onConfirm={handleDelete}
            />
        </div>
    )
}