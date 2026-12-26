'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { ErrorCode, Post, UpdatePostInput } from '@instagram/shared'
import { toast } from 'sonner'
import { useText } from '@/features/preferences/PreferencesProvider'
import { copyLink } from '@/features/share/share'
import { errorMessages } from '@/lib/error-messages'
import DialogDeletePost from './DialogDeletePost'
import DialogEditCaption from './DialogEditCaption'
import PostMenuDesktop from './PostMenuDesktop'
import PostMenuMobile from './PostMenuMobile'
import { togglePostArchive } from './posts.api'

interface PostMenuProps {
  post: Post
  onSave: (input: UpdatePostInput) => Promise<ErrorCode | undefined>
  onShare: (link?: string) => void
}

// Менюи соҳиби пост. Дар телефон рӯйхат, дар компютер равзана.
export default function PostMenu({ post, onSave, onShare }: PostMenuProps) {
  const { t } = useText()
  const router = useRouter()
  const [open, setOpen] = useState<'mobile' | 'desktop' | null>(null)
  const [dialog, setDialog] = useState<'edit' | 'delete' | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleOpen = (target: 'mobile' | 'desktop', value: boolean) => {
    // Ҳангоми сабт меню кушода мемонад, то хато намоён бошад.
    if (saving) return
    setError('')
    setOpen(value ? target : null)
  }

  const handleDialog = (value: 'edit' | 'delete') => {
    setOpen(null)
    setDialog(value)
  }

  const handleSave = async (input: UpdatePostInput) => {
    if (saving) return
    setSaving(true)
    setError('')
    const code = await onSave(input)
    setSaving(false)
    if (code) return setError(errorMessages[code])
    setOpen(null)
  }

  const handleArchive = async () => {
    if (saving) return
    setSaving(true)
    setError('')
    const code = await togglePostArchive(post.id, post.archived)
    setSaving(false)
    if (code) return setError(errorMessages[code])
    setOpen(null)
    if (post.archived) router.refresh()
    else router.replace('/archive')
  }

  const handleCopy = async () => {
    const link = await copyLink('/p/' + post.id)
    setOpen(null)
    if (link) return onShare(link)
    toast.success(t('Ссылка скопирована'))
  }

  const actions = [
    { id: 'delete', label: 'Удалить', onSelect: () => handleDialog('delete') },
    {
      id: 'archive',
      label: post.archived ? 'Восстановить' : 'Архивировать',
      onSelect: handleArchive,
    },
    { id: 'edit', label: 'Редактировать', onSelect: () => handleDialog('edit') },
    {
      id: 'likes',
      label: post.hideLikes
        ? 'Показывать число отметок «Нравится»'
        : 'Скрыть число отметок «Нравится» от других',
      onSelect: () => handleSave({ hideLikes: !post.hideLikes }),
    },
    {
      id: 'comments',
      label: post.commentsDisabled ? 'Включить комментарии' : 'Выключить комментарии',
      onSelect: () => handleSave({ commentsDisabled: !post.commentsDisabled }),
    },
    {
      id: 'share',
      label: 'Поделиться…',
      onSelect: () => {
        setOpen(null)
        onShare()
      },
    },
    { id: 'copy', label: 'Копировать ссылку', onSelect: handleCopy },
  ]

  return (
    <>
      <PostMenuMobile
        actions={actions}
        open={open === 'mobile'}
        saving={saving}
        error={error}
        onOpenChange={(value) => handleOpen('mobile', value)}
      />
      <PostMenuDesktop
        actions={actions}
        open={open === 'desktop'}
        saving={saving}
        error={error}
        onOpenChange={(value) => handleOpen('desktop', value)}
      />
      {dialog === 'edit' && (
        <DialogEditCaption post={post} onSave={onSave} onClose={() => setDialog(null)} />
      )}
      {dialog === 'delete' && <DialogDeletePost post={post} onClose={() => setDialog(null)} />}
    </>
  )
}
