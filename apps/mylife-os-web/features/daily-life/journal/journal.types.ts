import type { Locale } from "@/server/packages/locale/common"
export type MoodType =
    | "VERY_HAPPY"
    | "HAPPY"
    | "LAUGHING"
    | "EXCITED"
    | "IN_LOVE"
    | "HEART_EYES"
    | "FLOWER_VIBE"
    | "INSPIRED"
    | "COOL"
    | "HUNGRY"
    | "NEUTRAL"
    | "CONFUSED"
    | "TIRED"
    | "STRESSED"
    | "SAD"
    | "VERY_SAD"
    | "ANGRY"
    | "DEAD"
    | "CLOWN"
    | "MONKEY_HIDE"
    | "SILLY"
    | "MELTING"
    | "SHUSH"
    | "NERD"
    | "POOP";

export type LangCode = Locale;

export const JOURNAL_NS = "daily-life/journal";

export interface JournalEntry {
    mood: MoodType;
    title: string;
    content: string;
    high: string;
    grat: string;
    less: string;
}