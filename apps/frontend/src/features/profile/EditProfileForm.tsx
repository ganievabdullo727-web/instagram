'use client'
import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { Gender, ProfileSettings } from '@instagram/shared'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { ChevronDown } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { getMediaUrl, uploadMedia } from '@/features/media/media.api'
import { errorMessages } from '@/lib/error-messages'
import { updateProfile } from './profile.api'

const schema = z.object({
  username: z
    .string()
    .min(1, 'Введите имя пользователя.')
    .max(30, 'Не больше 30 символов.')
    .regex(/^[a-zA-Z0-9._]+$/, 'Используйте латинские буквы, цифры, точку и подчёркивание.')
    .refine((name) => name !== '.' && name !== '..', 'Выберите другое имя пользователя.'),
  fullName: z.string().trim().min(1, 'Введите имя и фамилию.').max(100, 'Не больше 100 символов.'),
  website: z.union([z.literal(''), z.httpUrl().max(200)], {
    error: 'Введите адрес с http:// или https:// до 200 символов.',
  }),
  bio: z.string().trim().max(150, 'Не больше 150 символов.'),
})
type ProfileInput = z.infer<typeof schema>

const genders: { id: Gender | null; label: string }[] = [
  { id: null, label: 'Не указывать' },
  { id: 'MALE', label: 'Мужской' },
  { id: 'FEMALE', label: 'Женский' },
  { id: 'OTHER', label: 'Другой' },
]

interface EditProfileFormProps {
  settings: ProfileSettings
}

