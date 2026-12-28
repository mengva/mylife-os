import { afterAll, beforeAll, expect, it } from "bun:test"

const saved = new Map<string, string>()
const localStorage = {
  getItem: (key: string) => saved.get(key) ?? null,
  setItem: (key: string, value: string) => void saved.set(key, value),
  removeItem: (key: string) => void saved.delete(key),
}

let useSidebarStore: typeof import("./sidebar-store").useSidebarStore

beforeAll(async () => {
  // The store looks for the browser's storage when it is loaded.
  Object.assign(globalThis, { window: { localStorage } })
  useSidebarStore = (await import("./sidebar-store")).useSidebarStore
})
afterAll(() => void Reflect.deleteProperty(globalThis, "window"))

/** What a page that is loaded again finds in the browser. */
async function reloadWith(value: string): Promise<boolean> {
  saved.set("sidebar", value)
  await useSidebarStore.persist.rehydrate()
  return useSidebarStore.getState().collapsed
}

it("is open at first, collapses and opens again", () => {
  expect(useSidebarStore.getState().collapsed).toBe(false)
  useSidebarStore.getState().toggleCollapsed()
  expect(useSidebarStore.getState().collapsed).toBe(true)
  useSidebarStore.getState().toggleCollapsed()
  expect(useSidebarStore.getState().collapsed).toBe(false)
  useSidebarStore.getState().toggleCollapsed()
  useSidebarStore.getState().expand()
  expect(useSidebarStore.getState().collapsed).toBe(false)
})

it("saves only whether it is collapsed, and reads that again", async () => {
  useSidebarStore.setState({ collapsed: true })
  const value = saved.get("sidebar")!
  expect(JSON.parse(value).state).toEqual({ collapsed: true })
  useSidebarStore.setState({ collapsed: false })
  expect(await reloadWith(value)).toBe(true)
})

it("is open when something else is saved, and its buttons still work", async () => {
  for (const state of [null, {}, { collapsed: "yes" }, { collapsed: 1, expand: "x" }]) {
    expect(await reloadWith(JSON.stringify({ state, version: 0 }))).toBe(false)
  }
  useSidebarStore.getState().toggleCollapsed()
  expect(useSidebarStore.getState().collapsed).toBe(true)
})
