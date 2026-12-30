"use client";

import React, { useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useT } from "next-i18next/client";
import { Button } from "@workspace/ui/components/button";
import { JournalEntry } from "../journal.types";
import { EMO_MAP } from "../data/mood-items";
import { NS } from "../journal.constants";
import type { Locale } from "@workspace/shared/locale/common";
import { addDays, formatDayParts, startOfWeek } from "@/lib/dates/dates";

interface JournalCalendarCardProps {
    locale: Locale;
    viewMonth: string;
    selectedDate: string;
    entries: Record<string, JournalEntry>;
    today: string;
    onSelectDate: (key: string) => void;
    onShiftMonth: (delta: number) => void;
}

export function JournalCalendarCard({
    locale,
    viewMonth,
    selectedDate,
    entries,
    today,
    onSelectDate,
    onShiftMonth,
}: JournalCalendarCardProps) {
    const { t } = useT(NS);
    const calendarData = useMemo(() => {
        const first = `${viewMonth}-01`;
        const weekStart = startOfWeek(first);
        const week = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
        const lead = week.indexOf(first);
        const weekdays = week.map((day) => formatDayParts(day, locale, { weekday: "short" }));

        const cells: { key: string; day: number; moodEmoji: string; moreMoods: number }[] = [];
        for (let key = first, n = 1; key.startsWith(viewMonth); key = addDays(first, n), n++) {
            const [mainMood, ...otherMoods] = entries[key]?.moods ?? [];
            cells.push({
                key,
                day: n,
                moodEmoji: mainMood ? EMO_MAP[mainMood] : "",
                moreMoods: otherMoods.length,
            });
        }

        return {
            monthLabel: formatDayParts(first, locale, {
                month: "long",
                year: "numeric",
            }),
            lead,
            weekdays,
            cells,
        };
    }, [viewMonth, entries, locale]);

    return (
        <section className="rounded-[18px] border border-[var(--p-line)] bg-[var(--p-surface)] p-5 text-[var(--p-ink)]">
            <div className="mb-3 flex items-center gap-2">
                <b className="mr-auto text-[16px] font-semibold">
                    {calendarData && calendarData.monthLabel}
                </b>
                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={t("journal.previousMonth")}
                    onClick={() => onShiftMonth(-1)}
                    className="size-10 rounded-[12px] border-[var(--p-line)] bg-[var(--p-surface)] text-[var(--p-ink)] hover:bg-[var(--p-soft)] focus-visible:border-[var(--p-brand)] focus-visible:ring-[var(--p-brand)]/25 dark:border-[var(--p-line)] dark:bg-[var(--p-surface)] dark:hover:bg-[var(--p-soft)]"
                >
                    <ChevronLeft className="size-[18px]" />
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={t("journal.nextMonth")}
                    onClick={() => onShiftMonth(1)}
                    className="size-10 rounded-[12px] border-[var(--p-line)] bg-[var(--p-surface)] text-[var(--p-ink)] hover:bg-[var(--p-soft)] focus-visible:border-[var(--p-brand)] focus-visible:ring-[var(--p-brand)]/25 dark:border-[var(--p-line)] dark:bg-[var(--p-surface)] dark:hover:bg-[var(--p-soft)]"
                >
                    <ChevronRight className="size-[18px]" />
                </Button>
            </div>

            <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[12px] text-[var(--p-muted)]">
                {calendarData && calendarData.weekdays.map((w, idx) => (
                    <span key={idx}>{w}</span>
                ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
                {Array.from({ length: calendarData ? calendarData.lead : 0 }, (_, idx) => (
                    <span key={`empty-${idx}`} />
                ))}
                {calendarData && calendarData.cells.map((cell) => {
                    const isToday = cell.key === today;
                    const isSelected = cell.key === selectedDate;
                    return (
                        <button
                            key={cell.key}
                            type="button"
                            onClick={() => onSelectDate(cell.key)}
                            className={[
                                "flex aspect-square cursor-pointer flex-col items-center justify-center rounded-[10px] leading-[1.1] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--p-brand)]",
                                isSelected
                                    ? "bg-[var(--p-brand)] text-[var(--p-brand-foreground)]"
                                    : "bg-[var(--p-tint)] hover:bg-[var(--p-soft)]",
                                isToday ? "outline-2 -outline-offset-2 outline-[var(--p-sun)]" : "",
                            ].join(" ")}
                        >
                            <small className="text-[13px]">{cell.day}</small>
                            <em className="flex h-4 items-center not-italic text-[13px]">
                                {cell.moodEmoji}
                                {cell.moreMoods > 0 && <span className="text-[10px]">+{cell.moreMoods}</span>}
                            </em>
                        </button>
                    );
                })}
            </div>
        </section>
    );
}
