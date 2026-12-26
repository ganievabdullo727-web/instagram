import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import T from '@/features/preferences/T'

interface BackHeaderProps {
  title: string
  href?: string
}

// Сарлавҳа бо тугмаи «бозгашт» барои саҳифаҳои настройка.
export default function BackHeader({ title, href = '/settings' }: BackHeaderProps) {
  return (
    <header className="flex items-center gap-1">
      <Button variant="ghost" size="icon" className="size-11 md:size-9" asChild>
        <Link href={href}>
          <span className="sr-only">
            <T text="Назад" />
          </span>
          <ChevronLeft aria-hidden="true" className="size-6" />
        </Link>
      </Button>
      <h1 className="text-xl font-semibold">
        <T text={title} />
      </h1>
    </header>
  )
}
