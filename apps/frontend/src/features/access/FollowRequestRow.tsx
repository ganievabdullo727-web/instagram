'use client'

import { useState } from 'react'
import Link from 'next/link'
import type { FollowRequest } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import UserAvatar from '@/features/interface/UserAvatar'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import { answerFollowRequest } from './access.api'

interface FollowRequestRowProps {
  request: FollowRequest
  onAnswer: () => void
}
export default function FollowRequestRow({ request, onAnswer }: FollowRequestRowProps) {
  const { t } = useText()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const user = request.user
  const handleAnswer = async (rejected: boolean) => {
    setSaving(true)
    const code = await answerFollowRequest(request.id, rejected)
    setSaving(false)
    if (code) return setError(errorMessages[code])
    onAnswer()
  }
  return (
    <article aria-label={user.username} className="flex flex-wrap items-center gap-2 px-4 py-2">
      {/* Профил */}
      <Link
        href={'/profile/' + user.username}
        className="flex min-h-11 min-w-28 flex-1 items-center gap-2"
      >
        <UserAvatar user={user} className="size-9" />
        <div className="min-w-0">
          <p className="truncate font-semibold">{user.username}</p>
          <p className="truncate text-muted-foreground">{user.fullName}</p>
        </div>
      </Link>
      {/* Қабул ё рад */}
      <div className="ml-auto flex gap-2">
        <Button
          type="button"
          className="min-h-11 px-3 text-sm font-semibold md:min-h-9"
          disabled={saving}
          onClick={() => handleAnswer(false)}
        >
          {t('Подтвердить')}
        </Button>
        <Button
          type="button"
          variant="secondary"
          className="min-h-11 px-3 font-semibold md:min-h-9"
          disabled={saving}
          onClick={() => handleAnswer(true)}
        >
          {t('Удалить')}
        </Button>
      </div>
      {error && (
        <p className="w-full text-destructive" role="alert">
          {t(error)}
        </p>
      )}
    </article>
  )
}
