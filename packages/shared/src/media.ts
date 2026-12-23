// 013 · Dev 3 · Daler
export type MediaKind = 'IMAGE' | 'VIDEO' | 'AUDIO'

export type MediaPurpose = 'AVATAR' | 'POST' | 'STORY' | 'REEL' | 'MESSAGE'

export type UploadedMedia = { mediaId: string; kind: MediaKind }
