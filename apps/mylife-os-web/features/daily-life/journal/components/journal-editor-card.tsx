"use client"

import React, { useCallback, useEffect, useMemo, useState } from "react"
import { Check, CheckCircle2, Trash2 } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import { Textarea } from "@workspace/ui/components/textarea"
import { NS } from "../journal.constants"
import { JournalEntry, MoodType } from "../journal.types"
import { EmojiPickerBox } from "./emoji-picker-box"
import { MoodKey, parseDate } from "../data/mood-catalog"

interface JournalEditorCardProps {
    lang?: "lo" | "en"
    locale: string
    selectedDate: string
    entry: JournalEntry | null
    onSave: (entry: JournalEntry) => void
    onRequestDelete: () => void
}

export function JournalEditorCard({
    lang = "lo",
    locale,
    selectedDate,
    entry,
    onSave,
    onRequestDelete,
}: JournalEditorCardProps) {
    const { t, i18n } = useT(NS)
    const activeLang: "lo" | "en" =
        i18n.language?.startsWith("lo") || i18n.language?.startsWith("en")
            ? (i18n.language.slice(0, 2) as "lo" | "en")
            : lang

    const [title, setTitle] = useState<string>(entry?.title ?? "")
    const [content, setContent] = useState<string>(entry?.content ?? "")
    const [high, setHigh] = useState<string>(entry?.high ?? "")
    const [grat, setGrat] = useState<string>(entry?.grat ?? "")
    const [less, setLess] = useState<string>(entry?.less ?? "")
    const [draftMood, setDraftMood] = useState<MoodKey | null>(
        (entry?.mood as MoodKey | undefined) ?? null
    )
    const [savedNotice, setSavedNotice] = useState<boolean>(false)

    useEffect(() => {
        setTitle(entry?.title ?? "")
        setContent(entry?.content ?? "")
        setHigh(entry?.high ?? "")
        setGrat(entry?.grat ?? "")
        setLess(entry?.less ?? "")
        setDraftMood((entry?.mood as MoodKey | undefined) ?? null)
        setSavedNotice(false)
    }, [selectedDate, entry])

    const pickMood = useCallback((m: MoodKey) => {
        setDraftMood((prev) => (prev === m ? null : m))
    }, [])

    const handleSave = useCallback(() => {
        const tVal = title.trim()
        const cVal = content.trim()
        if (!tVal && !cVal) return
        const next: JournalEntry = {
            mood: (draftMood ?? "NEUTRAL") as MoodType,
            title: tVal,
            content: cVal,
            high: high.trim(),
            grat: grat.trim(),
            less: less.trim(),
        }
        onSave(next)
        setSavedNotice(true)
        window.setTimeout(() => setSavedNotice(false), 2200)
    }, [draftMood, title, content, high, grat, less, onSave])

    const wordCount = useMemo(() => {
        const trimmed = content.trim()
        return trimmed ? trimmed.split(/\s+/).filter(Boolean).length : 0
    }, [content])

    const edDateLabel = useMemo(() => {
        const d = selectedDate ? parseDate(selectedDate) : new Date();
        if (!d) return;
        return d.toLocaleDateString(locale, {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
        })
    }, [selectedDate, locale])

    return (
        <section className="rounded-[18px] bg-[var(--p-surface)] p-5 text-[var(--p-ink)]">
            <div className="mb-5 flex flex-wrap items-start justify-between gap-2">
                <div>
                    <h2 className="font-display text-lg font-bold">{edDateLabel}</h2>
                    <p className="text-sm text-[var(--p-muted)]">
                        {entry ? t("journal.hasEntry") : t("journal.newEntry")}
                    </p>
                </div>
            </div>

            <div className="mb-5">
                <Label className="mb-1.5 block text-sm font-medium">
                    {t("journal.mood")}
                </Label>
                <EmojiPickerBox
                    lang={activeLang}
                    value={draftMood}
                    onChange={pickMood}
                />
            </div>

            <div className="space-y-3">
                <div className="space-y-2">
                    <Label htmlFor="f-title">{t("journal.title")}</Label>
                    <Input
                        id="f-title"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="h-10 border-[var(--p-line)] bg-[var(--p-tint)] text-sm text-[var(--p-ink)] placeholder:text-[var(--p-muted)] focus-visible:border-[var(--p-brand)] focus-visible:ring-[var(--p-brand)]/25 dark:bg-[var(--p-tint)]"
                    />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="f-content">{t("journal.content")}</Label>
                    <Textarea
                        id="f-content"
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        className="h-10 min-h-[120px] border-[var(--p-line)] bg-[var(--p-tint)] text-sm text-[var(--p-ink)] placeholder:text-[var(--p-muted)] focus-visible:border-[var(--p-brand)] focus-visible:ring-[var(--p-brand)]/25 dark:bg-[var(--p-tint)]"
                    />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="f-high">{t("journal.high")}</Label>
                    <Textarea
                        id="f-high"
                        value={high}
                        onChange={(e) => setHigh(e.target.value)}
                        className="h-10 min-h-[84px] border-[var(--p-line)] bg-[var(--p-tint)] text-sm text-[var(--p-ink)] placeholder:text-[var(--p-muted)] focus-visible:border-[var(--p-brand)] focus-visible:ring-[var(--p-brand)]/25 dark:bg-[var(--p-tint)]"
                    />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-2">
                        <Label htmlFor="f-grat">{t("journal.grat")}</Label>
                        <Textarea
                            id="f-grat"
                            value={grat}
                            onChange={(e) => setGrat(e.target.value)}
                            className="h-10 min-h-[84px] border-[var(--p-line)] bg-[var(--p-tint)] text-sm text-[var(--p-ink)] placeholder:text-[var(--p-muted)] focus-visible:border-[var(--p-brand)] focus-visible:ring-[var(--p-brand)]/25 dark:bg-[var(--p-tint)]"
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="f-less">{t("journal.less")}</Label>
                        <Textarea
                            id="f-less"
                            value={less}
                            onChange={(e) => setLess(e.target.value)}
                            className="h-10 min-h-[84px] border-[var(--p-line)] bg-[var(--p-tint)] text-sm text-[var(--p-ink)] placeholder:text-[var(--p-muted)] focus-visible:border-[var(--p-brand)] focus-visible:ring-[var(--p-brand)]/25 dark:bg-[var(--p-tint)]"
                        />
                    </div>
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-5">
                <span className="ml-auto text-xs text-[var(--p-muted)]">
                    {wordCount} {t("journal.words")}
                </span>
                {savedNotice && (
                    <span
                        role="status"
                        className="flex items-center gap-1.5 font-medium text-[var(--p-brand)]"
                    >
                        <CheckCircle2 className="size-4" />
                        <span>{t("journal.saved")}</span>
                    </span>
                )}
                <Button
                    variant="destructive"
                    disabled={!entry}
                    onClick={onRequestDelete}
                    className="border-[var(--p-expense)]/30 bg-[var(--p-expense)]/10 text-[var(--p-expense)] hover:bg-[var(--p-expense)]/20 focus-visible:border-[var(--p-expense)] focus-visible:ring-[var(--p-expense)]/25 dark:bg-[var(--p-expense)]/15 dark:hover:bg-[var(--p-expense)]/25"
                >
                    <Trash2 className="mr-2 size-4" />
                    {t("journal.del")}
                </Button>
                <Button
                    onClick={handleSave}
                    className="bg-[var(--p-brand)] text-[var(--p-brand-foreground)] hover:opacity-90 focus-visible:border-[var(--p-brand)] focus-visible:ring-[var(--p-brand)]/30"
                >
                    <Check className="mr-2 size-4" />
                    {t("journal.save")}
                </Button>
            </div>
        </section>
    )
}