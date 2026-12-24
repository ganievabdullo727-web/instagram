'use client'

import { redirect, usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import Sidebar from './Sidebar'
import TopBar from './TopBar'
import BottomNav from './BottomNav'

export default function AppShell({
  children,
  username,
}: {
  children: ReactNode
  username?: string
}) {
  const pathname = usePathname()
  if (pathname === '/login' || pathname === '/register') return children
  if (!username) redirect('/login')
  if (pathname.startsWith('/stories/')) return children

  return (
    <>
      <Sidebar username={username} />
      <TopBar ownProfile={pathname.toLowerCase() === '/profile/' + username.toLowerCase()} />
      <div className="min-h-dvh pt-11 pb-[calc(50px+env(safe-area-inset-bottom))] md:py-0 md:pl-18 min-[1264px]:pl-61">
        {children}
      </div>
      <BottomNav username={username} />
    </>
  )
}
