import type { Locale } from "@workspace/shared/locale/common"
import type { ChatMessage, Conversation, PendingMessage, ThreadMessage } from "./conversations.types"
import { addDays, dayKey, formatDateOnly, todayDateOnly } from "@/lib/dates/dates"
import { createDateFormat, intlLocale } from "@/lib/i18n/intl-format"

/** Id that makes a retried send idempotent on the server. */
export function createClientMessageId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID()
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const picked = parts.length > 1 ? [parts[0] ?? "", parts[parts.length - 1] ?? ""] : parts
  return picked.map((part) => Array.from(part)[0] ?? "").join("").toUpperCase() || "?"
}

export function isSameDay(a: string, b: string): boolean {
  return dayKey(a) === dayKey(b)
}

export function formatMessageTime(iso: string, locale: Locale): string {
  return createDateFormat(intlLocale(locale), { hour: "2-digit", minute: "2-digit" }).format(new Date(iso))
}

/** "Today", "Yesterday" or a full date, for the separators between days. */
export function formatDayLabel(iso: string, labels: { today: string; yesterday: string }): string {
  const day = dayKey(iso)
  const today = todayDateOnly()
  if (day === today) return labels.today
  if (day === addDays(today, -1)) return labels.yesterday
  return formatDateOnly(day)
}

/** Time for today's messages, a short date otherwise (conversation list). */
export function formatListTime(iso: string | null, locale: Locale): string {
  if (!iso) return ""
  if (dayKey(iso) === todayDateOnly()) return formatMessageTime(iso, locale)
  return createDateFormat(intlLocale(locale), { day: "numeric", month: "short" }).format(new Date(iso))
}

/** One line for the last message of a conversation. */
export function getMessagePreview(message: ChatMessage | null, labels: { deleted: string; you: string }): string {
  if (!message) return ""
  const text = message.isDeleted ? labels.deleted : message.content ?? ""
  return message.isMine ? `${labels.you}: ${text}` : text
}

/** Most recent activity first. */
export function sortConversations(list: Conversation[]): Conversation[] {
  return [...list].sort((a, b) => (b.lastMessageAt ?? "").localeCompare(a.lastMessageAt ?? ""))
}

export function toThreadMessage(message: ChatMessage): ThreadMessage {
  return {
    key: message.id,
    id: message.id,
    content: message.content,
    isMine: message.isMine,
    isDeleted: message.isDeleted,
    createdAt: message.createdAt,
    replyTo: message.replyTo,
    reactions: message.reactions,
    status: "sent",
    pending: null,
  }
}

export function pendingToThreadMessage(pending: PendingMessage): ThreadMessage {
  return {
    key: `pending-${pending.clientMessageId}`,
    id: null,
    content: pending.content,
    isMine: true,
    isDeleted: false,
    createdAt: pending.createdAt,
    replyTo: pending.replyTo,
    reactions: [],
    status: pending.status,
    pending,
  }
}
