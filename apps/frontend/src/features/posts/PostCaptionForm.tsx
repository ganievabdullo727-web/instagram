'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useText } from '@/features/preferences/PreferencesProvider'

const schema = z.object({ caption: z.string().trim().max(2200, 'Не больше 2200 символов') })
type CaptionInput = z.infer<typeof schema>

interface PostCaptionFormProps {
  // Матне, ки пеш аз «Назад» навишта буд.
  caption: string
  saving: boolean
  onChange: (caption: string) => void
  onSubmit: (caption: string) => Promise<void>
}

// Қадами охирини пост: подпись ва «Поделиться».
export default function PostCaptionForm(props: PostCaptionFormProps) {
  const { caption, saving, onChange, onSubmit } = props
  const { t } = useText()
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CaptionInput>({ resolver: zodResolver(schema), defaultValues: { caption } })

  return (
    <form
      onSubmit={handleSubmit((data) => onSubmit(data.caption))}
      className="flex flex-col gap-4 border-t p-5 md:w-80 md:border-t-0 md:border-l"
    >
      <Label htmlFor="caption">{t('Описание')}</Label>
      <Textarea
        id="caption"
        readOnly={saving}
        placeholder={t('Добавьте подпись...')}
        className="min-h-28 resize-none text-base md:text-sm"
        aria-invalid={errors.caption !== undefined}
        {...register('caption', { onChange: (event) => onChange(event.target.value) })}
      />
      {errors.caption && (
        <p role="alert" className="text-sm text-destructive">
          {t(errors.caption.message ?? '')}
        </p>
      )}
      <Button type="submit" disabled={saving} className="h-11 md:h-9">
        {t(saving ? 'Сохранение…' : 'Поделиться')}
      </Button>
    </form>
  )
}
