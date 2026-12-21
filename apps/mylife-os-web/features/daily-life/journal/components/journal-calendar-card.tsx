"use client";

import React, { useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@workspace/ui/components/button";
import { JournalEntry } from "../journal.types";
import { EMO_MAP } from "../data/mood-items";
import { formatDate, pad, parseDate } from "../data/mood-catalog";

interface JournalCalendarCardProps {
    locale: string;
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
    const calendarData = useMemo(() => {
        const first = parseDate(`${viewMonth}-01`);
        if (!first) return;
        const lead = (first.getDay() + 6) % 7;
        const daysInMonth = new Date(
            first.getFullYear(),
            first.getMonth() + 1,
            0
        ).getDate();

        const mon = parseDate("2026-11-23");
        if (!mon) return;
        const weekdays = Array.from({ length: 7 }, (_, i) => {
            const d = new Date(mon);
            d.setDate(23 + i);
            return formatDate(locale, d, { weekday: "short" });
        });

        const cells: { key: string; day: number; moodEmoji: string }[] = [];
        for (let n = 1; n <= daysInMonth; n++) {
            const key = `${viewMonth}-${pad(n)}`;
            const entry = entries[key];
            cells.push({
                key,
                day: n,
                moodEmoji: entry ? EMO_MAP[entry.mood as keyof typeof EMO_MAP] : "",
            });
        }

        return {
            monthLabel: formatDate(locale, first, {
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
                    aria-label="Previous month"
                    onClick={() => onShiftMonth(-1)}
                    className="size-10 rounded-[12px] border-[var(--p-line)] bg-[var(--p-surface)] text-[var(--p-ink)] hover:bg-[var(--p-soft)] focus-visible:border-[var(--p-brand)] focus-visible:ring-[var(--p-brand)]/25 dark:border-[var(--p-line)] dark:bg-[var(--p-surface)] dark:hover:bg-[var(--p-soft)]"
                >
                    <ChevronLeft className="size-[18px]" />
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Next month"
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
                            </em>
                        </button>
                    );
                })}
            </div>
        </section>
    );
}
