import { expect, it } from "bun:test"
import { createUserStore, resetUserStores } from "./user-store"

interface Draft {
  text: string
  note?: string
  write: (text: string) => void
}

const createDraft = () => createUserStore<Draft>((set) => ({ text: "", write: (text) => set({ text }) }))

it("empties every user store, also of what was not there at first", () => {
  const first = createDraft()
  const second = createDraft()
  first.getState().write("from Anna")
  first.setState({ note: "private" })
  second.getState().write("also from Anna")

  resetUserStores()
  expect(first.getState().text).toBe("")
  expect(first.getState()).not.toHaveProperty("note")
  expect(second.getState().text).toBe("")
})

it("still works after it was emptied, and tells the page", () => {
  const draft = createDraft()
  const seen: string[] = []
  draft.subscribe((state) => seen.push(state.text))
  draft.getState().write("from Anna")
  resetUserStores()
  draft.getState().write("from Boun")
  expect(seen).toEqual(["from Anna", "", "from Boun"])
})
