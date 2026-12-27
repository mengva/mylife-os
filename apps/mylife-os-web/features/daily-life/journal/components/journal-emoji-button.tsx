"use client"

import { useLayoutEffect, useRef, useState } from "react"
import { Smile } from "lucide-react"
import { useT } from "next-i18next/client"
import type { Locale } from "@workspace/shared/locale/common"
import { Button } from "@workspace/ui/components/button"
import { useFormField } from "@workspace/ui/components/form"
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@workspace/ui/components/popover"
import { insertEmoji } from "@/features/chat/conversations/conversations.emoji"
import { EMO_MAP } from "../data/mood-items"
import { NS } from "../journal.constants"
import { EmojiPickerBox } from "./emoji-picker-box"

interface JournalEmojiButtonProps {
    lang: Locale
    /** The name of the field, for screen readers. */
    label: string
    value: string
    maxLength: number
    disabled?: boolean
    onChange: (value: string) => void
}

/**
 * Adds emoji to the text field of the same `FormItem`, at the caret.
 * The picker stays open, so several emoji can be added.
 */
export function JournalEmojiButton({ lang, label, value, maxLength, disabled, onChange }: JournalEmojiButtonProps) {
    const { t } = useT(NS)
    const { formItemId, isTouched } = useFormField()
    const [isFull, setIsFull] = useState(false)
    const nextCaret = useRef<number | null>(null)

    const getInput = () => document.getElementById(formItemId) as HTMLInputElement | HTMLTextAreaElement | null

    // React moves the caret to the end when the value changes; put it back after the inserted emoji.
    useLayoutEffect(() => {
        if (nextCaret.current === null) return
        const input = document.getElementById(formItemId) as HTMLInputElement | HTMLTextAreaElement | null
        input?.setSelectionRange(nextCaret.current, nextCaret.current)
        nextCaret.current = null
    }, [value, formItemId])

    const addEmoji = (emoji: string) => {
        // A field the user has not been in yet has no caret of theirs: add the emoji at the end.
        const input = isTouched ? getInput() : null
        const selection = { start: input?.selectionStart ?? value.length, end: input?.selectionEnd ?? value.length }
        const next = insertEmoji(value, emoji, selection, maxLength)
        setIsFull(!next)
        if (!next) return
        nextCaret.current = next.caret
        onChange(next.value)
    }

    const title = t("journal.emojiAdd", { field: label })

    return (
        <Popover onOpenChange={() => setIsFull(false)}>
            <PopoverTrigger
                disabled={disabled}
                render={
                    <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        title={title}
                        className="text-[var(--p-muted)] hover:bg-[var(--p-soft)] hover:text-[var(--p-ink)] aria-expanded:bg-[var(--p-soft)] aria-expanded:text-[var(--p-brand)]"
                    />
                }
            >
                <Smile className="size-4" aria-hidden="true" />
                <span className="sr-only">{title}</span>
            </PopoverTrigger>
            <PopoverContent align="end" finalFocus={getInput} className="w-88 max-w-[calc(100vw-1.5rem)]">
                <PopoverTitle className="sr-only">{title}</PopoverTitle>
                <EmojiPickerBox compact lang={lang} onChange={(key) => addEmoji(EMO_MAP[key])} />
                {isFull && (
                    <p role="status" className="text-xs text-destructive">
                        {t("journal.emojiFull", { max: maxLength })}
                    </p>
                )}
            </PopoverContent>
        </Popover>
    )
}
