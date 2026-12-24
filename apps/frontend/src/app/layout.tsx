import './globals.css'
import type { ReactNode } from 'react'
import { TooltipProvider } from '@/components/ui/tooltip'
import { Toaster } from '@/components/ui/sonner'
import AppShell from '@/features/interface/AppShell'

export const metadata = { title: 'Instagram' }

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="ru">
      <body className="bg-background text-sm text-foreground">
        <TooltipProvider>
          <AppShell>{children}</AppShell>
          <Toaster />
        </TooltipProvider>
      </body>
    </html>
  )
}
