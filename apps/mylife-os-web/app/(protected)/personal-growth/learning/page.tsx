"use client"

import { GraduationCap, BookOpen, Search } from "lucide-react"
import Link from "next/link"
import { useT } from "next-i18next/client"

export default function LearningPage() {
  const { t } = useT("app/layout/translation.sidebar")
  return (
    <div className="p-4">
      <h1 className="text-2xl font-semibold mb-6">{t("nav.learning")}</h1>
      <p className="text-muted-foreground mb-4">{t("personalGrowth.learningSubtitle")}</p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-border bg-surface p-4">
          <GraduationCap className="size-4 mb-2 text-brand" />
          <h3>{t("general.courses")}</h3>
          <p className="text-muted-foreground">Online courses</p>
        </div>
        <div className="rounded-lg border border-border bg-surface p-4">
          <BookOpen className="size-4 mb-2" />
          <h3>{t("general.reading")}</h3>
          <p className="text-muted-foreground">Reading list</p>
        </div>
        <div className="rounded-lg border border-border bg-surface p-4">
          <Search className="size-4 mb-2 text-muted-foreground" />
          <h3>{t("general.searchLearning")}</h3>
          <p className="text-muted-foreground">Search learning resources</p>
        </div>
      </div>
    </div>
  )
}