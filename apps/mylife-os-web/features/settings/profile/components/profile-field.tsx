"use client"

import type { ReactNode } from "react"
import { Label } from "@workspace/ui/components/label"

interface Props {
  id: string
  label: string
  error?: string
  children: ReactNode
  className?: string
}

/** Label + control + localized validation message. */
export function ProfileField({ id, label, error, children, className }: Props) {
  return (
    <div className={`space-y-1.5 ${className ?? ""}`}>
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
