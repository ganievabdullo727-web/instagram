'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useText } from '@/features/preferences/PreferencesProvider'
import { cn } from '@/lib/utils'

const links = [
  { href: '/admin', label: 'Жалобы' },
  { href: '/admin/users', label: 'Люди' },
  { href: '/admin/stats', label: 'Статистика' },
]

export default function AdminNav() {
  const { t } = useText()
  const pathname = usePathname()
  return (
    <nav aria-label={t('Разделы панели')} className="flex gap-6 border-b">
      {links.map((el) => (
        <Link
          key={el.href}
          href={el.href}
          aria-current={pathname === el.href ? 'page' : undefined}
          className={cn(
            '-mb-px flex min-h-11 items-center border-b-2 border-transparent text-muted-foreground',
            pathname === el.href && 'border-foreground font-semibold text-foreground',
          )}
        >
          {t(el.label)}
        </Link>
      ))}
    </nav>
  )
}
