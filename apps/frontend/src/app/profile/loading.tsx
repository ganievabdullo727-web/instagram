import { Skeleton } from '@/components/ui/skeleton'

export default function Loading() {
  return (
    <main aria-busy="true" className="mx-auto w-full max-w-[935px]">
      <div className="mx-auto flex max-w-[650px] items-center gap-5 p-4">
        <Skeleton className="size-18 shrink-0 rounded-full md:size-36" />
        <Skeleton className="h-16 flex-1" />
      </div>
      <Skeleton className="h-12 w-full" />
    </main>
  )
}
