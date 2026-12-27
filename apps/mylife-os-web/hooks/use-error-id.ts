"use client"

import { useEffect, useState } from "react"

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"

const createErrorId = (): string =>
  `ERR-${Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => ALPHABET[n % ALPHABET.length]).join("")}`

/** The id Next.js wrote in the server log with this error; errors of the browser have none. */
export const getErrorDigest = (error: unknown): string | undefined => {
  const digest = error instanceof Error && "digest" in error ? error.digest : undefined
  return typeof digest === "string" && digest ? digest : undefined
}

/** The id shown to the user. It is written to the console with the error, so the two can be matched. */
export function useErrorId(error: unknown): string {
  const [ownId] = useState(createErrorId)
  const errorId = getErrorDigest(error) ?? ownId
  useEffect(() => {
    console.error(`[${errorId}]`, error)
  }, [errorId, error])
  return errorId
}
