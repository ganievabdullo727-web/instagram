// 003 · Dev 1 · Abdullo
export type FollowState = 'NONE' | 'PENDING' | 'ACCEPTED'

export type FollowRequest = {
  id: string
  user: UserCard
  createdAt: string
}

export type FollowRequestPage = { items: FollowRequest[]; nextCursor: string | null }

// Карточка человека для любых списков. Больше полей чужого профиля в списках не отдавайте.
export type UserCard = {
  id: string
  username: string
  fullName: string
  avatarId: string | null
}

export type UserCardPage = { items: UserCard[]; nextCursor: string | null }
