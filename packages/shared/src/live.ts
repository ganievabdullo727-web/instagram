import type { UserCard } from './access.js'

export type Live = { id: string; title: string; startedAt: string; host: UserCard }

// Сигналҳои эфир. Соҳиб ба ҳар бинанда OFFER мефиристад, бинанда бо ANSWER ҷавоб медиҳад.
export type LiveSignal = {
  liveId: string
  kind: 'JOIN' | 'OFFER' | 'ANSWER' | 'COMMENT' | 'LIKE' | 'LEAVE'
  to?: string
  data?: string
}

// END — эфир тамом шуд, FULL — ҷой нест. Дар ин ду ҳолат user намеояд.
export type LiveSignalEvent = {
  liveId: string
  kind: LiveSignal['kind'] | 'END' | 'FULL'
  data?: string
  user?: UserCard
}
export type LiveCountEvent = { liveId: string; count: number }
