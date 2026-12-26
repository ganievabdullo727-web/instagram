import Link from 'next/link'
import { Button } from '@/components/ui/button'
import T from '@/features/preferences/T'

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-16 text-center">
      <h1 className="text-xl font-semibold">
        <T text="Страница не найдена" />
      </h1>
      <Button asChild variant="secondary" className="min-h-11">
        <Link href="/">
          <T text="На главную" />
        </Link>
      </Button>
    </main>
  )
}
