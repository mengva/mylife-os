"use client"

import type { ComponentProps } from "react"
import { Input } from "@workspace/ui/components/input"

type OtpCodeInputProps = Omit<ComponentProps<typeof Input>, "onChange" | "value"> & {
  value: string
  length?: number
  onValueChange: (value: string) => void
}

/** Single field for a numeric one-time code. Keeps digits only, up to `length`. */
export function OtpCodeInput({
  value,
  length = 6,
  onValueChange,
  className,
  ...props
}: OtpCodeInputProps) {
  return (
    <Input
      {...props}
      value={value}
      type="text"
      inputMode="numeric"
      autoComplete="one-time-code"
      pattern={`[0-9]{${length}}`}
      maxLength={length}
      placeholder={"-".repeat(length)}
      className={["login-input otp-code-input", className].filter(Boolean).join(" ")}
      onChange={(event) =>
        onValueChange(event.target.value.replace(/\D/g, "").slice(0, length))
      }
    />
  )
}
