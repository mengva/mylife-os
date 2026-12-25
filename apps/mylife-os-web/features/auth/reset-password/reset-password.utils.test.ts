import { describe, expect, it } from "bun:test"
import { config as loadEnv } from "dotenv"
import { fileURLToPath } from "node:url"
import en from "@/locales/en/auth/reset-password.json"
import lo from "@/locales/lo/auth/reset-password.json"
import enRegister from "@/locales/en/auth/register.json"
import loRegister from "@/locales/lo/auth/register.json"

// The shared auth schemas read the shared, non-secret settings when they load (next.config.js does the same).
loadEnv({ path: fileURLToPath(new URL("../../../../../packages/.env", import.meta.url)), quiet: true })
const [{ PASSWORD_MIN_LENGTH }, { getPasswordChecks }] = await Promise.all([
  import("@workspace/shared/schema/auth"),
  import("./reset-password.utils"),
])

describe("password length hints", () => {
  it("ticks the length only when the server accepts it", () => {
    expect(getPasswordChecks("a".repeat(PASSWORD_MIN_LENGTH - 1)).length).toBe(false)
    expect(getPasswordChecks("a".repeat(PASSWORD_MIN_LENGTH)).length).toBe(true)
  })

  it("names the same number as the shared rule in every text", () => {
    for (const messages of [en, lo, enRegister, loRegister]) {
      const text = JSON.stringify(messages).match(/"(?:passwordHint|length)":"([^"]*)"/)?.[1]
      expect(text).toContain(String(PASSWORD_MIN_LENGTH))
    }
  })
})
