"use client"

import { useEffect, useRef, useState } from "react"
import { realtimeClient, useRealtimeEvent } from "@/lib/realtime"
import { CHAT_CLIENT_EVENTS, CHAT_SERVER_EVENTS, CHAT_TYPING_TIMEOUT_MS } from "@/server/packages/schema/chat"
import { TYPING_SEND_INTERVAL_MS } from "../conversations.constants"
import type { ChatMessage, TypingEventDto } from "../conversations.types"

/** Who is typing in a conversation, and a function to tell the others that I am typing. */
export function useTyping(conversationId: string) {
  const [typingUserIds, setTypingUserIds] = useState<string[]>([])
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>())
  const lastSentAt = useRef(0)

  const stop = (userId: string) => {
    const timer = timers.current.get(userId)
    if (timer) clearTimeout(timer)
    timers.current.delete(userId)
    setTypingUserIds((ids) => (ids.includes(userId) ? ids.filter((id) => id !== userId) : ids))
  }

  useEffect(() => {
    const pending = timers.current
    return () => {
      for (const timer of pending.values()) clearTimeout(timer)
      pending.clear()
      setTypingUserIds([])
      // Leaving the conversation while typing: tell the others it stopped.
      if (lastSentAt.current > 0) {
        realtimeClient.send(CHAT_CLIENT_EVENTS.TYPING, { conversationId, isTyping: false })
        lastSentAt.current = 0
      }
    }
  }, [conversationId])

  useRealtimeEvent<TypingEventDto>(CHAT_SERVER_EVENTS.TYPING, (event) => {
    if (event.conversationId !== conversationId) return
    if (!event.isTyping) return stop(event.userId)
    const previous = timers.current.get(event.userId)
    if (previous) clearTimeout(previous)
    timers.current.set(event.userId, setTimeout(() => stop(event.userId), CHAT_TYPING_TIMEOUT_MS))
    setTypingUserIds((ids) => (ids.includes(event.userId) ? ids : [...ids, event.userId]))
  })

  // A message from someone means they stopped typing.
  useRealtimeEvent<ChatMessage>(CHAT_SERVER_EVENTS.MESSAGE_NEW, (message) => {
    if (message.conversationId === conversationId && message.senderId) stop(message.senderId)
  })

  const notifyTyping = (isTyping: boolean) => {
    const now = Date.now()
    if (isTyping) {
      if (now - lastSentAt.current < TYPING_SEND_INTERVAL_MS) return
      lastSentAt.current = now
    } else {
      if (lastSentAt.current === 0) return
      lastSentAt.current = 0
    }
    realtimeClient.send(CHAT_CLIENT_EVENTS.TYPING, { conversationId, isTyping })
  }

  return { typingUserIds, notifyTyping }
}
