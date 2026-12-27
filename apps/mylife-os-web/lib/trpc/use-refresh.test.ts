import { expect, it } from "bun:test"
import { createRefresh } from "./use-refresh"

const MODULES = ["dailyLife", "dashboard", "finance", "personalGrowth", "reports"] as const

const createApp = () => {
  const refreshed: string[] = []
  const app = Object.fromEntries(MODULES.map((name) => [name, { invalidate: async () => void refreshed.push(name) }]))
  return { refreshed, refresh: createRefresh({ app } as unknown as Parameters<typeof createRefresh>[0]) }
}

for (const name of ["dailyLife", "finance", "personalGrowth"] as const) {
  it(`refreshes ${name} together with the dashboard and the reports, and nothing else`, async () => {
    const { refreshed, refresh } = createApp()
    await refresh[name]()
    expect(refreshed.sort()).toEqual([name, "dashboard", "reports"].sort())
  })
}
