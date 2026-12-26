'use client'

import type { Message } from '@instagram/shared'
import RichText from '@/features/interface/RichText'
import MediaView from '@/features/media/MediaView'
import { getMediaUrl } from '@/features/media/media.api'
import { useText } from '@/features/preferences/PreferencesProvider'
import { cn } from '@/lib/utils'
import CapsuleMessage from './CapsuleMessage'
import { isSingleEmoji } from './emoji'
import SharedContent from './SharedContent'
import SnapshotMessage from './SnapshotMessage'

interface MessageBodyProps {
  message: Message
  isMine: boolean
  userId: string
  onChange: () => void
}

// Дохили паём: матн, сурат, овоз, пост, Reel ё Story.
export default function MessageBody({ message, isMine, userId, onChange }: MessageBodyProps) {
  const { t } = useText()
  const { text, mediaId, mediaKind, replyTo, postId, reelId, storyId } = message
  const isBig = isSingleEmoji(text)

  let quote = replyTo?.text
  if (replyTo && !quote) {
    quote = t('Сообщение')
    if (replyTo.mediaKind === 'IMAGE') quote = t('Фото')
    if (replyTo.mediaKind === 'AUDIO') quote = t('Голосовое сообщение')
  }

  return (
    <>
      {message.forwarded && <p className="px-3 text-xs text-muted-foreground">{t('Переслано')}</p>}
      {storyId && text && (
        <p className="px-3 text-xs text-muted-foreground">{t('Ответ на историю')}</p>
      )}
      {replyTo && (
        <div className="mb-0.5 max-w-full border-l-2 border-primary px-2 text-sm text-muted-foreground">
          <p className="text-xs font-semibold">
            {t(replyTo.senderId === userId ? 'Ответ вам' : 'Ответ')}
          </p>
          <p className="truncate">{quote}</p>
        </div>
      )}
      {message.openAt && <CapsuleMessage message={message} onOpen={onChange} />}
      {postId && <SharedContent key={postId} type="POST" id={postId} />}
      {reelId && <SharedContent key={reelId} type="REEL" id={reelId} />}
      {storyId && <SharedContent key={storyId} type="STORY" id={storyId} />}
      {text && (
        <p
          className={cn(
            'max-w-full wrap-anywhere whitespace-pre-wrap',
            isBig && 'text-5xl leading-tight',
            !isBig && 'rounded-[20px] px-3 py-2 text-[15px] leading-5',
            !isBig &&
              isMine &&
              'bg-primary text-primary-foreground [&_a]:text-inherit [&_a]:underline',
            !isBig && !isMine && 'bg-secondary text-secondary-foreground',
          )}
        >
          <RichText text={text} />
        </p>
      )}
      {message.snapshot && (
        <SnapshotMessage message={message} isMine={isMine} onChange={onChange} />
      )}
      {mediaId && mediaKind === 'IMAGE' && !message.snapshot && (
        <a href={getMediaUrl(mediaId)} target="_blank" rel="noreferrer" className="block w-50">
          <MediaView mediaId={mediaId} kind="IMAGE" alt={t('Фото, открыть')} />
        </a>
      )}
      {mediaId && mediaKind === 'AUDIO' && (
        <div className="w-64 max-w-full">
          <MediaView mediaId={mediaId} kind="AUDIO" alt={t('Голосовое сообщение')} />
        </div>
      )}
    </>
  )
}
