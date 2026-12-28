import { describe, expect, it } from "bun:test"
import { describeFailedCall } from "./describe-failed-call"

const call = { type: "query", path: "app.music.library.history", elapsedMs: 4600 }

describe("describeFailedCall", () => {
  it("says which call failed, after how long and why", () => {
    const error = { message: "Something went wrong", data: { code: "INTERNAL_SERVER_ERROR" } }
    expect(describeFailedCall({ ...call, error })).toBe(
      "query app.music.library.history failed after 4600 ms: INTERNAL_SERVER_ERROR - Something went wrong"
    )
  })

  it("says so when the server was not reached", () => {
    expect(describeFailedCall({ ...call, error: { message: "Failed to fetch" } })).toBe(
      "query app.music.library.history failed after 4600 ms: NO_ANSWER - Failed to fetch"
    )
  })
})
