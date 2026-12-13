import { PostCardSkeleton } from "@/components/PostCardSkeleton";
import { Skeleton } from "@/components/ui/skeleton";

const SKELETON_ITEMS = [true, false, true, false, false, true, false, true];

export default function ExploreLoading() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-4 w-20" />
      <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 min-[1800px]:columns-5 gap-4">
        {SKELETON_ITEMS.map((withImage, index) => (
          <div key={index} className="break-inside-avoid mb-4">
            <PostCardSkeleton withImage={withImage} />
          </div>
        ))}
      </div>
    </div>
  );
}
