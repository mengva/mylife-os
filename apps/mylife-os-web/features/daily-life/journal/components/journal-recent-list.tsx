"use client";

import React, { useMemo } from "react";
import { Search } from "lucide-react";
import { useT } from "next-i18next/client";
import { NS } from "../journal.constants";
import { Input } from "@workspace/ui/components/input";
import type { JournalEntry, MoodType } from "../journal.types";
import { EMO_MAP, MOODS } from "../data/mood-items";
import type { Locale } from "@workspace/shared/locale/common";
import { formatDayParts } from "@/lib/dates/dates";

interface JournalRecentListProps {
    locale: Locale;
    query: string;
    selectedDate: string;
    entries: Record<string, JournalEntry>;
    onQueryChange: (val: string) => void;
    onSelectDate: (key: string) => void;
}

const LEGACY_EMOJI_MAP: Record<string, string> = {
    HAPPY: "🙂",
    SAD: "😔",
    VERY_SAD: "😭",
    STRESSED: "😰",
    ANGRY: "🤬",
    TIRED: "😴",
    CONFUSED: "🥴",
    COOL: "😎",
    HUNGRY: "🤤",
    IN_LOVE: "🥰",
    DEAD: "💀",
    CLOWN: "🤡",
};

function getMoodEmoji(mood: MoodType | string | null | undefined): string {
    if (!mood) return "🙂";
    if (mood in EMO_MAP) {
        return EMO_MAP[mood as keyof typeof EMO_MAP];
    }
    const legacy = LEGACY_EMOJI_MAP[mood];
    if (legacy) {
        return legacy;
    }
    return MOODS[0]?.emoji ?? "🙂";
}

export function JournalRecentList({
    locale,
    query,
    selectedDate,
    entries,
    onQueryChange,
    onSelectDate,
}: JournalRecentListProps) {
    const { t } = useT(NS);

    const filteredEntries = useMemo(() => {
        const q = query.trim().toLowerCase();
        return Object.keys(entries)
            .sort()
            .reverse()
            .flatMap((key) => {
                const e = entries[key];
                if (!e) return [];
                if (
                    q &&
                    !`${e.title}${e.content}${e.high}${e.grat}${e.less}`
                        .toLowerCase()
                        .includes(q)
                ) {
                    return [];
                }
                return [{ key, entry: e }];
            });
    }, [entries, query]);

    return (
        <section className="rounded-[18px] border border-[var(--p-line)] bg-[var(--p-surface)] p-5 text-[var(--p-ink)]">
            <h2 className="mb-3 text-[16px] font-semibold">{t("journal.recent")}</h2>
            <div className="relative mb-3">
                <Search className="pointer-events-none absolute left-3 top-[11px] size-4 text-[var(--p-muted)]" />
                <Input
                    value={query}
                    onChange={(e) => onQueryChange(e.target.value)}
                    placeholder={t("journal.search")}
                    aria-label={t("journal.search")}
                    className="h-10 rounded-[12px] border-[var(--p-line)] bg-[var(--p-tint)] pl-[38px] text-[var(--p-ink)] placeholder:text-[var(--p-muted)] focus-visible:border-[var(--p-brand)] focus-visible:ring-[var(--p-brand)]/25 dark:bg-[var(--p-tint)]"
                />
            </div>

            <div className="flex flex-col">
                {filteredEntries.length > 0 ? (
                    filteredEntries.map(({ key, entry }) => {
                        const isSelected = key === selectedDate;
                        const [mainMood, ...otherMoods] = entry.moods;
                        return (
                            <button
                                key={key}
                                type="button"
                                onClick={() => onSelectDate(key)}
                                className={[
                                    "grid w-full cursor-pointer grid-cols-[34px_1fr] gap-2.5 rounded-[12px] p-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--p-brand)]",
                                    isSelected
                                        ? "bg-[var(--p-soft)]"
                                        : "hover:bg-[var(--p-soft)]",
                                ].join(" ")}
                            >
                                <span className="text-[22px] leading-[1.3]">
                                    {getMoodEmoji(mainMood)}
                                </span>
                                <span className="min-w-0">
                                    <span className="flex items-center gap-1.5">
                                        <b className="min-w-0 truncate font-semibold">
                                            {entry.title || t("journal.untitled")}
                                        </b>
                                        {otherMoods.length > 0 && (
                                            <span className="shrink-0 text-[14px] leading-none">
                                                {otherMoods.map(getMoodEmoji).join("")}
                                            </span>
                                        )}
                                    </span>
                                    <small className="block truncate text-[var(--p-muted)]">
                                        {formatDayParts(key, locale, { day: "numeric", month: "short" })} · {entry.content}
                                    </small>
                                </span>
                            </button>
                        );
                    })
                ) : (
                    <div className="py-5 text-center text-[var(--p-muted)]">{t("journal.none")}</div>
                )}
            </div>
        </section>
    );
}