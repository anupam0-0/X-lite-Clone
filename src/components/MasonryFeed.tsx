"use client";

import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { getPosts, getPostsPage } from "@/actions/post.action";
import { CreatePost } from "./CreatePost";
import PostCard from "./PostCard";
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
  const [posts, setPosts] = useState<Posts>(initialPosts);
  const [nextCursor, setNextCursor] = useState<string | null>(
    initialNextCursor
  );
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const isFetchingRef = useRef(false);

  useEffect(() => {
    setPosts(initialPosts);
    setNextCursor(initialNextCursor);
  }, [initialPosts, initialNextCursor]);

  const loadMore = useCallback(async () => {
    if (!nextCursor || isFetchingRef.current) return;
    isFetchingRef.current = true;
    setIsLoadingMore(true);

    try {
      const page = await getPostsPage({ cursor: nextCursor, limit: 15 });
      setPosts((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        const fresh = page.posts.filter((p) => !seen.has(p.id));
        return [...prev, ...fresh];
      });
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
    posts.length > SUGGESTION_AFTER_POST_INDEX
      ? SUGGESTION_AFTER_POST_INDEX
      : posts.length - 1;

  return (
    <div className="space-y-6">
      <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 2xl:columns-5 gap-4">
        {isSignedIn && (
          <div className="break-inside-avoid mb-4">
            <CreatePost />
          </div>
        )}

        {posts.length > 0 ? (
          posts.map((post, index) => (
            <Fragment key={post.id}>
              <div className="break-inside-avoid mb-4">
                <PostCard post={post} dbUserId={dbUserId} />
              </div>
              {index === suggestionIndex && whoToFollowSlot && (
                <div className="break-inside-avoid mb-4">{whoToFollowSlot}</div>
              )}
            </Fragment>
          ))
        ) : (
          <>
            <div className="break-inside-avoid mb-4 rounded-2xl bg-card/60 p-10 text-center">
              <p className="text-sm font-medium">No posts yet</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {isSignedIn
                  ? "Share the first post."
                  : "Sign in to start the conversation."}
              </p>
            </div>
            {whoToFollowSlot && (
              <div className="break-inside-avoid mb-4">{whoToFollowSlot}</div>
            )}
          </>
        )}
      </div>

      <div ref={sentinelRef} className="flex justify-center py-4">
        {isLoadingMore ? (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2Icon className="h-4 w-4 animate-spin" />
            <span>Loading more posts</span>
          </div>
        ) : !nextCursor && posts.length > 0 ? (
          <p className="text-xs text-muted-foreground">
            You&apos;re all caught up
          </p>
        ) : null}
      </div>
    </div>
  );
}
