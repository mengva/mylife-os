"use client"

import { useCallback, useEffect, useState } from "react"
import { goalsApi } from "../lib/goals-api"
import type { Goal, GoalInput } from "../interface"

export function useGoals() {
    const [goals, setGoals] = useState<Goal[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(false)

    const reload = useCallback(async () => {
        setLoading(true)
        setError(false)
        try {
            setGoals(await goalsApi.list())
        } catch {
            setError(true)
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        reload()
    }, [reload])

    const create = async (input: GoalInput) => {
        await goalsApi.create(input)
        await reload()
    }
    const update = async (id: string, input: GoalInput) => {
        await goalsApi.update(id, input)
        await reload()
    }
    const updateProgress = async (id: string, progress: number, note: string | null) => {
        await goalsApi.updateProgress(id, progress, note)
        await reload()
    }
    const remove = async (id: string) => {
        await goalsApi.remove(id)
        await reload()
    }

    return { goals, loading, error, create, update, updateProgress, remove }
}
