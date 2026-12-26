'use client'

import type { Ref } from 'react'
import { Image as ImageIcon, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useText } from '@/features/preferences/PreferencesProvider'
import FileButton from './FileButton'
import type { Facing } from './useCamera'

const roundStyle =
  'size-12 rounded-full bg-black/50 text-primary-foreground hover:bg-black/70 hover:text-primary-foreground'

interface CameraPickProps {
  facing: Facing
  phoneRef: Ref<HTMLInputElement>
  onFile: (file: File) => void
  onSwitch: () => void
}

// Поён пеш аз снимок: галерея, камераи дигар ва камераи худи телефон.
export default function CameraPick({ facing, phoneRef, onFile, onSwitch }: CameraPickProps) {
  const { t } = useText()
  return (
    <footer className="flex min-h-18 shrink-0 items-center justify-between gap-2 px-3 pb-[env(safe-area-inset-bottom)]">
      <FileButton
        label={t('Выбрать из галереи')}
        inputLabel={t('Фото из галереи')}
        className={roundStyle}
        onFile={onFile}
      >
        <ImageIcon className="size-6" />
      </FileButton>
      <Button
        type="button"
        variant="ghost"
        aria-label={t('Сменить камеру')}
        className={roundStyle}
        onClick={onSwitch}
      >
        <RefreshCw className="size-6" />
      </Button>
      <input
        ref={phoneRef}
        type="file"
        hidden
        aria-label={t('Камера телефона')}
        accept="image/*"
        capture={facing}
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) onFile(file)
        }}
      />
    </footer>
  )
}
