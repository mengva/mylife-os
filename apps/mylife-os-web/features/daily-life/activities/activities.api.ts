import type { Activity, ActivityCategory, ActivityInput } from "./activities.types"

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

export const activitiesApi = {
  list: (from: string, to: string) =>
    request<Activity[]>(
      `${API}/activities?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`
    ),
  categories: () => request<ActivityCategory[]>(`${API}/activity-categories`),
  create: (body: ActivityInput) =>
    request<Activity>(`${API}/activities`, { method: "POST", body: JSON.stringify(body) }),
  update: (id: string, body: ActivityInput) =>
    request<Activity>(`${API}/activities/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  toggle: (id: string, isCompleted: boolean) =>
    request<Activity>(`${API}/activities/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ isCompleted }),
    }),
  remove: (id: string) => request<void>(`${API}/activities/${id}`, { method: "DELETE" }),
}
