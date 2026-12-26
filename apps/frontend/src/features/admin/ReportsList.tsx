'use client'

import { useState } from 'react'
import type { AdminReportPage } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import { getReportsPage, type ReportState } from './admin.api'
import ReportRow from './ReportRow'

interface ReportsListProps {
  initialPage: AdminReportPage | null
}

const states: { id: ReportState; label: string }[] = [
  { id: 'open', label: 'Открытые' },
  { id: 'closed', label: 'Разобранные' },
]

export default function ReportsList({ initialPage }: ReportsListProps) {
  const { t } = useText()
  const [state, setState] = useState<ReportState>('open')
  const [page, setPage] = useState(initialPage)
  const [loading, setLoading] = useState(false)
  const items = page?.items ?? []

  const handleLoad = async (next: ReportState, cursor?: string) => {
    setLoading(true)
    const result = await getReportsPage(next, cursor)
    setLoading(false)
    setState(next)
    if (!cursor || !result) return setPage(result)
    setPage({ items: [...items, ...result.items], nextCursor: result.nextCursor })
  }

  return (
    <section className="grid gap-4">
      <div role="group" aria-label={t('Какие жалобы')} className="flex gap-2">
        {states.map((el) => (
          <Button
            key={el.id}
            variant={state === el.id ? 'secondary' : 'ghost'}
            aria-pressed={state === el.id}
            className="h-11 md:h-9"
            disabled={loading}
            onClick={() => handleLoad(el.id)}
          >
            {t(el.label)}
          </Button>
        ))}
      </div>
      {!page && (
        <p role="alert" className="text-destructive">
          {t(errorMessages.SERVER_ERROR)}
        </p>
      )}
      {page && items.length === 0 && (
        <p className="py-8 text-muted-foreground">{t('Жалоб нет.')}</p>
      )}
      <ul className="divide-y">
        {items.map((el) => (
          <ReportRow
            key={el.id}
            report={el}
            // Сервер якбора ҳамаи шикоятҳоро ба ҳамин чиз мебандад, рӯйхатро аз нав мегирем.
            onClosed={() => handleLoad(state)}
          />
        ))}
      </ul>
      {page?.nextCursor && (
        <Button
          variant="ghost"
          className="h-11"
          disabled={loading}
          onClick={() => handleLoad(state, page.nextCursor ?? undefined)}
        >
          {t(loading ? 'Загрузка…' : 'Показать ещё')}
        </Button>
      )}
    </section>
  )
}
