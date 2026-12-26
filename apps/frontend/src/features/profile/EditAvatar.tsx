'use client'

import { useEffect } from 'react'
import type { ProfileSettings } from '@instagram/shared'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { getMediaUrl } from '@/features/media/media.api'
import { useText } from '@/features/preferences/PreferencesProvider'

export type SelectedPhoto = { file: File; previewUrl?: string; uploadedId?: string }

interface EditAvatarProps {
  settings: ProfileSettings
  photo: SelectedPhoto | null
  saving: boolean
  onChange: (photo: SelectedPhoto | null, error: string) => void
}

function checkPhoto(file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size === 0)
    return 'Выберите фото в формате JPEG, PNG или WebP.'
  if (file.size > 10_000_000) return 'Фото должно быть не больше 10 МБ.'
  return ''
}

export default function EditAvatar({ settings, photo, saving, onChange }: EditAvatarProps) {
  const { t } = useText()
  const { username, fullName, avatarId } = settings
  const previewUrl = photo?.previewUrl

  useEffect(() => {
    if (previewUrl) return () => URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  const handleFile = (file?: File) => {
    if (!file) return
    const error = checkPhoto(file)
    if (error) return onChange(null, error)
    const canPreview = typeof URL.createObjectURL === 'function'
    onChange({ file, previewUrl: canPreview ? URL.createObjectURL(file) : undefined }, '')
  }

  return (
    <>
      <div className="flex items-center gap-3 rounded-2xl bg-secondary p-4">
        <Avatar className="size-14">
          {(previewUrl || avatarId) && (
            <AvatarImage
              src={previewUrl || (avatarId ? getMediaUrl(avatarId) : undefined)}
              alt={t(previewUrl ? 'Предпросмотр фото' : 'Фото профиля')}
              className="object-cover"
            />
          )}
          <AvatarFallback>{username.slice(0, 1).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-1 flex-col md:flex-row md:items-center md:justify-between md:gap-4">
          <div className="min-w-0">
            <p className="truncate text-base font-semibold">{username}</p>
            <p className="hidden truncate text-muted-foreground md:block">{fullName}</p>
          </div>
          <input
            id="avatar"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={saving}
            className="peer sr-only"
            onChange={(event) => {
              event.stopPropagation()
              handleFile(event.target.files?.[0])
              event.target.value = ''
            }}
          />
          <Label
            htmlFor="avatar"
            className="min-h-11 cursor-pointer rounded-lg text-sm font-semibold text-link peer-focus-visible:ring-2 peer-focus-visible:ring-ring md:min-h-9 md:bg-primary md:px-4 md:text-primary-foreground"
          >
            {t('Новое фото')}
          </Label>
        </div>
      </div>
      {photo && (
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <p className="truncate">{photo.file.name}</p>
            <p className="text-xs text-muted-foreground">
              {t('Фото применится после сохранения профиля.')}
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            disabled={saving}
            onClick={() => onChange(null, '')}
          >
            {t('Отмена')}
          </Button>
        </div>
      )}
      {photo && saving && <Progress aria-label={t('Загрузка фото')} value={null} />}
    </>
  )
}
