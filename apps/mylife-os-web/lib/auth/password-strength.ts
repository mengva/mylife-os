// How strong a new password looks, for the hints under the field.
import { PASSWORD_MIN_LENGTH } from "@workspace/shared/schema/auth"

export type PasswordChecks = {
  length: boolean
  mixedCase: boolean
  number: boolean
  special: boolean
}

/** Hints for a stronger password. Informational only: the shared Zod schema decides validity. */
export const getPasswordChecks = (value: string): PasswordChecks => ({
  length: value.length >= PASSWORD_MIN_LENGTH,
  mixedCase: /[a-z]/.test(value) && /[A-Z]/.test(value),
  number: /\d/.test(value),
  special: /[^A-Za-z0-9]/.test(value),
})

/** 0 = empty, 1 = weak, 2 = fair, 3 = good, 4 = strong. */
export const getPasswordStrength = (value: string): 0 | 1 | 2 | 3 | 4 => {
  if (!value) return 0
  const passed = Object.values(getPasswordChecks(value)).filter(Boolean).length
  return Math.max(1, passed) as 1 | 2 | 3 | 4
}
