'use client'

import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'
import Sidebar from './Sidebar'
import TopBar from './TopBar'
import BottomNav from './BottomNav'

export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  if (pathname === '/login' || pathname === '/register' || pathname.startsWith('/stories/'))
    return children

  return (
    <>
      <Sidebar />
      <TopBar />
      <div className="min-h-dvh pt-11 pb-[calc(50px+env(safe-area-inset-bottom))] md:py-0 md:pl-18 min-[1264px]:pl-61">
        {children}
      </div>
      <BottomNav />
    </>
  )
}
