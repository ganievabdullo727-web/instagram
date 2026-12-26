'use client'

import { useState } from 'react'
import Link from 'next/link'
import type { AdminReport, ErrorCode } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { useText } from '@/features/preferences/PreferencesProvider'
import { reasons } from '@/features/safety/reasons'
import { errorMessages } from '@/lib/error-messages'
import { closeReport } from './admin.api'
import DialogConfirm from './DialogConfirm'
import ReportMedia from './ReportMedia'

const types = {
  USER: 'Аккаунт',
  POST: 'Публикация',
  REEL: 'Reel',
  STORY: 'История',
  COMMENT: 'Комментарий',
}

interface ReportRowProps {
  report: AdminReport
  onClosed: () => void
}

export default function ReportRow({ report, onClosed }: ReportRowProps) {
  const { language, t } = useText()
  const [removing, setRemoving] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const { user, reporter } = report
  const reason = reasons.find((el) => el.id === report.reason)

  const handleClose = async (remove: boolean): Promise<ErrorCode | undefined> => {
    const code = await closeReport(report.id, remove)
    if (code) return code
    onClosed()
  }

  const handleKeep = async () => {
    if (saving) return
    setSaving(true)
    setError('')
    const code = await handleClose(false)
    setSaving(false)
    if (code) setError(errorMessages[code])
  }

  return (
    <li className="flex flex-wrap gap-4 py-4">
      {report.mediaId && <ReportMedia reportId={report.id} isReel={report.type === 'REEL'} />}
      <div className="grid min-w-52 flex-1 content-start gap-1">
        <p className="font-semibold">
          {t(reason?.label ?? 'Другое')}: {t(types[report.type])}{' '}
          <Link href={'/profile/' + user.username} className="text-link hover:underline">
            {user.username}
          </Link>
        </p>
        {report.content && (
          <p className="line-clamp-3 rounded-lg bg-muted px-3 py-2 wrap-anywhere">
            {report.content}
          </p>
        )}
        {report.text && <p className="wrap-anywhere">{report.text}</p>}
        <p className="text-xs text-muted-foreground">
          {t('Пожаловался(-ась) {name}, {date}', {
            name: reporter.username,
            date: new Date(report.createdAt).toLocaleString(language),
          })}
        </p>
        {error && (
          <p role="alert" className="text-destructive">
            {t(error)}
          </p>
        )}
      </div>
      {!report.closed && (
        <div className="flex items-start gap-2">
          <Button variant="outline" className="h-11 md:h-9" disabled={saving} onClick={handleKeep}>
            {t('Нарушения нет')}
          </Button>
          {/* Аккаунтро дар бахши «Люди» мебанданд */}
          {report.type !== 'USER' && (
            <Button
              variant="destructive"
              className="h-11 md:h-9"
              disabled={saving}
              onClick={() => setRemoving(true)}
            >
              {t('Удалить')}
            </Button>
          )}
        </div>
      )}
      {removing && (
        <DialogConfirm
          title={t('Удалить это?')}
          text="Вернуть будет нельзя. Остальные жалобы на это тоже закроются."
          label="Удалить"
          onConfirm={() => handleClose(true)}
          onClose={() => setRemoving(false)}
        />
      )}
    </li>
  )
}
