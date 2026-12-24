import type { inferRouterOutputs } from "@trpc/server"
import type { AppRouter } from "@/server/server/trpc/trpc.router"

export type {
  MessageDeletedEventDto,
  MessageReactionEventDto,
  MessageReadEventDto,
  PresenceEventDto,
  TypingEventDto,
} from "@/server/modules/chat/conversations/conversations.type"

type ConversationsOutputs = inferRouterOutputs<AppRouter>["app"]["chat"]["conversations"]

export type Conversation = ConversationsOutputs["get"]
export type ChatMessage = ConversationsOutputs["sendMessage"]
export type MessagePage = ConversationsOutputs["listMessages"]
export type ChatUser = Conversation["participants"][number]
export type MessageReaction = ChatMessage["reactions"][number]
export type MessageReply = NonNullable<ChatMessage["replyTo"]>

/** A message the user sent that the server has not confirmed yet. */
export interface PendingMessage {
  clientMessageId: string
  conversationId: string
  content: string
  replyTo: MessageReply | null
  createdAt: string
  status: "sending" | "failed"
}

/** What a message bubble shows: a saved message, or a pending one. */
export interface ThreadMessage {
  key: string
  id: string | null
  content: string | null
  isMine: boolean
  isDeleted: boolean
  createdAt: string
  replyTo: MessageReply | null
  reactions: MessageReaction[]
  status: "sent" | "sending" | "failed"
  pending: PendingMessage | null
}
