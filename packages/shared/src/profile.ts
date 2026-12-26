// 002 · Dev 1 · Abdullo
import type { FollowState } from './access.js'

export type Gender = 'MALE' | 'FEMALE' | 'OTHER'

// До одобрения заявки закрытый профиль отдаёт только эти поля, 002-AC4.
export type Profile = {
  id: string
  username: string
  fullName: string
  bio: string
  avatarId: string | null
  isPrivate: boolean
  postCount: number
  followerCount: number
  followingCount: number
  // Я подписан на него.
  followState: FollowState
  // Он подписан на меня: кнопка «Подписаться в ответ», 003-AC15.
  followsMe: boolean
  isOwner: boolean
  // Ман ин одамро блок кардаам.
  blocked: boolean
  // Ӯ дар рӯйхати дӯстони наздики ман аст.
  closeFriend: boolean
  // false — показать «Это закрытый профиль», списки не запрашивать.
  canSeeContent: boolean
  // null, пока canSeeContent равно false.
  website: string | null
}

// Форма настроек. Видит только владелец.
export type ProfileSettings = {
  username: string
  fullName: string
  bio: string
  website: string
  gender: Gender | null
  isPrivate: boolean
  avatarId: string | null
}

// Одна клетка сетки: профиль, архив, Explore, сохранённое.
export type GridItem = {
  id: string
  type: 'POST' | 'REEL'
  mediaId: string
  mediaKind: 'IMAGE' | 'VIDEO'
  // Больше одного файла — значок карусели.
  mediaCount: number
  createdAt: string
}

export type GridPage = { items: GridItem[]; nextCursor: string | null }
