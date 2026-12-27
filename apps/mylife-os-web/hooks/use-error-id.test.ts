import { expect, it } from "bun:test"
import { getErrorDigest } from "./use-error-id"

it("uses the id of the server log when the error has one", () => {
  expect(getErrorDigest(Object.assign(new Error("hidden"), { digest: "123456" }))).toBe("123456")
})

it("has none for an error of the browser, or for something that is not an error", () => {
  for (const error of [new Error("x"), Object.assign(new Error("x"), { digest: "" }), "text", null, { digest: "1" }]) {
    expect(getErrorDigest(error)).toBeUndefined()
  }
})
