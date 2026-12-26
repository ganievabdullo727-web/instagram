'use client'

import { redirect, usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import LiveCounters from '@/features/notifications/LiveCounters'
import Sidebar from './Sidebar'
import TopBar from './TopBar'
import BottomNav from './BottomNav'

// Ин саҳифаҳо бе меню ва бе вход кушодаанд.
const guestPages = ['/login', '/login/phone', '/register', '/forgot-password', '/reset-password']

export default function AppShell({
  children,
  username,
}: {
  children: ReactNode
  username?: string
}) {
  const pathname = usePathname()
  if (guestPages.includes(pathname)) return children
  if (!username) redirect('/login')
  if (pathname.startsWith('/stories/')) return children

  const isDirect = pathname === '/direct' || pathname.startsWith('/direct/')
  return (
    <div className={cn(isDirect && 'md:flex md:items-start')}>
      <LiveCounters />
      <Sidebar username={username} inFlow={isDirect} />
      <TopBar ownProfile={pathname.toLowerCase() === '/profile/' + username.toLowerCase()} />
      <BottomNav username={username} />
      <div
        className={cn(
          'min-h-dvh min-w-0 pt-11 pb-[calc(50px+env(safe-area-inset-bottom))] md:py-0',
          isDirect ? 'md:flex-1' : 'md:pl-61',
        )}
      >
        {children}
      </div>
    </div>
  )
}
