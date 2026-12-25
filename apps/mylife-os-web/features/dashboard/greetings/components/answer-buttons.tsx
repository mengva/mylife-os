"use client"

import { Button } from "@workspace/ui/components/button"

interface AnswerButtonsProps<Option> {
  options: readonly Option[]
  label: (option: Option) => string
  onChoose: (option: Option) => void
}

/** Emoji buttons, three in a row. */
export function AnswerButtons<Option extends { key: string; emoji: string }>({
  options,
  label,
  onChoose,
}: AnswerButtonsProps<Option>) {
  return (
    <div className="mt-3 grid grid-cols-3 gap-2">
      {options.map((option) => (
        <Button
          key={option.key}
          variant="outline"
          className="group h-auto flex-col gap-1 px-1 py-2 whitespace-normal"
          onClick={() => onChoose(option)}
        >
          <span
            aria-hidden="true"
            className="text-2xl transition-transform group-hover:scale-125 motion-reduce:transition-none"
          >
            {option.emoji}
          </span>
          <span className="text-xs">{label(option)}</span>
        </Button>
      ))}
    </div>
  )
}
