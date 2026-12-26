'use client'

import { Button } from '@/components/ui/button'
import { useText } from '@/features/preferences/PreferencesProvider'

interface CommentMoreProps {
  empty: boolean
  error: string
  hasMore: boolean
  loading: boolean
  onLoad: () => void
}

// Охири рӯйхати комментарийҳо: холӣ, хато ё «боз нишон деҳ».
export default function CommentMore({ empty, error, hasMore, loading, onLoad }: CommentMoreProps) {
  const { t } = useText()
  return (
    <>
      {empty && !error && (
        <p className="text-sm text-muted-foreground">{t('Пока нет комментариев.')}</p>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {t(error)}
        </p>
      )}
      {(hasMore || error) && (
        <Button variant="ghost" className="min-h-11" disabled={loading} onClick={onLoad}>
          {loading && t('Загрузка…')}
          {!loading && t(error ? 'Повторить' : 'Показать ещё')}
        </Button>
      )}
    </>
  )
}
