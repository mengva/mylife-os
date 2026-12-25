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
    JOURNAL_SECTION_MAX_LENGTH,
    JOURNAL_TITLE_MAX_LENGTH,
    type ZodValidationJournalForm,
} from "@workspace/shared/schema/daily-life"
import { useAppLocale } from "@/lib/i18n/use-app-locale"
import { createDateFormat } from "@/lib/i18n/intl-format"
import { NS } from "../journal.constants"
import type { JournalEntry, MoodType } from "../journal.types"
import { countWords } from "../journal.utils"
import { EmojiPickerBox } from "./emoji-picker-box"
import { JournalEmojiButton } from "./journal-emoji-button"
import { MoodKey, parseDate } from "../data/mood-catalog"
import { RequiredMark } from "@/components/common/required-mark"

interface JournalEditorCardProps {
    lang?: "lo" | "en"
    locale: string
    selectedDate: string
    entry: JournalEntry | null
    /** The saved mood of the day, which can exist without an entry; undefined when not known (yet). */
    dayMood?: MoodType | null
    /** Saving waits for the mood: saving without it would remove it. */
    moodLoading?: boolean
    /** A day after today: nothing can be written or saved for it yet. */
    isFutureDate?: boolean
    onSave: (values: ZodValidationJournalForm) => Promise<void>
    onRequestDelete: () => void
}

const FIELD_CLASS =
    "border-[var(--p-line)] bg-[var(--p-tint)] text-sm text-[var(--p-ink)] placeholder:text-[var(--p-muted)] focus-visible:border-[var(--p-brand)] focus-visible:ring-[var(--p-brand)]/25 dark:bg-[var(--p-tint)]"

const toFormValues = (entry: JournalEntry | null, dayMood?: MoodType | null): ZodValidationJournalForm => ({
    title: entry?.title ?? "",
    content: entry?.content ?? "",
    highlights: entry?.high ?? "",
    gratitude: entry?.grat ?? "",
    lessons: entry?.less ?? "",
    mood: dayMood !== undefined ? dayMood : (entry?.mood ?? null),
})

export function JournalEditorCard({
    lang = "lo",
    locale,
    selectedDate,
    entry,
    dayMood,
    moodLoading = false,
    isFutureDate = false,
    onSave,
    onRequestDelete,
}: JournalEditorCardProps) {
    const { t, i18n } = useT(NS)
    const appLocale = useAppLocale()
    const activeLang: "lo" | "en" =
        i18n.language?.startsWith("lo") || i18n.language?.startsWith("en")
            ? (i18n.language.slice(0, 2) as "lo" | "en")
            : lang

    // The day just saved: the "Saved" notice shows only while that day is open.
    const [savedFor, setSavedFor] = useState<string | null>(null)
    const savedNotice = savedFor === selectedDate

    const form = useForm<ZodValidationJournalForm>({
        resolver: zodResolver(getDailyLifeJournalValidation(appLocale).zodValidationJournalForm),
        defaultValues: toFormValues(entry, dayMood),
    })
    const { isSubmitting: isLoading, isDirty, dirtyFields } = form.formState
    const isMoodDirty = Boolean(dirtyFields.mood)
    const content = useWatch({ control: form.control, name: "content" })

    // Load the day's entry (also after a save, when the list is refetched).
    const loadedKey = useRef<string | null>(null)
    useEffect(() => {
        const values = toFormValues(entry, dayMood)
        const key = `${selectedDate}:${entry?.id ?? ""}`
        if (loadedKey.current === key && isDirty) {
            // The user is writing: keep the text, only take over a mood picked in the mood question.
            if (!isMoodDirty) form.resetField("mood", { defaultValue: values.mood })
            return
        }
        loadedKey.current = key
        form.reset(values)
    }, [selectedDate, entry, dayMood, isDirty, isMoodDirty, form])

    const onSubmit = async (values: ZodValidationJournalForm) => {
        if (isFutureDate) return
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

    const edDateLabel = useMemo(() => {
        const d = selectedDate ? parseDate(selectedDate) : new Date();
        if (!d) return;
        return createDateFormat(locale, {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
        }).format(d)
    }, [selectedDate, locale])

    return (
        <section className="rounded-[18px] bg-[var(--p-surface)] p-5 text-[var(--p-ink)]">
            <div className="mb-5 flex flex-wrap items-start justify-between gap-2">
                <div>
                    <h2 className="font-display text-lg font-bold">{edDateLabel}</h2>
                    {isFutureDate ? (
                        <p role="status" className="flex items-center gap-1.5 text-sm text-[var(--p-muted)]">
                            <CalendarX2 className="size-4 shrink-0 text-[var(--p-sun)]" aria-hidden="true" />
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
                        name="mood"
                        render={({ field }) => (
                            <FormItem className="mb-5 space-y-1.5">
                                <FormLabel className="block text-sm font-medium">{t("journal.mood")}</FormLabel>
                                <EmojiPickerBox
                                    lang={activeLang}
                                    value={(field.value as MoodKey | null) ?? null}
                                    onChange={(m) => field.onChange(field.value === m ? null : m)}
                                />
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
                                            lang={activeLang}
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
                                            lang={activeLang}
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
                                            lang={activeLang}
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
                                                lang={activeLang}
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
                                                lang={activeLang}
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
                                className="flex items-center gap-1.5 font-medium text-[var(--p-brand)]"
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
                            className="border-[var(--p-expense)]/30 bg-[var(--p-expense)]/10 text-[var(--p-expense)] hover:bg-[var(--p-expense)]/20 focus-visible:border-[var(--p-expense)] focus-visible:ring-[var(--p-expense)]/25 dark:bg-[var(--p-expense)]/15 dark:hover:bg-[var(--p-expense)]/25"
                        >
                            <Trash2 className="mr-2 size-4" />
                            <span>{t("journal.del")}</span>
                        </Button>
                        <Button
                            type="submit"
                            disabled={isLoading || isFutureDate || moodLoading}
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
