import type { ReactNode } from "react"
import { Label } from "@workspace/ui/components/label"
import { RequiredMark } from "./required-mark"

interface Props {
  id: string
  label: string
  error?: string
  hint?: string
  /** Shows a "*" after the label. Set it when the shared schema rejects an empty value. */
  required?: boolean
  children: ReactNode
}

/** Label + control + validation message (the message comes from the shared Zod schema, en/lo). */
export function FormField({ id, label, error, hint, required, children }: Props) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="gap-0">
        {label}
        {required && <RequiredMark />}
      </Label>
      {children}
      {error ? (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  )
}
