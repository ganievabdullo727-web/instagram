import { Skeleton } from '@/components/ui/skeleton'

export default function Loading() {
  return (
    <div
      className="flex max-w-[500px] flex-col gap-4 p-4"
      role="status"
      aria-label="Загрузка запросов"
    >
      <Skeleton className="mx-auto h-6 w-48" />
      <Skeleton className="h-11" />
      <Skeleton className="h-11" />
    </div>
  )
}
