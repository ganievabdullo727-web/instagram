'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Heart } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useText } from '@/features/preferences/PreferencesProvider'
import { cn } from '@/lib/utils'
import { errorMessages } from '@/lib/error-messages'
import { toggleReelLike, toggleStoryLike } from './stories-reels.api'

interface LikeButtonProps {
  id: string
  type: 'STORY' | 'REEL'
  initialLiked: boolean
  likeCount?: number
  onUnavailable?: () => void
}

export default function LikeButton({
  id,
  type,
  initialLiked,
  likeCount,
  onUnavailable,
}: LikeButtonProps) {
  const { t } = useText()
  const router = useRouter()
  const [liked, setLiked] = useState(initialLiked)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  let count = likeCount
  if (count !== undefined && liked !== initialLiked) count += liked ? 1 : -1

  const handleLike = async () => {
    if (saving) return
    setSaving(true)
    setError('')
    const code =
      type === 'STORY' ? await toggleStoryLike(id, liked) : await toggleReelLike(id, liked)
    setSaving(false)
    if (code) {
      if (code === 'NOT_FOUND' || code === 'FORBIDDEN') {
        if (onUnavailable) return onUnavailable()
        router.refresh()
      }
      return setError(errorMessages[code])
    }
    setLiked(!liked)
    if (type === 'STORY') router.refresh()
  }

  return (
    <div className="flex flex-col items-center">
      <Button
        variant="ghost"
        size="icon"
        className="size-11"
        aria-pressed={liked}
        aria-label={t(liked ? 'Убрать отметку «Нравится»' : 'Нравится')}
        disabled={saving}
        onClick={handleLike}
      >
        <Heart className={cn('size-6', liked && 'fill-like text-like')} />
      </Button>
      {count !== undefined && <span className="text-xs">{count}</span>}
      {error && (
        <p role="alert" className="text-destructive">
          {t(error)}
        </p>
      )}
    </div>
  )
}
