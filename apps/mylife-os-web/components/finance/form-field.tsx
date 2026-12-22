import type { ReactNode } from "react"
import { Label } from "@workspace/ui/components/label"

interface Props {
  id: string
  label: string
  error?: string
  hint?: string
  children: ReactNode
}

/** Label + control + validation message (the message comes from the shared Zod schema, en/lo). */
export function FormField({ id, label, error, hint, children }: Props) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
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
