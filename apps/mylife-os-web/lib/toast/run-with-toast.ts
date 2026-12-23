import { TRPCClientError } from "@trpc/client"
import toast from "react-hot-toast"

/** Server error text (already localized by the API), or the fallback. */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof TRPCClientError || error instanceof Error) return error.message || fallback
  return fallback
}

/**
 * Awaits a mutation: shows the server's localized success message,
 * or its localized error (re-thrown so a form can stay open).
 */
export async function runWithToast<T extends { message: string }>(promise: Promise<T>, fallbackError: string): Promise<T> {
  try {
    const result = await promise
    toast.success(result.message)
    return result
  } catch (error) {
    toast.error(getApiErrorMessage(error, fallbackError))
    throw error
  }
}
