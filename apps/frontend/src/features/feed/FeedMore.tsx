'use client'

import { useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'

interface FeedMoreProps {
  saving: boolean
  error: string
  onLoadMore: () => void
}

export default function FeedMore({ saving, error, onLoadMore }: FeedMoreProps) {
  const more = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!more.current || saving || error) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) onLoadMore()
    })
    observer.observe(more.current)
    return () => observer.disconnect()
  }, [saving, error, onLoadMore])

  return (
    <Button
      ref={more}
      variant="ghost"
      className="h-11 md:h-9"
      disabled={saving}
      onClick={onLoadMore}
    >
      {saving && 'Загрузка…'}
      {!saving && (error ? 'Повторить' : 'Следующие публикации')}
    </Button>
  )
}
