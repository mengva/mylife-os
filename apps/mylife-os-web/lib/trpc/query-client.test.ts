import { afterEach, describe, expect, it } from "bun:test"
import { QueryObserver, type QueryClient } from "@tanstack/react-query"
import { createQueryClient } from "./query-client"

const cleanups: (() => void)[] = []
afterEach(() => cleanups.splice(0).forEach((cleanup) => cleanup()))

/** A server whose answers wait until the test sends them; each one holds what was saved when it was asked. */
const createList = (client: QueryClient, key: string, saved: string[]) => {
  const requests: { answer: () => void }[] = []
  const observer = new QueryObserver<string[]>(client, {
    queryKey: [key],
    queryFn: () => {
      const found = [...saved]
      return new Promise((resolve) => requests.push({ answer: () => resolve(found) }))
    },
  })
  const seen: { data: string[] | undefined; status: string }[] = []
  cleanups.push(observer.subscribe(({ data, status }) => seen.push({ data, status })))
  return { requests, seen, shown: () => observer.getCurrentResult().data }
}

const createClient = () => {
  const client = createQueryClient()
  cleanups.push(() => client.clear())
  return client
}
/** Lets the promises and the notifications of the library finish. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 5))

describe("createQueryClient", () => {
  it("shows what was saved while the list was loading for the first time", async () => {
    const client = createClient()
    const saved = ["old"]
    const list = createList(client, "list", saved)
    saved.push("new")
    const refreshed = client.invalidateQueries({ queryKey: ["list"] })
    await settle()
    expect(list.requests).toHaveLength(2)

    // The late answer of the first load is ignored, whenever it comes.
    list.requests[0]!.answer()
    await settle()
    expect(list.shown()).toBeUndefined()
    list.requests[1]!.answer()
    await refreshed
    await settle()
    expect(list.shown()).toEqual(["old", "new"])
  })

  it("keeps loading in the meantime: no error and no old list", async () => {
    const client = createClient()
    const saved = ["old"]
    const list = createList(client, "list", saved)
    saved.push("new")
    void client.invalidateQueries({ queryKey: ["list"] })
    await settle()
    list.requests.forEach(({ answer }) => answer())
    await settle()
    expect(list.seen.filter(({ status }) => status === "error")).toEqual([])
    expect(list.seen.flatMap(({ data }) => (data ? [data] : []))).toEqual([["old", "new"]])
  })

  it("loads a list that is already there once more, and shows it until then", async () => {
    const client = createClient()
    const saved = ["old"]
    const list = createList(client, "list", saved)
    list.requests[0]!.answer()
    await settle()
    saved.push("new")
    void client.invalidateQueries({ queryKey: ["list"] })
    await settle()
    expect(list.requests).toHaveLength(2)
    expect(list.shown()).toEqual(["old"])
    list.requests[1]!.answer()
    await settle()
    expect(list.shown()).toEqual(["old", "new"])
  })

  it("leaves the first load of another list alone", async () => {
    const client = createClient()
    const other = createList(client, "other", ["song"])
    void client.invalidateQueries({ queryKey: ["list"] })
    await settle()
    expect(other.requests).toHaveLength(1)
    other.requests[0]!.answer()
    await settle()
    expect(other.shown()).toEqual(["song"])
  })

  it("does not drop a load when no new one is asked for", async () => {
    const client = createClient()
    const list = createList(client, "list", ["old"])
    void client.invalidateQueries({ queryKey: ["list"], refetchType: "none" })
    void client.invalidateQueries({ queryKey: ["list"] }, { cancelRefetch: false })
    await settle()
    expect(list.requests).toHaveLength(1)
    list.requests[0]!.answer()
    await settle()
    expect(list.shown()).toEqual(["old"])
  })

  it("tries again after an error, but not when the user may not see it", () => {
    const retry = createClient().getDefaultOptions().queries!.retry as (count: number, error: unknown) => boolean
    for (const code of ["UNAUTHORIZED", "FORBIDDEN"]) expect(retry(0, { data: { code } })).toBe(false)
    expect([0, 2, 3].map((count) => retry(count, new Error("offline")))).toEqual([true, true, false])
  })
})
