'use client'

import { useEffect, useState } from 'react'
import type { MediaKind, MediaPurpose, UploadedMedia } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import { uploadMedia } from './media.api'
import { MediaContent } from './MediaView'

const settings = {
  AVATAR: { accept: 'image/*', maxFiles: 1 },
  POST: { accept: 'image/*,video/*', maxFiles: 10 },
  STORY: { accept: 'image/*,video/*', maxFiles: 1 },
  REEL: { accept: 'video/*', maxFiles: 1 },
  MESSAGE: { accept: 'image/*,audio/*', maxFiles: 1 },
}

const maxBytes = { IMAGE: 10_000_000, VIDEO: 50_000_000, AUDIO: 5_000_000 }

function fileKind(file: File): MediaKind | null {
  if (file.type.startsWith('image/')) return 'IMAGE'
  if (file.type.startsWith('video/')) return 'VIDEO'
  if (file.type.startsWith('audio/')) return 'AUDIO'
  return null
}

interface MediaPickerProps {
  purpose: MediaPurpose
  onChange: (media: UploadedMedia[]) => void
  disabled?: boolean
}

export default function MediaPicker({ purpose, onChange, disabled = false }: MediaPickerProps) {
  const { t } = useText()
  const { accept, maxFiles } = settings[purpose]
  const [files, setFiles] = useState<File[]>([])
  const [previewUrl, setPreviewUrl] = useState('')
  const [completed, setCompleted] = useState(0)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const preview = files[0]
  const previewKind = preview ? fileKind(preview) : null

  useEffect(() => {
    if (!previewUrl) return
    return () => URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  const handleFiles = async (selection: File[]) => {
    if (disabled || uploading || !selection.length) return
    onChange([])
    setFiles([])
    setPreviewUrl('')
    setCompleted(0)
    setError('')
    if (selection.length > maxFiles) {
      setError(t(maxFiles === 1 ? 'Выберите один файл.' : 'Выберите не больше 10 файлов.'))
      return
    }
    const acceptedMimes = accept.split(',')
    for (const file of selection) {
      const kind = fileKind(file)
      const allowed =
        acceptedMimes.find((el) => file.type.startsWith(el.slice(0, -1))) !== undefined
      if (!kind || !allowed || file.size === 0) {
        setError(file.name + ' — ' + t(errorMessages.FILE_TYPE))
        return
      }
      if (file.size > maxBytes[kind]) {
        setError(file.name + ' — ' + t(errorMessages.FILE_TOO_LARGE))
        return
      }
    }
    setFiles(selection)
    if (typeof URL.createObjectURL === 'function') {
      setPreviewUrl(URL.createObjectURL(selection[0]))
    }
    setUploading(true)
    const uploaded: UploadedMedia[] = []
    try {
      for (const file of selection) {
        const result = await uploadMedia(file, purpose)
        if (typeof result === 'string') {
          setError(file.name + ' — ' + t(errorMessages[result]))
          return
        }
        uploaded.push(result)
        setCompleted(uploaded.length)
      }
      onChange(uploaded)
    } finally {
      setUploading(false)
    }
  }

  return (
    <fieldset
      aria-label={t('Загрузка медиа')}
      className="grid min-w-0 gap-3 rounded-xl border p-4"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault()
        void handleFiles(Array.from(event.dataTransfer.files))
      }}
    >
      <Button asChild className="min-h-11 w-fit has-[:focus-visible]:ring-2" variant="secondary">
        <label
          className={disabled || uploading ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}
        >
          <input
            type="file"
            className="sr-only"
            accept={accept}
            multiple={maxFiles > 1}
            disabled={disabled || uploading}
            onChange={(event) => {
              const selection = Array.from(event.currentTarget.files ?? [])
              event.currentTarget.value = ''
              void handleFiles(selection)
            }}
          />
          {t('Выбрать файлы')}
        </label>
      </Button>
      <p className="hidden text-sm text-muted-foreground md:block">
        {t('Можно перетащить файлы сюда.')}
      </p>
      {preview && previewKind && previewUrl && (
        <MediaContent key={previewUrl} src={previewUrl} kind={previewKind} alt={preview.name} />
      )}
      {files.length > 0 && (
        <ol className="grid gap-1 text-sm">
          {files.map((el, index) => (
            <li className="truncate" key={el.name + index}>
              {el.name}
            </li>
          ))}
        </ol>
      )}
      {uploading && (
        <div className="grid gap-2">
          <p role="status" className="text-sm">
            {t('Загружено {count} из {total}', { count: completed, total: files.length })}
          </p>
          <Progress aria-label={t('Загрузка файлов')} value={(completed / files.length) * 100} />
        </div>
      )}
      {error && (
        <p role="alert" className="wrap-anywhere text-sm text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  )
}
