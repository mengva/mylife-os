"use client";

import React, { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { Input } from "@workspace/ui/components/input";
import {
    EMOJI_CATEGORIES,
    type MoodCategoryKey,
    type MoodKey,
} from "../hook/mood-catalog.ts";
import { MOODS } from "../hook/mood-items";

interface EmojiPickerBoxProps {
    lang: "lo" | "en";
    value: MoodKey | null;
    onChange: (key: MoodKey) => void;
}

export function EmojiPickerBox({
    lang,
    value,
    onChange,
}: EmojiPickerBoxProps) {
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
                item.label.lo.toLowerCase().includes(q) ||
                item.label.en.toLowerCase().includes(q) ||
                item.keywords.some((kw) => kw.toLowerCase().includes(q))
            );
        });
    }, [query, category]);

    return (
        <div className="space-y-3 rounded-[16px] border border-[var(--p-line)] bg-[var(--p-surface)] p-3.5 text-[var(--p-ink)]">
            {/* Search input */}
            <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 size-4 text-[var(--p-muted)]" />
                <Input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={
                        lang === "lo"
                            ? "ຄົ້ນຫາ emoji (ເຊັ່ນ: ຮັກ, ຂຳ, ເພງ, ໂຄດ, ເຝີ, 🌸, 🎸)..."
                            : "Search emoji (e.g. love, funny, music, code, noodles, 🌸, 🎸)..."
                    }
                    className="h-9 rounded-[12px] border-[var(--p-line)] bg-[var(--p-tint)] pl-9 pr-8 text-[13px] text-[var(--p-ink)] placeholder:text-[var(--p-muted)] focus-visible:border-[var(--p-brand)] focus-visible:ring-[var(--p-brand)]/25 dark:bg-[var(--p-tint)]"
                />
                {query && (
                    <button
                        type="button"
                        onClick={() => setQuery("")}
                        aria-label="Clear search"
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
                            className={[
                                "cursor-pointer rounded-full border px-3 py-1 text-[14px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--p-brand)]",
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
                <div className="grid max-h-[300px] grid-cols-4 gap-2 overflow-y-auto pr-1 md:grid-cols-6 xl:grid-cols-8">
                    {filteredItems.map((item) => {
                        const selected = value === item.key;
                        return (
                            <button
                                key={item.key}
                                type="button"
                                aria-pressed={selected}
                                onClick={() => onChange(item.key)}
                                title={`${item.label[lang]} (${item.emoji})`}
                                className={[
                                    "flex cursor-pointer flex-col items-center justify-center rounded-[12px] border px-1.5 py-2 text-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--p-brand)]",
                                    selected
                                        ? "border-[var(--p-brand)] bg-[var(--p-soft)]"
                                        : "border-[var(--p-line)] bg-[var(--p-tint)] hover:bg-[var(--p-soft)]",
                                ].join(" ")}
                            >
                                <span className="text-[22px] leading-none">{item.emoji}</span>
                                <small className="mt-1 line-clamp-1 text-[14px]">
                                    {item.label[lang]}
                                </small>
                            </button>
                        );
                    })}
                </div>
            ) : (
                <div className="rounded-[12px] border border-dashed border-[var(--p-line)] py-6 text-center text-[13px] text-[var(--p-muted)]">
                    {lang === "lo" ? "ບໍ່ພົບ emoji ທີ່ຄົ້ນຫາ" : "No matching emoji"}
                </div>
            )}
        </div>
    );
}