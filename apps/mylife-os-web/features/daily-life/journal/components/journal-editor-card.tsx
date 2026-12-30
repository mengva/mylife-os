"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { CalendarX2, Check, CheckCircle2, Loader2, Trash2 } from "lucide-react"
import { useT } from "next-i18next/client"
import { Button } from "@workspace/ui/components/button"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@workspace/ui/components/form"
import { Input } from "@workspace/ui/components/input"
import { Textarea } from "@workspace/ui/components/textarea"
import {
    getDailyLifeJournalValidation,
    JOURNAL_CONTENT_MAX_LENGTH,
    JOURNAL_MOODS_MAX,
    JOURNAL_SECTION_MAX_LENGTH,
    JOURNAL_TITLE_MAX_LENGTH,
    type ZodValidationJournalForm,
} from "@workspace/shared/schema/daily-life"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { formatDayHeading } from "@/lib/dates/dates"
import { NS } from "../journal.constants"
import type { JournalEntry, MoodType } from "../journal.types"
import { countWords, toggleMood } from "../journal.utils"
import { EmojiPickerBox } from "./emoji-picker-box"
import { JournalEmojiButton } from "./journal-emoji-button"
import { RequiredMark } from "@/components/common/required-mark"

interface JournalEditorCardProps {
    selectedDate: string
    entry: JournalEntry | null
    /** The saved moods of the day, which can exist without an entry; undefined when not known (yet). */
    dayMoods?: MoodType[]
    /** False while it is not sure what the day has: saving would replace it. */
    canSave: boolean
    /** A day after today: nothing can be written or saved for it yet. */
    isFutureDate?: boolean
    onSave: (values: ZodValidationJournalForm) => Promise<void>
    onRequestDelete: () => void
    /** Tells whether the form holds something that is not saved. */
    onDirtyChange: (dirty: boolean) => void
}

const FIELD_CLASS =
    "border-[var(--p-line)] bg-[var(--p-tint)] text-sm text-[var(--p-ink)] placeholder:text-[var(--p-muted)] focus-visible:border-[var(--p-brand)] focus-visible:ring-[var(--p-brand)]/25 dark:bg-[var(--p-tint)]"

const toFormValues = (entry: JournalEntry | null, dayMoods?: MoodType[]): ZodValidationJournalForm => ({
    title: entry?.title ?? "",
    content: entry?.content ?? "",
    highlights: entry?.high ?? "",
    gratitude: entry?.grat ?? "",
    lessons: entry?.less ?? "",
    moods: dayMoods ?? entry?.moods ?? [],
})

