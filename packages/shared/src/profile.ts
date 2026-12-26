// 002 · Dev 1 · Abdullo
import type { FollowState } from './access.js'

export type Gender = 'MALE' | 'FEMALE' | 'OTHER'

// То қабули заявка профили пӯшида танҳо ҳаминро медиҳад, 002-AC4.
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
  // Ман ба ӯ обунаам.
  followState: FollowState
  // Ӯ ба ман обуна аст: тугмаи «Подписаться в ответ», 003-AC15.
  followsMe: boolean
  isOwner: boolean
  // Ман ин одамро блок кардаам.
  blocked: boolean
  // Ӯ дар рӯйхати дӯстони наздики ман аст.
  closeFriend: boolean
  // false — «Это закрытый профиль», рӯйхатҳоро намепурсем.
  canSeeContent: boolean
  // canSeeContent false бошад — null.
  website: string | null
}

// Формаи танзим. Танҳо соҳиб мебинад.
export type ProfileSettings = {
  username: string
  fullName: string
  bio: string
  website: string
  gender: Gender | null
  isPrivate: boolean
  avatarId: string | null
}

// Як катаки сетка: профил, архив, Explore, нигоҳдошта.
export type GridItem = {
  id: string
  type: 'POST' | 'REEL'
  mediaId: string
  mediaKind: 'IMAGE' | 'VIDEO'
  // Аз як файл зиёд — нишонаи карусел.
  mediaCount: number
  createdAt: string
}

export type GridPage = { items: GridItem[]; nextCursor: string | null }
