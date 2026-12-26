'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { FollowState } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import DialogEndFollow from './DialogEndFollow'
import { toggleFollow } from './access.api'

interface FollowButtonProps {
  userId: string
  username: string
  followState: FollowState
  followsMe: boolean
}

export default function FollowButton({
  userId,
  username,
  followState,
  followsMe,
}: FollowButtonProps) {
  const { t } = useText()
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const handleFollow = async () => {
    setSaving(true)
    const code = await toggleFollow(userId, false)
    setSaving(false)
    if (code) return setError(errorMessages[code])
    setError('')
    router.refresh()
  }
  if (followState !== 'NONE')
    return (
      <DialogEndFollow
        userId={userId}
        username={username}
        action={followState === 'PENDING' ? 'cancel' : 'unfollow'}
      />
    )
  return (
    <>
      <Button
        type="button"
        disabled={saving}
        onClick={handleFollow}
        className="min-h-11 w-full text-sm font-semibold md:min-h-9"
      >
        {t(followsMe ? 'Подписаться в ответ' : 'Подписаться')}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {t(error)}
        </p>
      )}
    </>
  )
}
