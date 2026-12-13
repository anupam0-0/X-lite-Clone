"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getPosts, getPostsPage } from "@/actions/post.action";
import { CreatePost } from "./CreatePost";
import PostCard from "./PostCard";
import { PostCardSkeleton } from "./PostCardSkeleton";
import { Loader2Icon } from "lucide-react";

type Posts = Awaited<ReturnType<typeof getPosts>>;

interface MasonryFeedProps {
  initialPosts: Posts;
  initialNextCursor: string | null;
  dbUserId: string | null;
  isSignedIn: boolean;
  whoToFollowSlot: React.ReactNode;
}

const SUGGESTION_AFTER_POST_INDEX = 4;

export function MasonryFeed({
  initialPosts,
  initialNextCursor,
  dbUserId,
  isSignedIn,
  whoToFollowSlot,
}: MasonryFeedProps) {
  const [extraPages, setExtraPages] = useState<Posts[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(
    initialNextCursor
  );
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const isFetchingRef = useRef(false);
  const seenIdsRef = useRef<Set<string>>(new Set(initialPosts.map((p) => p.id)));

  const loadMore = useCallback(async () => {
    if (!nextCursor || isFetchingRef.current) return;
    isFetchingRef.current = true;
    setIsLoadingMore(true);

    try {
      const page = await getPostsPage({ cursor: nextCursor, limit: 15 });
      const fresh = page.posts.filter((p) => !seenIdsRef.current.has(p.id));
      fresh.forEach((p) => seenIdsRef.current.add(p.id));
      if (fresh.length > 0) {
        setExtraPages((prev) => [...prev, fresh]);
      }
      setNextCursor(page.nextCursor);
    } catch (error) {
      console.error("Failed to load more posts:", error);
    } finally {
      isFetchingRef.current = false;
      setIsLoadingMore(false);
    }
  }, [nextCursor]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !nextCursor) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          loadMore();
        }
      },
      { rootMargin: "300px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [loadMore, nextCursor]);

  const suggestionIndex =
    initialPosts.length > SUGGESTION_AFTER_POST_INDEX
      ? SUGGESTION_AFTER_POST_INDEX
      : initialPosts.length - 1;

  const initialItems = useMemo(() => {
    const items: { key: string; node: React.ReactNode }[] = [];

    if (isSignedIn) {
      items.push({ key: "create-post", node: <CreatePost /> });
    }

    if (initialPosts.length > 0) {
      initialPosts.forEach((post, index) => {
        items.push({
          key: post.id,
          node: <PostCard post={post} dbUserId={dbUserId} priority={index < 4} />,
        });
        if (index === suggestionIndex && whoToFollowSlot) {
          items.push({ key: "who-to-follow", node: whoToFollowSlot });
        }
      });
    } else {
      items.push({
        key: "empty-state",
        node: (
          <div className="rounded-2xl bg-card/60 p-10 text-center">
            <p className="text-sm font-medium">No posts yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {isSignedIn
                ? "Share the first post."
                : "Sign in to start the conversation."}
            </p>
          </div>
        ),
      });
      if (whoToFollowSlot) {
        items.push({ key: "who-to-follow", node: whoToFollowSlot });
      }
    }

    return items;
  }, [dbUserId, initialPosts, isSignedIn, suggestionIndex, whoToFollowSlot]);

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 min-[1800px]:columns-5 gap-4">
          {initialItems.map((item) => (
            <div key={item.key} className="break-inside-avoid mb-4">
              {item.node}
            </div>
          ))}
        </div>

        {extraPages.map((pagePosts, pageIndex) => (
          <div
            key={pagePosts[0]?.id ?? pageIndex}
            className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 min-[1800px]:columns-5 gap-4"
          >
            {pagePosts.map((post) => (
              <div key={post.id} className="break-inside-avoid mb-4">
                <PostCard post={post} dbUserId={dbUserId} priority={false} />
              </div>
            ))}
          </div>
        ))}

        {isLoadingMore && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 min-[1800px]:grid-cols-5 gap-4">
            <PostCardSkeleton withImage />
            <PostCardSkeleton />
          </div>
        )}
      </div>

      <div ref={sentinelRef} className="flex justify-center py-4">
        {isLoadingMore ? (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2Icon className="h-4 w-4 animate-spin" />
            <span>Loading more posts</span>
          </div>
        ) : !nextCursor && initialPosts.length > 0 ? (
          <p className="text-xs text-muted-foreground">
            You&apos;re all caught up
          </p>
        ) : null}
      </div>
    </div>
  );
}
