import { Skeleton } from "@/components/ui/skeleton";

interface PostCardSkeletonProps {
  withImage?: boolean;
}

export function PostCardSkeleton({ withImage = false }: PostCardSkeletonProps) {
  return (
    <div className="rounded-2xl bg-card p-3.5 sm:p-4">
      <div className="flex items-start gap-2.5">
        <Skeleton className="h-9 w-9 rounded-full shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-3 w-16" />
          </div>

          <div className="mt-2.5 space-y-2">
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-4/5" />
          </div>

          {withImage && (
            <Skeleton className="mt-2.5 h-48 w-full rounded-2xl" />
          )}

          <div className="mt-3 flex items-center justify-between">
            <Skeleton className="h-3.5 w-8" />
            <Skeleton className="h-3.5 w-8" />
            <Skeleton className="h-3.5 w-8" />
            <Skeleton className="h-3.5 w-8" />
            <Skeleton className="h-3.5 w-6" />
          </div>
        </div>
      </div>
    </div>
  );
}
