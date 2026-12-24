import { describe, expect, it } from "bun:test"
import { findNewRequests, friendsTabHref, toFriendTab } from "./friends.utils"

const a = { friendshipId: "a" }
const b = { friendshipId: "b" }

describe("findNewRequests", () => {
  it("announces nothing on the first load", () => {
    expect(findNewRequests(null, [a, b])).toEqual([])
  })

  it("returns only the requests that were not there before", () => {
    expect(findNewRequests(new Set(["a"]), [b, a])).toEqual([b])
  })

  it("announces a request again after it was gone (cancelled or declined, then sent again)", () => {
    expect(findNewRequests(new Set(), [a])).toEqual([a])
  })
})

describe("friends page tab", () => {
  it("links to a tab and reads it back", () => {
    const url = new URL(friendsTabHref("requests"), "http://localhost")
    expect(toFriendTab(url.searchParams.get("tab"))).toBe("requests")
  })

  it("falls back to the friends tab", () => {
    expect(toFriendTab(null)).toBe("friends")
    expect(toFriendTab("other")).toBe("friends")
  })
})
