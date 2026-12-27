"use client"

import { SectionError } from "@/components/common/section-error"

/** A page that breaks is replaced here, so the sidebar and the top bar stay. */
export default function ProtectedError({ error, retry }: { error: unknown; retry: () => void }) {
  return <SectionError error={error} onRetry={retry} />
}
