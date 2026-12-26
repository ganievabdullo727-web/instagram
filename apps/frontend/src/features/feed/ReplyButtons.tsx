'use client'

import { Button } from '@/components/ui/button'
import { useText } from '@/features/preferences/PreferencesProvider'

interface ReplyButtonsProps {
  open: boolean
  loading: boolean
  hasMore: boolean
  onToggle: () => void
  onLoad: () => void
}

// Зери комментарий: «Ответить» ва «Показать ответы».
export default function ReplyButtons({
  open,
  loading,
  hasMore,
  onToggle,
  onLoad,
}: ReplyButtonsProps) {
  const { t } = useText()
  const className = 'h-11 px-1 text-xs text-muted-foreground md:h-8'
  return (
    <div className="flex flex-wrap gap-x-2">
      <Button variant="ghost" size="sm" className={className} onClick={onToggle}>
        {t(open ? 'Отмена' : 'Ответить')}
      </Button>
      {hasMore && (
        <Button variant="ghost" size="sm" className={className} disabled={loading} onClick={onLoad}>
          {t(loading ? 'Загрузка…' : 'Показать ответы')}
        </Button>
      )}
    </div>
  )
}
