import { afterEach, describe, expect, it } from "bun:test"
import { createInstance } from "i18next"
import { LOCALES, type Locale } from "@workspace/shared/locale/common"
import { DEFAULT_DATE_SETTINGS, setDateSettings } from "@/lib/dates/date-settings"
import { i18nResources } from "@/lib/i18n/resources"
import { NS } from "./activity-history.constants"
import { dayBoundaryToIso, entityName } from "./activity-history.utils"

afterEach(() => setDateSettings(DEFAULT_DATE_SETTINGS))

describe("dayBoundaryToIso", () => {
  const day = (timeZone: string, value: string) => {
    setDateSettings({ ...DEFAULT_DATE_SETTINGS, timeZone })
    return [dayBoundaryToIso(value, "start"), dayBoundaryToIso(value, "end")]
  }

  it("filters from midnight to midnight on the user's clock", () => {
    expect(day("Asia/Vientiane", "2027-01-01")).toEqual(["2026-12-31T17:00:00.000Z", "2027-01-01T16:59:59.999Z"])
  })

  it("covers the whole day when the clock changes (25 hours)", () => {
    expect(day("America/New_York", "2026-11-01")).toEqual(["2026-11-01T04:00:00.000Z", "2026-11-02T04:59:59.999Z"])
  })
})

describe("entityName", () => {
  const name = (locale: Locale, entity: string) => {
    const i18n = createInstance()
    void i18n.init({ lng: locale, resources: i18nResources, initAsync: false })
    return entityName(entity, i18n.getFixedT(locale, NS) as Parameters<typeof entityName>[1])
  }

  it("names what the server records in every language", () => {
    const names = LOCALES.map((locale) => ["user", "profile", "preferences"].map((entity) => name(locale, entity)))
    expect(names).toContainEqual(["Account", "Profile", "Preferences"])
    expect(names).toContainEqual(["ບັນຊີຜູ້ໃຊ້", "ໂປຣໄຟລ໌", "ການຕັ້ງຄ່າ"])
    expect(names).toContainEqual(["บัญชีผู้ใช้", "โปรไฟล์", "การตั้งค่า"])
    expect(names).toContainEqual(["用户账号", "个人资料", "偏好设置"])
  })

  it("shows the name of an unknown kind, never a text key", () => {
    expect(name("lo", "somethingNew")).toBe("somethingNew")
  })
})
