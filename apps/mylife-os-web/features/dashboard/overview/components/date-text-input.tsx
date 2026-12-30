"use client"

import { useRef } from "react"
import { CalendarDays } from "lucide-react"
import { Input } from "@workspace/ui/components/input"
import { isValidDashboardDate, normalizeDashboardDate } from "@workspace/shared/schema/dashboard"
import { toInputDate } from "../overview.utils"

interface Props {
  id: string
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
  invalid?: boolean
  /** Id of the error text that belongs to this date. */
  describedBy?: string
  placeholder: string
  pickerLabel: string
}

/**
 * Date typed as "YYYY/MM/DD", with a button that opens the browser's date picker.
 * The picked date is written back in the same "YYYY/MM/DD" form.
 */
export function DateTextInput({ id, value, onChange, onBlur, invalid, describedBy, placeholder, pickerLabel }: Props) {
  const pickerRef = useRef<HTMLInputElement>(null)
  const pickerValue = isValidDashboardDate(value) ? normalizeDashboardDate(value) : ""

  const openPicker = () => {
    const picker = pickerRef.current
    if (!picker) return
    try {
      picker.showPicker()
    } catch {
      picker.focus()
      picker.click()
    }
  }

  return (
    <div className="relative">
      <Input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        maxLength={10}
        placeholder={placeholder}
        value={value}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        className="h-9 w-36 bg-card pr-9 tabular-nums"
      />
      <button
        type="button"
        onClick={openPicker}
        aria-label={pickerLabel}
        title={pickerLabel}
        className="absolute inset-y-0 right-0 grid w-9 place-items-center rounded-r-lg text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <CalendarDays className="size-4" aria-hidden />
      </button>
      {/* Native picker, kept out of sight; only its calendar popup is used. */}
      <input
        ref={pickerRef}
        type="date"
        tabIndex={-1}
        aria-hidden
        value={pickerValue}
        onChange={(event) => event.target.value && onChange(toInputDate(event.target.value))}
        className="pointer-events-none absolute bottom-0 right-0 h-0 w-0 opacity-0"
      />
    </div>
  )
}
