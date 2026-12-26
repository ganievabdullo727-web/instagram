'use client'

import { useState } from 'react'
import { Hourglass } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useText } from '@/features/preferences/PreferencesProvider'
import { getInputTime } from './chat-time'

const hour = 60 * 60 * 1000
const year = 365 * 24 * hour

interface CapsuleButtonProps {
  onSelect: (openAt: string) => void
}

// Капсулаи вақт: рӯзеро интихоб мекунем, паём то он вақт пӯшида меистад.
export default function CapsuleButton({ onSelect }: CapsuleButtonProps) {
  const { t } = useText()
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState('')
  const [error, setError] = useState('')

  const handleOpen = (next: boolean) => {
    // Аввал фардо ҳамин соатро пешниҳод мекунем.
    if (next) setValue(getInputTime(new Date(Date.now() + 24 * hour)))
    setError('')
    setOpen(next)
  }

  const handleSelect = () => {
    const wait = new Date(value).getTime() - Date.now()
    if (!(wait > 0 && wait < year)) return setError('Выберите время от сейчас до года вперёд.')
    onSelect(value)
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={t('Капсула времени')}
          className="size-11 md:size-9"
        >
          <Hourglass className="size-5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="direct">
        <DialogTitle>{t('Капсула времени')}</DialogTitle>
        <DialogDescription>
          {t('Собеседник увидит, что сообщение пришло, но прочитает его только в выбранный день.')}
        </DialogDescription>
        <Label htmlFor="capsule-time">{t('Когда открыть')}</Label>
        <Input
          id="capsule-time"
          type="datetime-local"
          className="h-11 text-base md:text-sm"
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
        {error && (
          <p role="alert" className="text-destructive">
            {t(error)}
          </p>
        )}
        <Button type="button" className="h-11" onClick={handleSelect}>
          {t('Готово')}
        </Button>
      </DialogContent>
    </Dialog>
  )
}
