"use client"

import { ErrorPage } from "@/components/common/error-page"

export default function RootError({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorPage error={error} onRetry={retry} />
}
