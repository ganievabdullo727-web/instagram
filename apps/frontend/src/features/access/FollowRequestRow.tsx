'use client'

import { useState } from 'react'
import Link from 'next/link'
import type { FollowRequest } from '@instagram/shared'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { errorMessages } from '@/lib/error-messages'
import { answerFollowRequest } from './access.api'

interface FollowRequestRowProps {
  request: FollowRequest
  onAnswer: () => void
}
export default function FollowRequestRow({ request, onAnswer }: FollowRequestRowProps) {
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
      {/* Профиль */}
      <Link
        href={'/profile/' + user.username}
        className="flex min-h-11 min-w-28 flex-1 items-center gap-2"
      >
        <Avatar className="size-9">
          {user.avatarId && <AvatarImage src={'/api/media/' + user.avatarId} alt="" />}
          <AvatarFallback>{user.username.slice(0, 1).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="truncate font-semibold">{user.username}</p>
          <p className="truncate text-muted-foreground">{user.fullName}</p>
        </div>
      </Link>
      {/* Решение */}
      <div className="ml-auto flex gap-2">
        <Button
          type="button"
          className="min-h-11 px-3 text-sm font-semibold md:min-h-9"
          disabled={saving}
          onClick={() => handleAnswer(false)}
        >
          Подтвердить
        </Button>
        <Button
          type="button"
          variant="secondary"
          className="min-h-11 px-3 font-semibold md:min-h-9"
          disabled={saving}
          onClick={() => handleAnswer(true)}
        >
          Удалить
        </Button>
      </div>
      {error && (
        <p className="w-full text-destructive" role="alert">
          {error}
        </p>
      )}
    </article>
  )
}
