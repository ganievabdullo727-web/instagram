'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { SquarePlus } from 'lucide-react'
import type { UploadedMedia } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import MediaPicker from '@/features/media/MediaPicker'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import { cn } from '@/lib/utils'
import CreatePostHeader, { type Step } from './CreatePostHeader'
import DialogDiscardPost from './DialogDiscardPost'
import PostCaptionForm from './PostCaptionForm'
import PostCarousel from './PostCarousel'
import { createPost } from './posts.api'

export default function CreatePostPage() {
  const { t } = useText()
  const router = useRouter()
  const [open, setOpen] = useState(true)
  const [confirm, setConfirm] = useState(false)
  const [step, setStep] = useState<Step>('select')
  const [items, setItems] = useState<UploadedMedia[]>([])
  const [pickerKey, setPickerKey] = useState('select')
  const [hasSelection, setHasSelection] = useState(false)
  const [caption, setCaption] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const showCaption = step === 'caption'

  const handleMedia = (media: UploadedMedia[]) => {
    setHasSelection(true)
    setError('')
    setItems(media)
    // Карусель тайёр шуд — намуди яккаи MediaPicker дигар лозим не.
    if (media.length > 1) setPickerKey(media[0].mediaId)
    setStep(media.length > 0 ? 'preview' : 'select')
  }

  const handleDiscard = () => {
    setError('')
    setCaption('')
    setHasSelection(false)
    setItems([])
    setStep('select')
    setConfirm(false)
    setOpen(false)
    router.replace('/')
  }

  const handleClose = () => {
    if (saving) return
    if (hasSelection || caption) return setConfirm(true)
    handleDiscard()
  }

  const handleSubmit = async (text: string) => {
    if (items.length === 0 || saving) return
    setSaving(true)
    setError('')
    const mediaIds = items.map((el) => el.mediaId)
    const result = await createPost({ mediaIds, caption: text })
    setSaving(false)
    if (typeof result === 'string') return setError(errorMessages[result])
    setOpen(false)
    router.replace('/p/' + result.id)
  }

  return (
    <main className="grid min-h-dvh place-items-center">
      <Button className="h-11 md:h-9" onClick={() => setOpen(true)}>
        <SquarePlus />
        {t('Создать публикацию')}
      </Button>
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent
          showCloseButton={false}
          className={cn(
            'max-h-[94dvh] max-w-[calc(100%-2.5rem)] gap-0 overflow-y-auto rounded-2xl p-0 sm:max-w-[470px]',
            showCaption && 'md:max-w-[790px]',
          )}
        >
          <CreatePostHeader
            step={step}
            saving={saving}
            onBack={() => (showCaption ? setStep('preview') : handleClose())}
            onNext={() => setStep('caption')}
            onClose={handleClose}
          />
          <div className="flex min-w-0 flex-col md:flex-row">
            <div className="min-w-0 flex-1">
              {items.length > 1 && (
                <PostCarousel media={items} alt={t('Предпросмотр публикации')} />
              )}
              {(!showCaption || items.length < 2) && (
                <MediaPicker
                  key={pickerKey}
                  purpose="POST"
                  onChange={handleMedia}
                  disabled={showCaption || saving}
                />
              )}
            </div>
            {showCaption && (
              <PostCaptionForm
                caption={caption}
                saving={saving}
                onChange={setCaption}
                onSubmit={handleSubmit}
              />
            )}
          </div>
          {error && (
            <p role="alert" className="p-4 text-sm text-destructive">
              {t(error)}
            </p>
          )}
        </DialogContent>
      </Dialog>
      <DialogDiscardPost
        open={confirm}
        onClose={() => setConfirm(false)}
        onDiscard={handleDiscard}
      />
    </main>
  )
}
