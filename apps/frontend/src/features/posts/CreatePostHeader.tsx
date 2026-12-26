'use client'

import { ChevronLeft, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { useText } from '@/features/preferences/PreferencesProvider'

export type Step = 'select' | 'preview' | 'caption'

interface CreatePostHeaderProps {
  step: Step
  saving: boolean
  onBack: () => void
  onNext: () => void
  onClose: () => void
}

export default function CreatePostHeader(props: CreatePostHeaderProps) {
  const { step, saving, onBack, onNext, onClose } = props
  const { t } = useText()
  return (
    <DialogHeader className="sticky top-0 z-10 flex h-12 flex-row items-center justify-center border-b bg-popover px-12">
      {step !== 'select' && (
        <Button
          variant="ghost"
          size="icon"
          aria-label={t('Назад')}
          className="absolute left-1 size-11"
          disabled={saving}
          onClick={onBack}
        >
          <ChevronLeft className="size-6" />
        </Button>
      )}
      <DialogTitle asChild className="text-center text-base font-semibold">
        <h1 aria-label={t('Создать публикацию')}>{t('Создание публикации')}</h1>
      </DialogTitle>
      <DialogDescription className="sr-only">
        {t('Выберите фото или видео и добавьте описание')}
      </DialogDescription>
      {step === 'preview' && (
        <Button
          variant="ghost"
          className="absolute right-1 h-11 text-primary md:h-9"
          onClick={onNext}
        >
          {t('Далее')}
        </Button>
      )}
      {step !== 'preview' && (
        <Button
          variant="ghost"
          size="icon"
          aria-label={t('Закрыть')}
          className="absolute right-1 size-11"
          disabled={saving}
          onClick={onClose}
        >
          <X className="size-5" />
        </Button>
      )}
    </DialogHeader>
  )
}
