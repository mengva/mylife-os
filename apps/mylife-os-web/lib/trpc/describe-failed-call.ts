interface FailedCall {
  type: string
  path: string
  elapsedMs: number
  error: { message: string; data?: { code?: string } | null }
}

/** One line about a call that failed, for the browser console while developing. */
export const describeFailedCall = ({ type, path, elapsedMs, error }: FailedCall): string =>
  // No code: the server was not reached.
  `${type} ${path} failed after ${elapsedMs} ms: ${error.data?.code ?? "NO_ANSWER"} - ${error.message}`
