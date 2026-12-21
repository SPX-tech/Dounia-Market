import { Skeleton } from '@/components/ui/skeleton'

export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col">
      <Skeleton className="aspect-[4/5] w-full rounded-2xl bg-secondary" />
      <div className="mt-2.5 flex flex-col gap-1.5 px-0.5">
        <Skeleton className="h-4 w-24 rounded-md bg-secondary" />
        <Skeleton className="h-3.5 w-4/5 rounded-md bg-secondary" />
        <Skeleton className="h-3 w-1/2 rounded-md bg-secondary" />
      </div>
    </div>
  )
}
