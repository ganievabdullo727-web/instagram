'use client'
import { Button } from '@/components/ui/button'
interface ProfileErrorProps {
  reset: () => void
}
export default function ProfileError({ reset }: ProfileErrorProps) {
  return (
    <main className="flex flex-col items-center gap-3 p-6">
      <p role="alert" className="text-destructive">
        Не удалось загрузить профиль.
      </p>
      <Button type="button" variant="secondary" onClick={reset}>
        Повторить
      </Button>
    </main>
  )
}
