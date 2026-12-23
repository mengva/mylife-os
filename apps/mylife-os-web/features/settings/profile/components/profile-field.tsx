"use client"

import type { ReactNode } from "react"
import { Label } from "@workspace/ui/components/label"
import { RequiredMark } from "@/components/common/required-mark"

interface Props {
  id: string
  label: string
  error?: string
  /** Shows a "*" after the label. */
  required?: boolean
  children: ReactNode
  className?: string
}

/** Label + control + localized validation message. */
export function ProfileField({ id, label, error, required, children, className }: Props) {
  return (
    <div className={`space-y-1.5 ${className ?? ""}`}>
      <Label htmlFor={id} className="gap-0">
        {label}
        {required && <RequiredMark />}
      </Label>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
