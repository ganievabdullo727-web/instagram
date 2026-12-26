'use client'
import { Button } from '@/components/ui/button'
interface ProfileErrorProps {
  reset: () => void
}
export default function ProfileError({ reset }: ProfileErrorProps) {
  const { t } = useText()
  return (
    <main className="flex flex-col items-center gap-3 p-6">
      <p role="alert" className="text-destructive">
        {t('Не удалось загрузить профиль.')}
      </p>
      <Button type="button" variant="secondary" onClick={reset}>
        {t('Повторить')}
      </Button>
    </main>
  )
}
import { useText } from '@/features/preferences/PreferencesProvider'
