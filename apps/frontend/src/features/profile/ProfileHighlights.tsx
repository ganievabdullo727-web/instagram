'use client'

import { useEffect, useId, useState } from 'react'
import { useText } from '@/features/preferences/PreferencesProvider'
import AddHighlight from './AddHighlight'
import HighlightItem from './HighlightItem'
import { getHighlights, type Highlight } from './highlights.api'

interface ProfileHighlightsProps {
  username: string
  isOwner: boolean
}

export default function ProfileHighlights({ username, isOwner }: ProfileHighlightsProps) {
  const { t } = useText()
  const heading = useId()
  // undefined — мехонем, null — хато.
  const [highlights, setHighlights] = useState<Highlight[] | null>()

  useEffect(() => {
    let active = true
    const load = async () => {
      const items = await getHighlights(username)
      if (active) setHighlights(items)
    }
    void load()
    return () => {
      active = false
    }
  }, [username])

  if (!isOwner && highlights !== null && !highlights?.length) return null
  return (
    <section aria-labelledby={heading} className="grid gap-1 px-3 pb-4 md:px-5">
      <h2 id={heading} className="text-sm font-semibold">
        {t('Актуальное')}
      </h2>
      {highlights === null && (
        <p role="alert" className="text-destructive">
          {t('Не удалось загрузить актуальное.')}
        </p>
      )}
      <div className="flex gap-2 overflow-x-auto p-1">
        {highlights?.map((el) => (
          <HighlightItem
            key={el.id}
            highlight={el}
            isOwner={isOwner}
            onDelete={(id) => setHighlights(highlights.filter((item) => item.id !== id))}
          />
        ))}
        {isOwner && highlights !== undefined && (
          <AddHighlight onAdd={(highlight) => setHighlights([highlight, ...(highlights ?? [])])} />
        )}
        {isOwner && highlights === undefined && <p role="status">{t('Загрузка…')}</p>}
      </div>
    </section>
  )
}
