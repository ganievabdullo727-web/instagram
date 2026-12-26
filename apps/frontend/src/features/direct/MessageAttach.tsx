'use client'

import { Image as ImageIcon, Mic } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useText } from '@/features/preferences/PreferencesProvider'
import FileButton from './FileButton'

const iconClass = 'size-11 md:size-9'

interface MessageAttachProps {
  disabled: boolean
  onRecord: () => void
  onFile: (file: File) => void
}

// Матн холӣ бошад: овоз ва сурат.
export default function MessageAttach({ disabled, onRecord, onFile }: MessageAttachProps) {
  const { t } = useText()
  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={t('Записать голосовое сообщение')}
        className={iconClass}
        disabled={disabled}
        onClick={onRecord}
      >
        <Mic className="size-6" />
      </Button>
      <FileButton
        label={t('Отправить фото')}
        inputLabel={t('Фото для сообщения')}
        className={iconClass}
        disabled={disabled}
        onFile={onFile}
      >
        <ImageIcon className="size-6" />
      </FileButton>
    </>
  )
}
