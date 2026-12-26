'use client'

import { useState } from 'react'
import { Ellipsis } from 'lucide-react'
import type { ErrorCode, Message, UserCard } from '@instagram/shared'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import MediaView from '@/features/media/MediaView'
import { getMediaUrl } from '@/features/media/media.api'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import { cn } from '@/lib/utils'
import { deleteMessage, removeReaction, setReaction } from './direct.api'
import { isSingleEmoji, reactionEmojis } from './emoji'
import SharedPost from './SharedPost'
import SnapshotMessage from './SnapshotMessage'

interface MessageRowProps {
  message: Message
  // Последнее сообщение подряд от одного человека: только у него аватар, как на снимке чата.
  isLast: boolean
  userId: string
  partner: UserCard
  canSend: boolean
  onChange: () => void
}

export default function MessageRow({
  message,
  isLast,
  userId,
  partner,
  canSend,
  onChange,
}: MessageRowProps) {
  const { t } = useText()
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const isMine = message.senderId === userId
  const isBig = isSingleEmoji(message.text)
  const myEmoji = message.reactions.find((el) => el.userId === userId)?.emoji

  // Сообщает чату об успехе и показывает причину отказа у этого же сообщения.
  const finish = (code: ErrorCode | undefined) => {
    setSaving(false)
    if (code) return setError(errorMessages[code])
    setError('')
    setOpen(false)
    onChange()
  }

  const handleReaction = async (emoji: string) => {
    if (saving) return
    setSaving(true)
    const isSame = emoji === myEmoji
    finish(isSame ? await removeReaction(message.id) : await setReaction(message.id, { emoji }))
  }

  const handleDelete = async () => {
    setSaving(true)
    finish(await deleteMessage(message.id))
  }

  return (
    <article
      aria-label={
        isMine ? t('Ваше сообщение') : t('Сообщение от {name}', { name: partner.username })
      }
      className={cn('group flex items-end gap-2', isMine && 'flex-row-reverse', isLast && 'pb-2')}
    >
      {!isMine && (
        <Avatar className={cn('size-7', !isLast && 'invisible')}>
          {partner.avatarId && <AvatarImage src={getMediaUrl(partner.avatarId)} alt="" />}
          <AvatarFallback>{partner.username.slice(0, 1).toUpperCase()}</AvatarFallback>
        </Avatar>
      )}
      <div
        className={cn('flex max-w-[75%] min-w-0 flex-col', isMine ? 'items-end' : 'items-start')}
      >
        {/* Содержимое */}
        {message.text && (
          <p
            className={cn(
              'max-w-full wrap-anywhere whitespace-pre-wrap',
              isBig && 'text-5xl leading-tight',
              !isBig && 'rounded-[20px] px-3 py-2 text-[15px] leading-5',
              !isBig && isMine && 'bg-primary text-primary-foreground',
              !isBig && !isMine && 'bg-secondary text-secondary-foreground',
            )}
          >
            {message.text}
          </p>
        )}
        {message.snapshot && (
          <SnapshotMessage message={message} isMine={isMine} onChange={onChange} />
        )}
        {message.mediaId && message.mediaKind === 'IMAGE' && !message.snapshot && (
          <a
            href={getMediaUrl(message.mediaId)}
            target="_blank"
            rel="noreferrer"
            className="block w-50"
          >
            <MediaView mediaId={message.mediaId} kind="IMAGE" alt={t('Фото, открыть')} />
          </a>
        )}
        {message.mediaId && message.mediaKind === 'AUDIO' && (
          <div className="w-64 max-w-full">
            <MediaView mediaId={message.mediaId} kind="AUDIO" alt={t('Голосовое сообщение')} />
          </div>
        )}
        {message.postId && <SharedPost postId={message.postId} />}
        {/* Реакции */}
        {message.reactions.length > 0 && (
          <p
            aria-label={t('Реакции: {emoji}', {
              emoji: message.reactions.map((el) => el.emoji).join(' '),
            })}
            className="z-10 -mt-1.5 rounded-full border-2 border-background bg-secondary px-1.5 text-sm"
          >
            {message.reactions.map((el) => (
              <span key={el.userId}>{el.emoji}</span>
            ))}
          </p>
        )}
        {error && !open && (
          <p role="alert" className="text-sm text-destructive">
            {t(error)}
          </p>
        )}
      </div>
      {/* Действия */}
      {(isMine || canSend || myEmoji) && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t('Действия с сообщением')}
              className="size-11 self-center text-muted-foreground focus-visible:opacity-100 data-[state=open]:opacity-100 md:size-9 md:opacity-0 md:group-hover:opacity-100"
            >
              <Ellipsis />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align={isMine ? 'end' : 'start'} className="w-auto">
            <DropdownMenuGroup className="flex">
              {reactionEmojis
                .filter((el) => canSend || el === myEmoji)
                .map((el) => (
                  <DropdownMenuItem
                    key={el}
                    aria-label={t(el === myEmoji ? 'Убрать реакцию {emoji}' : 'Реакция {emoji}', {
                      emoji: el,
                    })}
                    className={cn(
                      'size-11 justify-center text-2xl md:size-9',
                      el === myEmoji && 'bg-accent',
                    )}
                    onSelect={() => handleReaction(el)}
                  >
                    {el}
                  </DropdownMenuItem>
                ))}
            </DropdownMenuGroup>
            {isMine && (
              <DropdownMenuItem
                variant="destructive"
                className="min-h-11 md:min-h-9"
                onSelect={() => setOpen(true)}
              >
                {t('Отменить отправку')}
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {/* Подтверждение отмены */}
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('Отменить отправку сообщения?')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('Оно исчезнет у вас и у собеседника.')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {error && (
            <p role="alert" className="text-destructive">
              {t(error)}
            </p>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>{t('Оставить')}</AlertDialogCancel>
            <Button variant="destructive" disabled={saving} onClick={handleDelete}>
              {t('Отменить отправку')}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </article>
  )
}
