import type { AttachmentSource } from "@workspace/shared/schema/chat"
import type { RouterOutputs } from "@/lib/trpc/types"

export type {
  MessageDeletedEventDto,
  MessageReactionEventDto,
  MessageReadEventDto,
  PresenceEventDto,
  TypingEventDto,
} from "@/server/modules/chat/conversations/conversations.type"

type ConversationsOutputs = RouterOutputs["app"]["chat"]["conversations"]

export type Conversation = ConversationsOutputs["get"]
export type ChatMessage = ConversationsOutputs["sendMessage"]
export type MessagePage = ConversationsOutputs["listMessages"]
export type ChatUser = Conversation["participants"][number]
export type MessageReaction = ChatMessage["reactions"][number]
export type MessageReply = NonNullable<ChatMessage["replyTo"]>
export type MessageAttachment = ChatMessage["attachments"][number]
export type LibraryItem = RouterOutputs["app"]["media"]["listLibrary"]["items"][number]

/** A photo or video chosen for a message that is not sent yet. */
export interface DraftAttachment {
  key: string
  source: AttachmentSource
  /** null until the upload is finished. */
  assetId: string | null
  kind: MessageAttachment["kind"]
  fileName: string
  /** A small picture to show; null for a video. */
  previewUrl: string | null
  /** 0 to 100. */
  progress: number
  status: "uploading" | "ready" | "failed"
  error: string | null
  saveToLibrary: boolean
  /** To upload it again; null for a file of the library. */
  file: File | null
}

/** A photo or video in a message bubble. */
export interface ThreadAttachment {
  key: string
  kind: MessageAttachment["kind"]
  /** null: there is nothing to show yet (a video still being sent). */
  url: string | null
  fileName: string
  width: number | null
  height: number | null
}

/** A message the user sent that the server has not confirmed yet. */
export interface PendingMessage {
  clientMessageId: string
  conversationId: string
  content: string
  attachments: DraftAttachment[]
  replyTo: MessageReply | null
  createdAt: string
  status: "sending" | "failed"
}

/** What a message bubble shows: a saved message, or a pending one. */
export interface ThreadMessage {
  key: string
  id: string | null
  type: ChatMessage["type"]
  content: string | null
  attachments: ThreadAttachment[]
  isMine: boolean
  isDeleted: boolean
  createdAt: string
  replyTo: MessageReply | null
  reactions: MessageReaction[]
  status: "sent" | "sending" | "failed"
  pending: PendingMessage | null
}
