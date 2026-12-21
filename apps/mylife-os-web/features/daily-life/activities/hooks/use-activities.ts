"use client"

import { useCallback, useEffect, useState } from "react"
import { activitiesApi } from "../activities.api"
import { addDays } from "../activities.utils"
import type { Activity, ActivityCategory, ActivityInput } from "../activities.types"

export function useActivities(weekStart: Date) {
  const [activities, setActivities] = useState<Activity[]>([])
  const [categories, setCategories] = useState<ActivityCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  const from = weekStart.toISOString()
  const to = addDays(weekStart, 7).toISOString()

  const reload = useCallback(async () => {
    setLoading(true)
    setError(false)
    try {
      setActivities(await activitiesApi.list(from, to))
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }, [from, to])

  useEffect(() => {
    reload()
  }, [reload])

  useEffect(() => {
    activitiesApi
      .categories()
      .then((c) => setCategories(c.filter((x) => x.isActive).sort((a, b) => a.sortOrder - b.sortOrder)))
      .catch(() => setError(true))
  }, [])

  const save = async (id: string | null, input: ActivityInput) => {
    if (id) await activitiesApi.update(id, input)
    else await activitiesApi.create(input)
    await reload()
  }

  const remove = async (id: string) => {
    await activitiesApi.remove(id)
    await reload()
  }

  const toggle = async (a: Activity) => {
    const next = !a.isCompleted
    setActivities((list) => list.map((x) => (x.id === a.id ? { ...x, isCompleted: next } : x)))
    try {
      await activitiesApi.toggle(a.id, next)
    } catch {
      setActivities((list) => list.map((x) => (x.id === a.id ? { ...x, isCompleted: !next } : x)))
      setError(true)
    }
  }

  return { activities, categories, loading, error, save, remove, toggle }
}
