import type { ReactNode } from 'react'
import { notFound } from 'next/navigation'
import { getCurrentUser } from '@/features/account/account.server'
import AdminNav from '@/features/admin/AdminNav'
import T from '@/features/preferences/T'

// Одами оддӣ «саҳифа нест» мебинад. Маълумотро сервер алоҳида муҳофизат мекунад.
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const user = await getCurrentUser()
  if (user?.role !== 'ADMIN') notFound()
  return (
    <main className="mx-auto grid w-full max-w-4xl gap-6 px-4 py-6 md:px-8">
      <h1 className="text-xl font-semibold">
        <T text="Панель администратора" />
      </h1>
      <AdminNav />
      {children}
    </main>
  )
}
