'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { Heart, SendHorizontal } from 'lucide-react'
import type { LiveSignalEvent, UserCard } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import UserAvatar from '@/features/interface/UserAvatar'
import { socket } from '@/features/notifications/live-events'
import { useText } from '@/features/preferences/PreferencesProvider'
import { sendSignal } from './live.api'

type LiveComment = { id: string; user: UserCard; text: string }

// Дар экран чанд комментарии охирин мемонад.
const maxComments = 30

interface LiveChatProps {
  liveId: string
}

// Комментарийҳо ва дилҳо болои видео. Дар база навишта намешаванд.
export default function LiveChat({ liveId }: LiveChatProps) {
  const { t } = useText()
  const [comments, setComments] = useState<LiveComment[]>([])
  const [likes, setLikes] = useState(0)
  const [text, setText] = useState('')

  useEffect(() => {
    const handleSignal = ({ liveId: id, kind, user, data }: LiveSignalEvent) => {
      if (id !== liveId || !user) return
      if (kind === 'LIKE') setLikes((prev) => prev + 1)
      if (kind !== 'COMMENT' || !data) return
      const comment = { id: crypto.randomUUID(), user, text: data }
      setComments((prev) => [comment, ...prev].slice(0, maxComments))
    }
    socket.on('live', handleSignal)
    return () => {
      socket.off('live', handleSignal)
    }
  }, [liveId])

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    if (!text.trim()) return
    sendSignal({ liveId, kind: 'COMMENT', data: text.trim() })
    setText('')
  }

  return (
    <div className="absolute inset-x-0 bottom-0 grid gap-2 bg-black/40 p-3">
      <ul
        aria-label={t('Комментарии')}
        aria-live="polite"
        className="flex max-h-48 flex-col-reverse gap-2 overflow-y-auto"
      >
        {comments.map((el) => (
          <li key={el.id} className="flex items-start gap-2">
            <UserAvatar user={el.user} className="size-7" />
            <p className="min-w-0 wrap-anywhere">
              <span className="font-semibold">{el.user.username}</span> {el.text}
            </p>
          </li>
        ))}
      </ul>
      <form className="flex items-center gap-1" onSubmit={handleSubmit}>
        <Input
          aria-label={t('Добавьте комментарий')}
          placeholder={t('Добавьте комментарий') + '…'}
          maxLength={300}
          className="h-11 min-w-0 rounded-full border-white/60 bg-black/40 px-4 text-base md:text-sm"
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        {text.trim() && (
          <Button
            type="submit"
            variant="ghost"
            size="icon"
            className="size-11"
            aria-label={t('Отправить')}
          >
            <SendHorizontal className="size-6" />
          </Button>
        )}
        <Button
          type="button"
          variant="ghost"
          className="h-11 gap-1 px-2 tabular-nums"
          aria-label={t('Нравится')}
          onClick={() => sendSignal({ liveId, kind: 'LIKE' })}
        >
          {/* key нав — дил аз нав «мезанад» */}
          <Heart key={likes} className="size-6 animate-in fill-like text-like zoom-in-50" />
          {likes > 0 && likes}
        </Button>
      </form>
    </div>
  )
}
