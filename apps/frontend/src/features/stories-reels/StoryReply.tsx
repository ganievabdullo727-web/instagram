'use client'

import { useState, type FormEvent } from 'react'
import { SendHorizontal } from 'lucide-react'
import { toast } from 'sonner'
import type { Story } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { openConversation, sendMessage } from '@/features/direct/direct.api'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'

const emojis = ['❤️', '😂', '😮', '😢', '👏', '🔥']

interface StoryReplyProps {
  story: Story
  onBusy: (open: boolean) => void
}

// Ҷавоб ё эмодзи ба Story. Ҳамчун паём ба чати автор меравад.
export default function StoryReply({ story, onBusy }: StoryReplyProps) {
  const { t } = useText()
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleOpen = (value: boolean) => {
    setOpen(value)
    onBusy(value)
  }

  const handleSend = async (value: string) => {
    if (!value || saving) return
    setSaving(true)
    setError('')
    const chat = await openConversation({ userId: story.author.id })
    const result =
      typeof chat === 'string'
        ? chat
        : await sendMessage(chat.id, { text: value, storyId: story.id })
    setSaving(false)
    if (typeof result === 'string') return setError(errorMessages[result])
    setText('')
    handleOpen(false)
    toast.success(t('Отправлено'))
  }

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    void handleSend(text.trim())
  }

  return (
    <div
      className="grid min-w-0 flex-1 gap-1"
      onFocus={() => handleOpen(true)}
      onBlur={(event) => {
        // Фокус ба эмодзи гузашт — ҳанӯз навишта истодааст.
        if (!event.currentTarget.contains(event.relatedTarget) && !text) handleOpen(false)
      }}
    >
      {error && (
        <p role="alert" className="text-sm">
          {t(error)}
        </p>
      )}
      {open && (
        <div role="group" aria-label={t('Быстрая реакция')} className="flex">
          {emojis.map((el) => (
            <Button
              key={el}
              variant="ghost"
              size="icon"
              className="size-11 text-2xl"
              aria-label={t('Реакция {emoji}', { emoji: el })}
              disabled={saving}
              onClick={() => handleSend(el)}
            >
              {el}
            </Button>
          ))}
        </div>
      )}
      <form className="flex gap-1" onSubmit={handleSubmit}>
        <Input
          aria-label={t('Ответить на историю')}
          placeholder={t('Ответить {name}…', { name: story.author.username })}
          className="h-11 min-w-0 rounded-full border-white/60 bg-black/40 px-4 text-base md:text-sm"
          maxLength={2000}
          readOnly={saving}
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
            disabled={saving}
          >
            <SendHorizontal className="size-6" />
          </Button>
        )}
      </form>
    </div>
  )
}
