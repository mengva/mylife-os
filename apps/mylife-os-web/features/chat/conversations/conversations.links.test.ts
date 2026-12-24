import { describe, expect, it } from "bun:test"
import { conversationHref, getOpenConversationId } from "./conversations.links"

describe("getOpenConversationId", () => {
  it("reads the conversation that a link opens", () => {
    expect(getOpenConversationId(new URL(conversationHref("abc"), "http://localhost"))).toBe("abc")
  })

  it("is null without a conversation, and on other pages", () => {
    expect(getOpenConversationId({ pathname: "/chat/conversations", search: "" })).toBeNull()
    expect(getOpenConversationId({ pathname: "/finance/transactions", search: "?c=abc" })).toBeNull()
  })
})
