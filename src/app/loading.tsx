import { PostCardSkeleton } from "@/components/PostCardSkeleton";

const SKELETON_ITEMS = [false, true, false, true, true, false, true, false];

export default function HomeLoading() {
  return (
    <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 min-[1800px]:columns-5 gap-4">
      {SKELETON_ITEMS.map((withImage, index) => (
        <div key={index} className="break-inside-avoid mb-4">
          <PostCardSkeleton withImage={withImage} />
        </div>
      ))}
    </div>
  );
}
