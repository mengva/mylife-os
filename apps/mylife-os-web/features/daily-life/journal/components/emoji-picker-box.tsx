"use client";

import React, { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { useT } from "next-i18next/client";
import type { Locale } from "@workspace/shared/locale/common";
import { Input } from "@workspace/ui/components/input";
import { cn } from "@workspace/ui/lib/utils";
import {
    EMOJI_CATEGORIES,
    type MoodCategoryKey,
    type MoodKey,
} from "../data/mood-catalog";
import { MOODS } from "../data/mood-items";
import { NS } from "../journal.constants";

interface EmojiPickerBoxProps {
    lang: Locale;
    /** The selected emoji; leave it out when the picker only adds emoji to a text. */
    value?: readonly MoodKey[];
    /** No more emoji can be selected: only the selected ones can still be pressed. */
    isFull?: boolean;
    /** Small emoji without names and frame, for a popover. */
    compact?: boolean;
    onChange: (key: MoodKey) => void;
}

export function EmojiPickerBox({
    lang,
    value,
    isFull = false,
    compact = false,
    onChange,
}: EmojiPickerBoxProps) {
    const { t } = useT(NS);
    const [query, setQuery] = useState("");
    const [category, setCategory] = useState<MoodCategoryKey>("ALL");

    const filteredItems = useMemo(() => {
        const q = query.trim().toLowerCase();

        return MOODS.filter((item) => {
            const matchesCat = category === "ALL" || item.category === category;
            if (!matchesCat) return false;
            if (!q) return true;

            return (
                item.emoji.includes(q) ||
                item.key.toLowerCase().includes(q) ||
                Object.values(item.label).some((label) => label.toLowerCase().includes(q)) ||
                item.keywords.some((kw) => kw.toLowerCase().includes(q))
            );
        });
    }, [query, category]);

    return (
        <div
            className={cn(
                "space-y-3 text-[var(--p-ink)]",
                !compact && "rounded-[16px] border border-[var(--p-line)] bg-[var(--p-surface)] p-3.5"
            )}
        >
            {/* Search input */}
            <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-3 size-4 text-[var(--p-muted)]" />
                <Input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t("journal.emojiSearch")}
                    aria-label={t("journal.emojiSearch")}
                    className="h-10 rounded-[12px] border-[var(--p-line)] bg-[var(--p-tint)] pl-9 pr-8 text-[13px] text-[var(--p-ink)] placeholder:text-[var(--p-muted)] focus-visible:border-[var(--p-brand)] focus-visible:ring-[var(--p-brand)]/25 dark:bg-[var(--p-tint)]"
                />
                {query && (
                    <button
                        type="button"
                        onClick={() => setQuery("")}
                        aria-label={t("journal.emojiClear")}
                        className="absolute right-2.5 top-2.5 cursor-pointer text-[var(--p-muted)] hover:text-[var(--p-ink)]"
                    >
                        <X className="size-4" />
                    </button>
                )}
            </div>

            {/* Category tabs */}
            <div className="flex flex-wrap gap-1.5">
                {EMOJI_CATEGORIES.map((tab) => {
                    const active = category === tab.key;
                    return (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => setCategory(tab.key)}
                            aria-pressed={active}
                            className={[
                                compact ? "px-2.5 py-0.5 text-xs" : "px-3 py-1 text-[14px]",
                                "cursor-pointer rounded-full border font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--p-brand)]",
                                active
                                    ? "border-[var(--p-brand)] bg-[var(--p-brand)] text-[var(--p-brand-foreground)]"
                                    : "border-[var(--p-line)] bg-[var(--p-tint)] text-[var(--p-ink)] hover:bg-[var(--p-soft)]",
                            ].join(" ")}
                        >
                            {tab.label[lang]}
                        </button>
                    );
                })}
            </div>

            {/* Emoji grid */}
            {filteredItems.length > 0 ? (
                <div
                    className={cn(
                        "grid overflow-y-auto",
                        compact
                            ? "max-h-52 grid-cols-7 gap-1 p-0.5"
                            : "max-h-[300px] grid-cols-4 gap-2 pr-1 md:grid-cols-6 xl:grid-cols-8"
                    )}
                >
                    {filteredItems.map((item) => {
                        const selected = value?.includes(item.key) ?? false;
                        const locked = isFull && !selected;
                        return (
                            <button
                                key={item.key}
                                type="button"
                                disabled={locked}
                                aria-pressed={value === undefined ? undefined : selected}
                                aria-label={item.label[lang]}
                                onClick={() => onChange(item.key)}
                                title={`${item.label[lang]} (${item.emoji})`}
                                className={[
                                    compact ? "aspect-square" : "px-1.5 py-2",
                                    "flex flex-col items-center justify-center rounded-[12px] border text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--p-brand)]",
                                    selected
                                        ? "border-[var(--p-brand)] bg-[var(--p-soft)]"
                                        : "border-[var(--p-line)] bg-[var(--p-tint)]",
                                    locked ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:bg-[var(--p-soft)]",
                                ].join(" ")}
                            >
                                <span className="text-[22px] leading-none">{item.emoji}</span>
                                {!compact && (
                                    <small className="mt-1 line-clamp-1 text-[14px]">
                                        {item.label[lang]}
                                    </small>
                                )}
                            </button>
                        );
                    })}
                </div>
            ) : (
                <div className="rounded-[12px] border border-dashed border-[var(--p-line)] py-6 text-center text-[13px] text-[var(--p-muted)]">
                    {t("journal.emojiNone")}
                </div>
            )}
        </div>
    );
}