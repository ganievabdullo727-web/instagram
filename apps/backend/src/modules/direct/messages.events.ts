import { randomUUID } from 'node:crypto'
import type { LiveEvent } from '@instagram/shared'
import { sendEvent } from '../notifications/notifications.events.js'
import type { Chat } from './direct.data.js'

// Ба ҳамаи дигарони чат хабар медиҳем. Матнро браузер баъд худаш аз API мегирад.
export function sendChatEvent(kind: LiveEvent['kind'], actorId: string, chat: Chat) {
  for (const recipientId of chat.recipientIds) {
    sendEvent({ id: randomUUID(), kind, actorId, recipientId, targetId: chat.id })
  }
}
