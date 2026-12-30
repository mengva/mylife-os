import { WEB_URL } from "../src/settings"
import { expect, test } from "./helpers/test"

// The page every guest sees first. Its texts are promises: who sees what must be true in every language.

const HOME = {
  en: {
    parts: ["Finance", "Daily life", "Personal growth", "Music", "Gallery", "Chat", "Reports"],
    question: "Who can see my data?",
    whoSees: ["People you chat with", "when you are online", "Administrators"],
  },
  lo: {
    parts: ["ການເງິນ", "ຊີວິດປະຈຳວັນ", "ການພັດທະນາຕົນເອງ", "ເພງ", "ຄັງຮູບ", "ແຊັດ", "ລາຍງານ"],
    question: "ໃຜເຫັນຂໍ້ມູນຂອງຂ້ອຍໄດ້?",
    whoSees: ["ຄົນທີ່ທ່ານແຊັດນຳ", "ອອນລາຍ", "ຜູ້ດູແລລະບົບ"],
  },
  th: {
    parts: ["การเงิน", "ชีวิตประจำวัน", "พัฒนาตนเอง", "เพลง", "คลังรูป", "แชต", "รายงาน"],
    question: "ใครเห็นข้อมูลของฉันได้บ้าง?",
    whoSees: ["คนที่คุณแชตด้วย", "ออนไลน์", "ผู้ดูแล"],
  },
  zh: {
    parts: ["财务", "日常生活", "个人成长", "音乐", "相册", "聊天", "报告"],
    question: "谁能看到我的数据？",
    whoSees: ["与您聊天的人", "是否在线", "管理员"],
  },
} as const

for (const [language, { parts, question, whoSees }] of Object.entries(HOME)) {
  test(`the home page names every part of the app and who sees what, in "${language}"`, async ({ page }) => {
    await page.context().addCookies([{ name: "NEXT_LOCALE", value: language, url: WEB_URL }])
    await page.setViewportSize({ width: 375, height: 812 })
    await page.goto("/")

    await expect(page.locator("#features article h3")).toHaveText([...parts])

    const faq = page.locator("#faq details").filter({ hasText: question })
    await faq.locator("summary").click()
    const answer = faq.locator("p")
    await expect(answer).toBeVisible()
    for (const text of whoSees) await expect(answer).toContainText(text)

    // Search engines read the same answer as people.
    const data = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!)
    const entries = data["@graph"].find((item: { "@type": string }) => item["@type"] === "FAQPage").mainEntity
    const told = entries.find((entry: { name: string }) => entry.name === question).acceptedAnswer.text
    expect(told).toBe(await answer.textContent())

    // Nothing is wider than the phone.
    expect(await page.evaluate(() => document.getElementById("web")!.scrollWidth)).toBe(375)
  })
}
