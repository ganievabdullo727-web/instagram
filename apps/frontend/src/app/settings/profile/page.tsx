import { Suspense } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import EditProfileScreen from '@/features/profile/EditProfileScreen'
import T from '@/features/preferences/T'

export default function ProfileSettingsPage() {
  return (
    <main className="mx-auto flex w-full max-w-[610px] flex-col gap-6 p-4 md:py-10">
      <h1 className="text-center text-base font-semibold md:text-left md:text-xl">
        <T text="Редактирование профиля" />
      </h1>
      <Suspense fallback={<Skeleton className="h-22 rounded-2xl" />}>
        <EditProfileScreen />
      </Suspense>
    </main>
  )
}
