import type { Goal, GoalInput } from "./goals.types"

// TODO: replace with your existing API client and endpoint names.
const API = process.env.NEXT_PUBLIC_API_URL ?? ""

async function request<T>(url: string, init?: RequestInit): Promise<T> {
    const res = await fetch(url, {
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        ...init,
    })
    if (!res.ok) throw new Error(`Request failed (${res.status})`)
    if (res.status === 204) return undefined as T
    const json = await res.json()
    return (json?.data ?? json) as T
}

export const goalsApi = {
    list: () => request<Goal[]>(`${API}/goals`),
    // detail includes progressLogs (newest first)
    get: (id: string) => request<Goal>(`${API}/goals/${id}`),
    create: (body: GoalInput) => request<Goal>(`${API}/goals`, { method: "POST", body: JSON.stringify(body) }),
    update: (id: string, body: GoalInput) =>
        request<Goal>(`${API}/goals/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
    // Backend must, in ONE transaction: write a GoalProgressLog row, update goal.progress,
    // and set status / completedAt (100% => COMPLETED + completedAt).
    updateProgress: (id: string, progress: number, note: string | null) =>
        request<Goal>(`${API}/goals/${id}/progress`, { method: "POST", body: JSON.stringify({ progress, note }) }),
    remove: (id: string) => request<void>(`${API}/goals/${id}`, { method: "DELETE" }),
}
