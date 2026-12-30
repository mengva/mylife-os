"use client"

import { Label } from "@workspace/ui/components/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@workspace/ui/components/select"
import { fieldMessageId } from "@/components/common/form-field"

interface Props<T extends string | number> {
  id: string
  label: string
  value: T
  options: readonly { value: T; label: string }[]
  onChange: (value: T) => void
  hint?: string
  error?: string
}

/** Labelled select; the value may be a string or a number (kept as its original type). */
export function PreferenceSelect<T extends string | number>({ id, label, value, options, onChange, hint, error }: Props<T>) {
  const messageId = error || hint ? fieldMessageId(id) : undefined
  const items = options.map((option) => ({ value: String(option.value), label: option.label }))

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Select
        items={items}
        value={String(value)}
        onValueChange={(next) => {
          const match = options.find((option) => String(option.value) === next)
          if (match) onChange(match.value)
        }}
      >
        <SelectTrigger id={id} className="w-full" aria-invalid={error ? true : undefined} aria-describedby={messageId}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {hint && !error && <p id={messageId} className="text-xs text-muted-foreground">{hint}</p>}
      {error && (
        <p id={messageId} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
