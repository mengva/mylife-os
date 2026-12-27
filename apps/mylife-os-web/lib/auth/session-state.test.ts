import { describe, expect, it } from "bun:test"
import { getSessionState } from "./session-state"

describe("getSessionState", () => {
  it("waits until the first answer, also while that keeps failing for a moment", () => {
    expect(getSessionState({ userId: undefined, isSuccess: false, errorCode: undefined })).toBe("loading")
    expect(getSessionState({ userId: undefined, isSuccess: false, errorCode: "INTERNAL_SERVER_ERROR" })).toBe("loading")
  })

  it("shows the page to a signed-in user", () => {
    expect(getSessionState({ userId: "u1", isSuccess: true, errorCode: undefined })).toBe("ready")
  })

  it("keeps the page when the session cannot be loaded again for a moment", () => {
    // A failed request has no code when the server did not answer at all.
    for (const errorCode of [undefined, "INTERNAL_SERVER_ERROR", "TOO_MANY_REQUESTS"]) {
      expect(getSessionState({ userId: "u1", isSuccess: false, errorCode })).toBe("ready")
    }
  })

  it("rejects when the server says so, also when an earlier answer had a user", () => {
    for (const errorCode of ["UNAUTHORIZED", "NOT_FOUND"]) {
      expect(getSessionState({ userId: "u1", isSuccess: false, errorCode })).toBe("rejected")
      expect(getSessionState({ userId: undefined, isSuccess: false, errorCode })).toBe("rejected")
    }
  })

  it("rejects an answer without a user", () => {
    expect(getSessionState({ userId: undefined, isSuccess: true, errorCode: undefined })).toBe("rejected")
  })
})
