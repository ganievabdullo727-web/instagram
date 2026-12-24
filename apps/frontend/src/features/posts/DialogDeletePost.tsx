'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { Post } from '@instagram/shared'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { errorMessages } from '@/lib/error-messages'
import { deletePost } from './posts.api'

interface DialogDeletePostProps {
  post: Post
  onClose: () => void
}

export default function DialogDeletePost({ post, onClose }: DialogDeletePostProps) {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleDelete = async () => {
    if (saving) return
    setSaving(true)
    setError('')
    const code = await deletePost(post.id)
    if (code) {
      setSaving(false)
      return setError(errorMessages[code])
    }
    onClose()
    router.replace(post.archived ? '/archive' : '/profile/' + post.author.username)
    router.refresh()
  }

  return (
    <AlertDialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Удалить публикацию?</AlertDialogTitle>
          <AlertDialogDescription>
            Публикация исчезнет вместе с отметками «Нравится» и комментариями. Восстановить её будет
            нельзя.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={saving} className="h-11 md:h-9">
            Отмена
          </AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            disabled={saving}
            className="h-11 md:h-9"
            onClick={handleDelete}
          >
            {saving ? 'Удаление…' : 'Удалить'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
