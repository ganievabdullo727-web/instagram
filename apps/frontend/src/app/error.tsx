'use client'

import { Button } from '@/components/ui/button'
import { useText } from '@/features/preferences/PreferencesProvider'

interface PageErrorProps {
  retry: () => void
}

export default function PageError({ retry }: PageErrorProps) {
  const { t } = useText()
  return (
    <main className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-16 text-center">
      <div role="alert">
        <h1 className="text-xl font-semibold">{t('Не удалось загрузить страницу')}</h1>
      </div>
      <Button type="button" variant="secondary" className="min-h-11" onClick={retry}>
        {t('Повторить')}
      </Button>
    </main>
  )
}
