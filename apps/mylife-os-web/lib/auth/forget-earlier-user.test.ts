import { expect, it } from "bun:test"
import { QueryObserver } from "@tanstack/react-query"
import { createQueryClient } from "@/lib/trpc/query-client"
import { createUserStore } from "@/lib/store/user-store"
import { forgetEarlierUser } from "./forget-earlier-user"

const settle = () => new Promise((resolve) => setTimeout(resolve, 5))

it("asks again for the next user instead of showing the answers of the one before", async () => {
  const client = createQueryClient()
  let user = "Anna"
  const openAccounts = () => {
    const observer = new QueryObserver(client, { queryKey: ["accounts"], queryFn: async () => `accounts of ${user}` })
    return { observer, close: observer.subscribe(() => undefined) }
  }
  const before = openAccounts()
  await settle()
  before.close()

  user = "Boun"
  forgetEarlierUser(client)
  const after = openAccounts()
  expect(after.observer.getCurrentResult().data).toBeUndefined()
  await settle()
  expect(after.observer.getCurrentResult().data).toBe("accounts of Boun")
  after.close()
  client.clear()
})

it("leaves what is on the screen alone", async () => {
  const client = createQueryClient()
  const observer = new QueryObserver(client, { queryKey: ["session"], queryFn: async () => "session" })
  const close = observer.subscribe(() => undefined)
  await settle()
  forgetEarlierUser(client)
  expect(client.getQueryData<string>(["session"])).toBe("session")
  close()
  client.clear()
})

it("empties the user stores", () => {
  const useDraft = createUserStore(() => ({ text: "" }))
  useDraft.setState({ text: "from Anna" })
  forgetEarlierUser(createQueryClient())
  expect(useDraft.getState().text).toBe("")
})
