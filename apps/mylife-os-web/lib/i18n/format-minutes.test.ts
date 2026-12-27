import { describe, expect, it } from "bun:test"
import { createInstance } from "i18next"
import type { Locale } from "@workspace/shared/locale/common"
import { formatMinutes } from "./format-minutes"
import { i18nResources } from "./resources"

const format = (locale: Locale, total: number) => {
  const i18n = createInstance()
  void i18n.init({ lng: locale, resources: i18nResources, initAsync: false })
  return formatMinutes(total, i18n.getFixedT(locale, "translation") as Parameters<typeof formatMinutes>[1])
}

describe("formatMinutes", () => {
  it("shows hours and minutes in every language", () => {
    expect(format("en", 200)).toBe("3h 20m")
    expect(format("lo", 200)).toBe("3 ຊມ 20 ນທ")
    expect(format("th", 200)).toBe("3 ชม. 20 นาที")
    expect(format("zh", 200)).toBe("3 小时 20 分钟")
  })

  it("leaves the hours out below one hour", () => {
    expect(format("en", 0)).toBe("0m")
    expect(format("lo", 45)).toBe("45 ນາທີ")
    expect(format("th", 59)).toBe("59 นาที")
    expect(format("zh", 45)).toBe("45 分钟")
    expect(format("en", 60)).toBe("1h 0m")
  })
})
