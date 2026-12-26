'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { z } from 'zod'
import type { ProfileSettings } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import FormField from '@/features/account/FormField'
import { uploadMedia } from '@/features/media/media.api'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import EditAvatar, { type SelectedPhoto } from './EditAvatar'
import GenderMenu from './GenderMenu'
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

interface EditProfileFormProps {
  settings: ProfileSettings
}

export default function EditProfileForm({ settings }: EditProfileFormProps) {
  const { t } = useText()
  const router = useRouter()
  const [gender, setGender] = useState(settings.gender)
  const [isPrivate, setIsPrivate] = useState(settings.isPrivate)
  const [photo, setPhoto] = useState<SelectedPhoto | null>(null)
  const [error, setError] = useState('')
  const {
    register,
    handleSubmit,
    setError: setFieldError,
    formState: { errors, isSubmitting },
  } = useForm<ProfileInput>({ resolver: zodResolver(schema), defaultValues: settings })

  const onSubmit = async (data: ProfileInput) => {
    setError('')
    let avatarId = photo?.uploadedId ?? settings.avatarId
    // Сурат бори аввал рафт, вале профил не: дубора намефиристем.
    if (photo && !photo.uploadedId) {
      const media = await uploadMedia(photo.file, 'AVATAR')
      if (typeof media === 'string')
        return setError(t('Фото не загружено.') + ' ' + t(errorMessages[media]))
      avatarId = media.mediaId
      setPhoto({ ...photo, uploadedId: avatarId })
    }
    const code = await updateProfile({ ...data, gender, isPrivate, avatarId })
    if (code === 'USERNAME_TAKEN')
      return setFieldError('username', { message: errorMessages[code] }, { shouldFocus: true })
    if (code) return setError(errorMessages[code])
    toast.success(t('Сохранено'))
    router.replace('/profile/' + data.username.toLowerCase())
    router.refresh()
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit(onSubmit)}
      onChange={() => setError('')}
      className="flex flex-col gap-5"
    >
      <EditAvatar
        settings={settings}
        photo={photo}
        saving={isSubmitting}
        onChange={(next, message) => {
          setPhoto(next)
          setError(message)
        }}
      />
      <FormField
        id="username"
        label="Имя пользователя"
        disabled={isSubmitting}
        error={errors.username?.message}
        {...register('username')}
      />
      <FormField
        id="fullName"
        label="Имя и фамилия"
        disabled={isSubmitting}
        error={errors.fullName?.message}
        {...register('fullName')}
      />
      <FormField
        id="website"
        type="url"
        label="Сайт"
        disabled={isSubmitting}
        error={errors.website?.message}
        {...register('website')}
      />
      <div className="flex flex-col gap-2">
        <Label htmlFor="bio">{t('О себе')}</Label>
        <Textarea
          id="bio"
          maxLength={150}
          disabled={isSubmitting}
          className="min-h-24 rounded-xl p-4 text-base md:text-sm"
          aria-invalid={!!errors.bio}
          {...register('bio')}
        />
        {errors.bio && (
          <p role="alert" className="text-sm text-destructive">
            {t(errors.bio.message ?? '')}
          </p>
        )}
      </div>
      <div className="flex items-center justify-between rounded-2xl border p-4">
        <Label htmlFor="private">{t('Закрытый аккаунт')}</Label>
        <Switch
          id="private"
          checked={isPrivate}
          disabled={isSubmitting}
          onCheckedChange={setIsPrivate}
        />
      </div>
      <GenderMenu value={gender} disabled={isSubmitting} onChange={setGender} />
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {t(error)}
        </p>
      )}
      <Button
        type="submit"
        className="h-11 font-semibold md:w-56 md:self-end"
        disabled={isSubmitting}
      >
        {t(isSubmitting ? 'Сохранение…' : 'Сохранить')}
      </Button>
    </form>
  )
}
