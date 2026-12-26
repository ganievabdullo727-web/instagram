import Link from 'next/link'
import { Button } from '@/components/ui/button'

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-16 text-center">
      <h1 className="text-xl font-semibold">Страница не найдена</h1>
      <Button asChild variant="secondary" className="min-h-11">
        <Link href="/">На главную</Link>
      </Button>
    </main>
  )
}
