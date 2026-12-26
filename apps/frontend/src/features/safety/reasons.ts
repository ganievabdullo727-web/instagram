import type { ReportReason } from '@instagram/shared'

// Сабабҳои жалоба. Ҳамин рӯйхатро админка ҳам нишон медиҳад.
export const reasons: { id: ReportReason; label: string }[] = [
  { id: 'SPAM', label: 'Спам' },
  { id: 'ABUSE', label: 'Оскорбления или травля' },
  { id: 'NUDITY', label: 'Обнажённое тело' },
  { id: 'VIOLENCE', label: 'Насилие' },
  { id: 'FAKE', label: 'Чужой или фальшивый аккаунт' },
  { id: 'OTHER', label: 'Другое' },
]
