const REJECTED_CODES = new Set(["UNAUTHORIZED", "NOT_FOUND"])

/** The server refused the session itself, unlike a failure that can pass (network, restart, 5xx). */
export const isSessionRejected = (errorCode: string | undefined): boolean =>
  errorCode !== undefined && REJECTED_CODES.has(errorCode)

interface SessionQuery {
  /** The last answer. It stays when loading it again fails. */
  userId: string | undefined
  isSuccess: boolean
  errorCode: string | undefined
}

/**
 * - `ready`: show the page. Also while the session cannot be loaded again for a moment: taking the
 *   page away then would lose what the user is typing.
 * - `rejected`: the server says that there is no session, so sign out.
 * - `loading`: not known yet.
 */
export function getSessionState({ userId, isSuccess, errorCode }: SessionQuery): "ready" | "rejected" | "loading" {
  if (isSessionRejected(errorCode) || (isSuccess && !userId)) return "rejected"
  return userId ? "ready" : "loading"
}
