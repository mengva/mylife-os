import type { Locator, Page, Response } from "@playwright/test"
import { composer, openChatBetween, sendButton } from "./helpers/chat"
import { expect, resetRateLimits, test } from "./helpers/test"
import { newUser, register, type User } from "./helpers/users"

// Noy asks, Anna answers. Both have the app open, so each step also shows that the other one is told at once.

let noy: Page
let anna: Page
let noyUser: User
let annaUser: User

test.beforeEach(async ({ page, newBrowser }) => {
  noy = page
  anna = await newBrowser()
  noyUser = newUser("Noy")
  annaUser = newUser("Anna")
  await register(noy, noyUser)
  await register(anna, annaUser)
})

const tab = (page: Page, name: "Friends" | "Requests" | "Blocked", count: number): Locator =>
  page.getByRole("tab", { name: `${name} (${count})`, exact: true })

async function search(page: Page, person: User): Promise<void> {
  await page.goto("/chat/friends")
  await page.getByPlaceholder("Email or phone number").fill(person.email)
  await page.getByRole("button", { name: "Search", exact: true }).click()
}

/** Noy asks Anna, who has her friends page open. */
async function ask(): Promise<void> {
  await anna.goto("/chat/friends")
  await expect(tab(anna, "Requests", 0)).toBeVisible()
  await search(noy, annaUser)
  await noy.getByRole("button", { name: "Add friend" }).click()
  await expect(tab(noy, "Requests", 1)).toBeVisible()
}

/** The question before a friend is removed or blocked. */
async function confirm(page: Page, title: string, button: string): Promise<void> {
  const question = page.getByRole("dialog", { name: title }).or(page.getByRole("alertdialog", { name: title }))
  await question.getByRole("button", { name: button, exact: true }).click()
  await expect(question).toBeHidden()
}

test("a request is in the friend's notifications at once, and accepting it tells the one who asked", async () => {
  await ask()

  await anna.getByRole("button", { name: "Notifications, 1 waiting" }).click()
  await anna.getByRole("dialog").getByRole("button", { name: "Accept" }).click()
  await anna.keyboard.press("Escape")
  await expect(tab(anna, "Friends", 1)).toBeVisible()

  await expect(noy.getByText("Anna Tester accepted your friend request")).toBeVisible()
  await expect(tab(noy, "Friends", 1)).toBeVisible()
  // Seen once, the notification does not come back.
  await noy.getByRole("button", { name: "Notifications, 1 waiting" }).click()
  await expect(noy.getByRole("dialog")).toContainText("Accepted your friend request")
  // The notification leaves before the server has saved that it was seen, and a reload would stop the request.
  const saved = noy.waitForResponse((response) => response.url().includes("markAcceptancesSeen") && response.ok())
  await noy.keyboard.press("Escape")
  await expect(noy.getByRole("button", { name: "Notifications", exact: true })).toBeVisible()
  await saved
  await noy.reload()
  await expect(tab(noy, "Friends", 1)).toBeVisible()
  await expect(noy.getByRole("button", { name: "Notifications", exact: true })).toBeVisible()
})

test("after a decline the same person cannot ask again at once", async () => {
  await ask()
  await tab(anna, "Requests", 1).click()
  await anna.getByRole("main").getByRole("button", { name: "Decline" }).click()
  await expect(tab(anna, "Requests", 0)).toBeVisible()

  await expect(tab(noy, "Requests", 0)).toBeVisible()
  await noy.getByRole("button", { name: "Add friend" }).click()
  await expect(noy.getByText("This request was declined recently. Please try again later.")).toBeVisible()
  await noy.reload()
  await expect(tab(noy, "Requests", 0)).toBeVisible()
  await expect(tab(anna, "Requests", 0)).toBeVisible()
})

test("a request that was sent can be cancelled, and is gone for both", async () => {
  await ask()
  await expect(tab(anna, "Requests", 1)).toBeVisible()
  await tab(noy, "Requests", 1).click()
  // The same button is also in the result of the search above.
  await noy.getByRole("main").getByRole("button", { name: "Cancel request" }).last().click()

  await expect(tab(noy, "Requests", 0)).toBeVisible()
  await expect(tab(anna, "Requests", 0)).toBeVisible()
  await expect(noy.getByRole("button", { name: "Add friend" })).toBeVisible()
})