export default function EditProfileForm({ settings }: EditProfileFormProps) {
  const router = useRouter()
  const [gender, setGender] = useState(settings.gender)
  const [isPrivate, setIsPrivate] = useState(settings.isPrivate)
  const [selectedPhoto, setSelectedPhoto] = useState<{
    file: File
    previewUrl?: string
    uploadedId?: string
  } | null>(null)
  const [avatarId, setAvatarId] = useState(settings.avatarId)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const previewUrl = selectedPhoto?.previewUrl
  useEffect(() => {
    if (previewUrl) return () => URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  const choosePhoto = (file?: File) => {
    if (!file) return
    setSaved(false)
    setError('')
    setSelectedPhoto(null)
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size === 0) {
      setError('Выберите фото в формате JPEG, PNG или WebP.')
      return
    }
    if (file.size > 10_000_000) {
      setError('Фото должно быть не больше 10 МБ.')
      return
    }
    const previewUrl =
      typeof URL.createObjectURL === 'function' ? URL.createObjectURL(file) : undefined
    setSelectedPhoto({ file, previewUrl })
  }

  const {
    register,
    handleSubmit,
    setError: setFieldError,
    formState: { errors, isSubmitting },
  } = useForm<ProfileInput>({ resolver: zodResolver(schema), defaultValues: settings })
  const onSubmit = async (data: ProfileInput) => {
    setError('')
    setSaved(false)
    let nextAvatarId = selectedPhoto?.uploadedId ?? avatarId
    if (selectedPhoto && !selectedPhoto.uploadedId) {
      const media = await uploadMedia(selectedPhoto.file, 'AVATAR')
      if (typeof media === 'string') {
        setError('Фото не загружено. ' + errorMessages[media])
        return
      }
      nextAvatarId = media.mediaId
      setSelectedPhoto({ ...selectedPhoto, uploadedId: nextAvatarId })
    }
    const code = await updateProfile({ ...data, gender, isPrivate, avatarId: nextAvatarId })
    if (code === 'USERNAME_TAKEN')
      return setFieldError('username', { message: errorMessages[code] }, { shouldFocus: true })
    if (code) return setError(errorMessages[code])
    setAvatarId(nextAvatarId)
    setSelectedPhoto(null)
    setSaved(true)
    router.refresh()
  }
  return (
    <form
      noValidate
      onSubmit={handleSubmit(onSubmit)}
      onChange={() => {
        setSaved(false)
        setError('')
      }}
      className="flex flex-col gap-5"
    >
      {/* Аватар */}
      <div className="flex items-center gap-3 rounded-2xl bg-secondary p-4">
        <Avatar className="size-14">
          {(previewUrl || avatarId) && (
            <AvatarImage
              src={previewUrl || (avatarId ? getMediaUrl(avatarId) : undefined)}
              alt={previewUrl ? 'Предпросмотр фото' : 'Фото профиля'}
              className="object-cover"
            />
          )}
          <AvatarFallback>{settings.username.slice(0, 1).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-1 flex-col md:flex-row md:items-center md:justify-between md:gap-4">
          <div className="min-w-0">
            <p className="truncate text-base font-semibold">{settings.username}</p>
            <p className="hidden truncate text-muted-foreground md:block">{settings.fullName}</p>
          </div>
          <input
            id="avatar"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={isSubmitting}
            className="peer sr-only"
            onChange={(event) => {
              event.stopPropagation()
              choosePhoto(event.target.files?.[0])
              event.target.value = ''
            }}
          />
          <Label
            htmlFor="avatar"
            className="min-h-11 cursor-pointer rounded-lg text-sm font-semibold text-primary peer-focus-visible:ring-2 peer-focus-visible:ring-ring md:min-h-9 md:bg-primary md:px-4 md:text-primary-foreground"
          >
            Новое фото
          </Label>
        </div>
      </div>
      {selectedPhoto && (
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <p className="truncate">{selectedPhoto.file.name}</p>
            <p className="text-xs text-muted-foreground">
              Фото применится после сохранения профиля.
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            disabled={isSubmitting}
            onClick={() => {
              setSelectedPhoto(null)
              setError('')
            }}
          >
            Отмена
          </Button>
        </div>
      )}
      {selectedPhoto && isSubmitting && <Progress aria-label="Загрузка фото" value={null} />}
      {/* Поля профиля */}
      <div className="flex flex-col gap-2">
        <Label htmlFor="username">Имя пользователя</Label>
        <Input
          id="username"
          className="h-12 rounded-xl px-4"
          disabled={isSubmitting}
          aria-invalid={!!errors.username}
          aria-describedby={errors.username ? 'username-error' : undefined}
          {...register('username')}
        />
        {errors.username && (
          <p id="username-error" role="alert" className="text-sm text-destructive">
            {errors.username.message}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="fullName">Имя и фамилия</Label>
        <Input
          id="fullName"
          className="h-12 rounded-xl px-4"
          disabled={isSubmitting}
          aria-invalid={!!errors.fullName}
          aria-describedby={errors.fullName ? 'name-error' : undefined}
          {...register('fullName')}
        />
        {errors.fullName && (
          <p id="name-error" role="alert" className="text-sm text-destructive">
            {errors.fullName.message}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="website">Сайт</Label>
        <Input
          id="website"
          type="url"
          className="h-12 rounded-xl bg-muted px-4"
          disabled={isSubmitting}
          aria-invalid={!!errors.website}
          aria-describedby={errors.website ? 'website-error' : undefined}
          {...register('website')}
        />
        {errors.website && (
          <p id="website-error" role="alert" className="text-sm text-destructive">
            {errors.website.message}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="bio">О себе</Label>
        <Textarea
          id="bio"
          maxLength={150}
          disabled={isSubmitting}
          className="min-h-24 rounded-xl p-4"
          aria-invalid={!!errors.bio}
          {...register('bio')}
        />
        {errors.bio && (
          <p role="alert" className="text-sm text-destructive">
            {errors.bio.message}
          </p>
        )}
      </div>
      {/* Приватность и пол */}
      <div className="flex items-center justify-between rounded-2xl border p-4">
        <Label htmlFor="private">Закрытый аккаунт</Label>
        <Switch
          id="private"
          checked={isPrivate}
          disabled={isSubmitting}
          onCheckedChange={(value) => {
            setIsPrivate(value)
            setSaved(false)
          }}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="gender">Пол</Label>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              id="gender"
              type="button"
              variant="outline"
              className="h-12 justify-between rounded-xl px-4"
              disabled={isSubmitting}
            >
              {genders.find((el) => el.id === gender)?.label}
              <ChevronDown />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-(--radix-dropdown-menu-trigger-width)">
            {genders.map((el) => (
              <DropdownMenuItem
                key={el.id ?? 'none'}
                className="min-h-11"
                onSelect={() => {
                  setGender(el.id)
                  setSaved(false)
                }}
              >
                {el.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <p className="text-xs text-muted-foreground">
          Эта информация не будет показываться в вашем общедоступном профиле.
        </p>
      </div>
      {/* Сохранение */}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {saved && <p role="status">Сохранено</p>}
      <Button
        type="submit"
        className="h-11 rounded-full text-sm font-semibold md:w-56 md:self-end"
        disabled={isSubmitting}
      >
        {isSubmitting ? 'Сохранение…' : 'Сохранить'}
      </Button>
    </form>
  )
}
