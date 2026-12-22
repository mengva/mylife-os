import toast from "react-hot-toast"
import { getApiErrorMessage } from "./finance-format"

/**
 * Awaits a finance mutation: shows the server's localized success message,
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
