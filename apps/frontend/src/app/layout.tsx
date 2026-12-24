import { getCurrentUser } from '@/features/account/account.server'
import { cookies } from 'next/headers'
import './globals.css'
import type { ReactNode } from 'react'
import { TooltipProvider } from '@/components/ui/tooltip'
import { Toaster } from '@/components/ui/sonner'
import AppShell from '@/features/interface/AppShell'

export const metadata = { title: 'Instagram' }

export default async function Layout({ children }: { children: ReactNode }) {
  const user = (await cookies()).has('session') ? await getCurrentUser() : null
  return (
    <html lang="ru">
      <body className="bg-background text-sm text-foreground">
        <TooltipProvider>
          <AppShell username={user?.username}>{children}</AppShell>
          <Toaster />
        </TooltipProvider>
      </body>
    </html>
  )
}
