'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import type { ReportReason, ReportType } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Textarea } from '@/components/ui/textarea'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import { reasons } from './reasons'
import { sendReport } from './safety.api'

interface DialogReportProps {
  type: ReportType
  id: string
  onClose: () => void
}

export default function DialogReport({ type, id, onClose }: DialogReportProps) {
  const { t } = useText()
  const [reason, setReason] = useState<ReportReason | ''>('')
  const [text, setText] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleSend = async () => {
    if (!reason || saving) return
    setSaving(true)
    setError('')
    const code = await sendReport({ type, id, reason, text: text.trim() })
    setSaving(false)
    if (code) return setError(errorMessages[code])
    toast.success(t('Спасибо, жалоба отправлена.'))
    onClose()
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogTitle>{t('Пожаловаться')}</DialogTitle>
        <DialogDescription>
          {t('Жалобу увидит только администратор. Автор о ней не узнает.')}
        </DialogDescription>
        <RadioGroup
          value={reason}
          onValueChange={(value) => setReason(value as ReportReason)}
          aria-label={t('Причина жалобы')}
          className="gap-0"
        >
          {reasons.map((el) => (
            <Label
              key={el.id}
              htmlFor={'reason-' + el.id}
              className="flex min-h-11 items-center justify-between rounded-lg px-2 font-normal hover:bg-accent"
            >
              {t(el.label)}
              <RadioGroupItem id={'reason-' + el.id} value={el.id} className="size-5" />
            </Label>
          ))}
        </RadioGroup>
        <Label htmlFor="report-text" className="sr-only">
          {t('Подробности')}
        </Label>
        <Textarea
          id="report-text"
          value={text}
          maxLength={500}
          placeholder={t('Подробности, если нужно')}
          onChange={(event) => setText(event.target.value)}
        />
        {error && (
          <p role="alert" className="text-destructive">
            {t(error)}
          </p>
        )}
        <Button className="h-11" disabled={!reason || saving} onClick={handleSend}>
          {t(saving ? 'Отправка…' : 'Отправить жалобу')}
        </Button>
      </DialogContent>
    </Dialog>
  )
}