export function JournalEditorCard({
    selectedDate,
    entry,
    dayMoods,
    canSave,
    isFutureDate = false,
    onSave,
    onRequestDelete,
    onDirtyChange,
}: JournalEditorCardProps) {
    const { t } = useT(NS)
    const appLocale = useAppLocale()

    // The day just saved: the "Saved" notice shows only while that day is open.
    const [savedFor, setSavedFor] = useState<string | null>(null)
    const savedNotice = savedFor === selectedDate

    const form = useForm<ZodValidationJournalForm>({
        resolver: zodResolver(getDailyLifeJournalValidation(appLocale).zodValidationJournalForm),
        defaultValues: toFormValues(entry, dayMoods),
    })
    const { isSubmitting: isLoading, isDirty, dirtyFields } = form.formState
    // For a list this is `true` or one value per item.
    const isMoodDirty = [dirtyFields.moods].flat().some(Boolean)
    const content = useWatch({ control: form.control, name: "content" })

    useEffect(() => {
        onDirtyChange(isDirty)
        return () => onDirtyChange(false)
    }, [isDirty, onDirtyChange])

    // Load the day's entry (also after a save, when the list is refetched).
    const loadedKey = useRef<string | null>(null)
    useEffect(() => {
        const values = toFormValues(entry, dayMoods)
        const key = `${selectedDate}:${entry?.id ?? ""}`
        if (loadedKey.current === key && isDirty) {
            // The user is writing: keep the text, only take over a mood picked in the mood question.
            if (!isMoodDirty) form.resetField("moods", { defaultValue: values.moods })
            return
        }
        loadedKey.current = key
        form.reset(values)
    }, [selectedDate, entry, dayMoods, isDirty, isMoodDirty, form])

    const onSubmit = async (values: ZodValidationJournalForm) => {
        if (isFutureDate || !canSave) return
        const written = JSON.stringify(form.getValues())
        try {
            await onSave(values)
            // What was written is saved now, so newer data may replace it. When the form holds
            // something else by now (another day was opened), leave it alone.
            if (JSON.stringify(form.getValues()) === written) form.reset(values)
            setSavedFor(selectedDate)
            window.setTimeout(() => setSavedFor(null), 2200)
        } catch {
            // The error toast is already shown; keep what the user wrote.
        }
    }

    const wordCount = useMemo(() => countWords(content ?? ""), [content])

    return (
        <section className="rounded-[18px] bg-[var(--p-surface)] p-5 text-[var(--p-ink)]">
            <div className="mb-5 flex flex-wrap items-start justify-between gap-2">
                <div>
                    <h2 className="font-display text-lg font-bold">{formatDayHeading(selectedDate, appLocale)}</h2>
                    {isFutureDate ? (
                        <p role="status" className="flex items-center gap-1.5 text-sm text-[var(--p-muted)]">
                            <CalendarX2 className="size-4 shrink-0 text-[var(--p-sun-text)]" aria-hidden="true" />
                            <span>{t("journal.futureLocked")}</span>
                        </p>
                    ) : (
                        <p className="text-sm text-[var(--p-muted)]">
                            {entry ? t("journal.hasEntry") : t("journal.newEntry")}
                        </p>
                    )}
                </div>
            </div>

            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
                    {/* A disabled fieldset turns off every field and the mood picker for a future day. */}
                    <fieldset disabled={isFutureDate} className="m-0 min-w-0 border-0 p-0 disabled:opacity-60">
                    <FormField
                        control={form.control}
                        name="moods"
                        render={({ field }) => (
                            <FormItem className="mb-5 space-y-1.5">
                                <FormLabel className="block text-sm font-medium">{t("journal.mood")}</FormLabel>
                                <EmojiPickerBox
                                    lang={appLocale}
                                    value={field.value}
                                    isFull={field.value.length >= JOURNAL_MOODS_MAX}
                                    onChange={(m) => field.onChange(toggleMood(field.value, m, JOURNAL_MOODS_MAX))}
                                />
                                {field.value.length >= JOURNAL_MOODS_MAX && (
                                    <p role="status" className="text-xs text-[var(--p-muted)]">
                                        {t("journal.moodFull", { max: JOURNAL_MOODS_MAX })}
                                    </p>
                                )}
                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <div className="space-y-3">
                        <FormField
                            control={form.control}
                            name="title"
                            render={({ field }) => (
                                <FormItem className="space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                        <FormLabel>{t("journal.title")}</FormLabel>
                                        <JournalEmojiButton
                                            lang={appLocale}
                                            label={t("journal.title")}
                                            value={field.value ?? ""}
                                            maxLength={JOURNAL_TITLE_MAX_LENGTH}
                                            disabled={isLoading || isFutureDate}
                                            onChange={field.onChange}
                                        />
                                    </div>
                                    <FormControl>
                                        <Input
                                            {...field}
                                            value={field.value ?? ""}
                                            disabled={isLoading}
                                            className={`h-10 ${FIELD_CLASS}`}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="content"
                            render={({ field }) => (
                                <FormItem className="space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                        <FormLabel className="gap-0">
                                            {t("journal.content")}
                                            <RequiredMark />
                                        </FormLabel>
                                        <JournalEmojiButton
                                            lang={appLocale}
                                            label={t("journal.content")}
                                            value={field.value ?? ""}
                                            maxLength={JOURNAL_CONTENT_MAX_LENGTH}
                                            disabled={isLoading || isFutureDate}
                                            onChange={field.onChange}
                                        />
                                    </div>
                                    <FormControl>
                                        <Textarea
                                            {...field}
                                            disabled={isLoading}
                                            className={`h-10 min-h-[120px] ${FIELD_CLASS}`}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="highlights"
                            render={({ field }) => (
                                <FormItem className="space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                        <FormLabel>{t("journal.high")}</FormLabel>
                                        <JournalEmojiButton
                                            lang={appLocale}
                                            label={t("journal.high")}
                                            value={field.value ?? ""}
                                            maxLength={JOURNAL_SECTION_MAX_LENGTH}
                                            disabled={isLoading || isFutureDate}
                                            onChange={field.onChange}
                                        />
                                    </div>
                                    <FormControl>
                                        <Textarea
                                            {...field}
                                            value={field.value ?? ""}
                                            disabled={isLoading}
                                            className={`h-10 min-h-[84px] ${FIELD_CLASS}`}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <div className="grid gap-3 sm:grid-cols-2">
                            <FormField
                                control={form.control}
                                name="gratitude"
                                render={({ field }) => (
                                    <FormItem className="space-y-2">
                                        <div className="flex items-center justify-between gap-2">
                                            <FormLabel>{t("journal.grat")}</FormLabel>
                                            <JournalEmojiButton
                                                lang={appLocale}
                                                label={t("journal.grat")}
                                                value={field.value ?? ""}
                                                maxLength={JOURNAL_SECTION_MAX_LENGTH}
                                                disabled={isLoading || isFutureDate}
                                                onChange={field.onChange}
                                            />
                                        </div>
                                        <FormControl>
                                            <Textarea
                                                {...field}
                                                value={field.value ?? ""}
                                                disabled={isLoading}
                                                className={`h-10 min-h-[84px] ${FIELD_CLASS}`}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="lessons"
                                render={({ field }) => (
                                    <FormItem className="space-y-2">
                                        <div className="flex items-center justify-between gap-2">
                                            <FormLabel>{t("journal.less")}</FormLabel>
                                            <JournalEmojiButton
                                                lang={appLocale}
                                                label={t("journal.less")}
                                                value={field.value ?? ""}
                                                maxLength={JOURNAL_SECTION_MAX_LENGTH}
                                                disabled={isLoading || isFutureDate}
                                                onChange={field.onChange}
                                            />
                                        </div>
                                        <FormControl>
                                            <Textarea
                                                {...field}
                                                value={field.value ?? ""}
                                                disabled={isLoading}
                                                className={`h-10 min-h-[84px] ${FIELD_CLASS}`}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                    </div>
                    </fieldset>

                    <div className="flex flex-wrap items-center gap-3 pt-5">
                        <span className="ml-auto text-xs text-[var(--p-muted)]">
                            {wordCount} {t("journal.words")}
                        </span>
                        {savedNotice && (
                            <span
                                role="status"
                                className="flex items-center gap-1.5 font-medium text-[var(--p-brand-text)]"
                            >
                                <CheckCircle2 className="size-4" />
                                <span>{t("journal.saved")}</span>
                            </span>
                        )}
                        <Button
                            type="button"
                            variant="destructive"
                            disabled={!entry || isLoading}
                            onClick={onRequestDelete}
                            className="border-[var(--p-expense)]/30 bg-[var(--p-expense)]/10 text-[var(--p-expense-text)] hover:bg-[var(--p-expense)]/20 focus-visible:border-[var(--p-expense)] focus-visible:ring-[var(--p-expense)]/25 dark:bg-[var(--p-expense)]/15 dark:hover:bg-[var(--p-expense)]/25"
                        >
                            <Trash2 className="mr-2 size-4" />
                            <span>{t("journal.del")}</span>
                        </Button>
                        <Button
                            type="submit"
                            disabled={isLoading || isFutureDate || !canSave}
                            className="bg-[var(--p-brand)] text-[var(--p-brand-foreground)] hover:opacity-90 focus-visible:border-[var(--p-brand)] focus-visible:ring-[var(--p-brand)]/30"
                        >
                            {isLoading ? (
                                <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
                            ) : (
                                <Check className="mr-2 size-4" />
                            )}
                            <span>{t("journal.save")}</span>
                        </Button>
                    </div>
                </form>
            </Form>
        </section>
    )
}