test("after a friend is removed, neither can write to the other", async () => {
  await openChatBetween(noy, anna, annaUser)
  await noy.goto("/chat/friends")
  await noy.getByRole("button", { name: "Remove friend" }).click()
  await confirm(noy, "Remove Anna Tester from friends?", "Remove friend")
  await expect(tab(noy, "Friends", 0)).toBeVisible()

  // Anna still has the chat open.
  await expect(anna.getByText("You can only message friends.")).toBeVisible()
  await expect(composer(anna)).toHaveCount(0)
  await noy.goto(anna.url())
  await expect(noy.getByText("You can only message friends.")).toBeVisible()
  await expect(composer(noy)).toHaveCount(0)
})

test("a blocked person cannot find the one who blocked, until they are unblocked", async () => {
  await openChatBetween(noy, anna, annaUser)
  await noy.goto("/chat/friends")
  await noy.getByRole("button", { name: "Block", exact: true }).click()
  await confirm(noy, "Block Anna Tester?", "Block")
  await expect(tab(noy, "Friends", 0)).toBeVisible()

  await search(anna, noyUser)
  await expect(anna.getByText("No user found.")).toBeVisible()
  await expect(tab(anna, "Friends", 0)).toBeVisible()

  await tab(noy, "Blocked", 1).click()
  await noy.getByRole("button", { name: "Unblock" }).click()
  await expect(tab(noy, "Blocked", 0)).toBeVisible()
  await search(anna, noyUser)
  await expect(anna.getByRole("button", { name: "Add friend" })).toBeVisible()
})

/** What the server tells Noy about Anna, in the chat, the lists and a search. The page shows only a part of it. */
async function toldAboutAnna(chat: string): Promise<{ online: Set<unknown>; readAt: Set<unknown> }> {
  const answers: Promise<string>[] = []
  const listen = (response: Response) => {
    if (response.url().includes("app.chat.") && response.ok()) answers.push(response.text())
  }
  await resetRateLimits()
  await noy.goto("about:blank")
  noy.on("response", listen)
  await noy.goto(chat)
  await expect(noy.getByRole("main").getByText("Hello Anna").last()).toBeVisible()
  await noy.waitForLoadState("networkidle")
  await search(noy, annaUser)
  await expect(noy.getByRole("main").getByText("Anna Tester").first()).toBeVisible()
  noy.off("response", listen)

  const told = { online: new Set<unknown>(), readAt: new Set<unknown>() }
  JSON.parse(`[${(await Promise.all(answers)).join(",")}]`, (key, value) => {
    if (value?.firstName === "Anna") told.online.add(value.isOnline)
    if (key === "otherLastReadAt") told.readAt.add(value)
    return value
  })
  return told
}

test("only a friend is told that someone is online and has read a message", async () => {
  await openChatBetween(noy, anna, annaUser)
  const chat = noy.url()
  await resetRateLimits()
  // The first message of a chat makes both pages load their lists again, which can hide "Seen". So this is the second.
  await composer(anna).fill("Hello Noy")
  await sendButton(anna).click()
  await expect(noy.getByRole("button", { name: /Anna Tester.*Hello Noy/ })).toBeVisible()
  await Promise.all([noy, anna].map((page) => page.reload({ waitUntil: "networkidle" })))

  await composer(noy).fill("Hello Anna")
  await sendButton(noy).click()
  await expect(noy.getByText("Seen")).toBeVisible()
  await expect(noy.getByRole("main").getByText("Online", { exact: true })).toBeVisible()
  const asFriend = await toldAboutAnna(chat)
  expect([...asFriend.online]).toEqual([true])
  expect([...asFriend.readAt]).toEqual([expect.any(String)])

  // Noy has the chat open while Anna removes them as a friend.
  await noy.goto(chat)
  await expect(noy.getByRole("main").getByText("Online", { exact: true })).toBeVisible()
  await anna.goto("/chat/friends")
  await anna.getByRole("button", { name: "Remove friend" }).click()
  await confirm(anna, "Remove Noy Tester from friends?", "Remove friend")
  await expect(noy.getByText("You can only message friends.")).toBeVisible()
  await expect(noy.getByRole("main").getByText("Offline", { exact: true })).toBeVisible()
  await expect(noy.getByText("Seen")).toHaveCount(0)

  const asStranger = await toldAboutAnna(chat)
  expect([...asStranger.online]).toEqual([false])
  expect([...asStranger.readAt]).toEqual([null])
})
