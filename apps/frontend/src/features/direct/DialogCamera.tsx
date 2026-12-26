'use client'

import { useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import type { Message } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { useText } from '@/features/preferences/PreferencesProvider'
import CameraScreen from './CameraScreen'

interface DialogCameraProps {
  // Чати кушода. Набошад, баъди снимок интихоб мекунанд, ки ба кӣ.
  chat?: { id: string; name: string }
  onSend: (message: Message) => void
  children: ReactNode
}

// Равзанаи камера. Ҳар бор кушодан CameraScreen аз сифр сар мешавад.
export default function DialogCamera({ chat, onSend, children }: DialogCameraProps) {
  const { t } = useText()
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  return (
    <Dialog open={open} onOpenChange={(next) => !saving && setOpen(next)}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent
        showCloseButton={false}
        className="direct flex h-dvh max-w-full flex-col gap-0 overflow-hidden rounded-none bg-black p-0 text-primary-foreground ring-0 sm:h-[min(860px,94dvh)] sm:max-w-[440px] sm:rounded-3xl"
      >
        <header className="relative flex h-13 shrink-0 items-center justify-center px-14">
          <DialogTitle className="truncate text-sm font-normal">
            {chat ? t('Отправка сообщения') + ' ' : t('Моментальный снимок')}
            {chat && <span className="font-semibold">{chat.name}</span>}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {t('Камера с эффектами: снимок, коллаж и текст.')}
          </DialogDescription>
          <DialogClose asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={t('Закрыть')}
              className="absolute right-1 size-11 text-primary-foreground hover:bg-black/60 hover:text-primary-foreground"
            >
              <X className="size-6" />
            </Button>
          </DialogClose>
        </header>
        <CameraScreen
          chat={chat}
          saving={saving}
          onSaving={setSaving}
          onSend={onSend}
          onClose={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
