import { Skeleton } from "@/components/ui/skeleton";

export function NotificationsSkeleton() {
  const skeletonItems = Array.from({ length: 5 }, (_, i) => i);

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className="rounded-2xl border bg-card/60 overflow-hidden">
        <div className="flex items-center justify-between border-b px-5 py-4">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="h-4 w-16" />
        </div>
        <div className="divide-y">
          {skeletonItems.map((index) => (
            <div key={index} className="flex items-start gap-3.5 p-4">
              <Skeleton className="h-9 w-9 rounded-full shrink-0" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-14 w-full rounded-xl" />
                <Skeleton className="h-3 w-20" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
