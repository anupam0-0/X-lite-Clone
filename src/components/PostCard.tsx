"use client";

import {
  deleteComment,
  deletePost,
  getPosts,
  incrementPostView,
  toggleBookmark,
  toggleLike,
  toggleRepost,
} from "@/actions/post.action";
import { SignInButton } from "@clerk/nextjs";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import Link from "next/link";
import Image from "next/image";
import { Avatar, AvatarImage } from "./ui/avatar";
import { Button } from "./ui/button";
import {
  BarChart2Icon,
  BookmarkIcon,
  CheckIcon,
  ExternalLinkIcon,
  HeartIcon,
  ImageOffIcon,
  Loader2Icon,
  MessageCircleIcon,
  MoreHorizontalIcon,
  Repeat2Icon,
  ShareIcon,
  Trash2Icon,
} from "lucide-react";
import dynamic from "next/dynamic";
import { AuthorHoverCard } from "./AuthorHoverCard";
import { FormattedTime } from "./FormattedTime";
import { ReplyComposer } from "./ReplyComposer";
import { RichText } from "./RichText";
import { Skeleton } from "./ui/skeleton";
import { cn, formatCompactNumber, getFeedImageUrl } from "@/lib/utils";

const ImageLightbox = dynamic(
  () => import("./ImageLightbox").then((m) => m.ImageLightbox),
  { ssr: false }
);

const PostDetailModal = dynamic(
  () => import("./PostDetailModal").then((m) => m.PostDetailModal),
  { ssr: false }
);

type Posts = Awaited<ReturnType<typeof getPosts>>;
type Post = Posts[number];

const viewedPostIds = new Set<string>();
const viewCallbacks = new WeakMap<Element, () => void>();
let sharedViewObserver: IntersectionObserver | null = null;

function getSharedViewObserver(): IntersectionObserver {
  if (!sharedViewObserver) {
    sharedViewObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const cb = viewCallbacks.get(entry.target);
          if (cb) {
            sharedViewObserver?.unobserve(entry.target);
            viewCallbacks.delete(entry.target);
            cb();
          }
        }
      },
      { threshold: 0.5 }
    );
  }
  return sharedViewObserver;
}

const PostCard = memo(function PostCard({
  post,
  dbUserId,
  className,
  defaultShowComments = false,
  priority = false,
}: {
  post: Post;
  dbUserId: string | null;
  className?: string;
  defaultShowComments?: boolean;
  priority?: boolean;
}) {
  const isSignedIn = Boolean(dbUserId);
  const [comments, setComments] = useState(post.comments);
  const [deletingCommentId, setDeletingCommentId] = useState<string | null>(
    null
  );
  const [isLiking, setIsLiking] = useState(false);
  const [isReposting, setIsReposting] = useState(false);
  const [isBookmarking, setIsBookmarking] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copied, setCopied] = useState(false);

  const [hasLiked, setHasLiked] = useState(
    post.likes.some((like) => like.userId === dbUserId)
  );
  const [optimisticLikes, setOptimisticLikes] = useState(post._count.likes);

  const [hasReposted, setHasReposted] = useState(
    (post.reposts ?? []).some((repost) => repost.userId === dbUserId)
  );
  const [optimisticReposts, setOptimisticReposts] = useState(
    post._count.reposts ?? 0
  );

  const [hasBookmarked, setHasBookmarked] = useState(
    (post.bookmarks ?? []).some((b) => b.userId === dbUserId)
  );
  const [optimisticViews, setOptimisticViews] = useState(post.views ?? 0);

  const [showComments, setShowComments] = useState(defaultShowComments);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isImageOpen, setIsImageOpen] = useState(false);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [errorSrc, setErrorSrc] = useState<string | null>(null);
  const cardRef = useRef<HTMLElement>(null);
  const thumbRef = useRef<HTMLImageElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const feedImageUrl = post.image ? getFeedImageUrl(post.image) : null;
  const imgLoaded = Boolean(feedImageUrl && loadedSrc === feedImageUrl);
  const imgError = Boolean(feedImageUrl && errorSrc === feedImageUrl);

  useEffect(() => {
    const img = thumbRef.current;
    if (!feedImageUrl || !img?.complete) return;
    queueMicrotask(() => {
      if (img.naturalWidth > 0) {
        setLoadedSrc(feedImageUrl);
      } else {
        setErrorSrc(feedImageUrl);
      }
    });
  }, [feedImageUrl]);

  useEffect(() => {
    const el = cardRef.current;
    if (!el || viewedPostIds.has(post.id)) return;

    const observer = getSharedViewObserver();
    viewCallbacks.set(el, () => {
      if (viewedPostIds.has(post.id)) return;
      viewedPostIds.add(post.id);
      setOptimisticViews((prev) => prev + 1);
      incrementPostView(post.id);
    });
    observer.observe(el);

    return () => {
      observer.unobserve(el);
      viewCallbacks.delete(el);
    };
  }, [post.id]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
        setConfirmDelete(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [menuOpen]);

  const handleLike = async () => {
    if (isLiking) return;
    const nextLiked = !hasLiked;
    try {
      setIsLiking(true);
      setHasLiked(nextLiked);
      setOptimisticLikes((prev) => prev + (nextLiked ? 1 : -1));
      await toggleLike(post.id);
    } catch {
      setOptimisticLikes(post._count.likes);
      setHasLiked(post.likes.some((like) => like.userId === dbUserId));
    } finally {
      setIsLiking(false);
    }
  };

  const handleRepost = async () => {
    if (isReposting) return;
    const nextReposted = !hasReposted;
    try {
      setIsReposting(true);
      setHasReposted(nextReposted);
      setOptimisticReposts((prev) => prev + (nextReposted ? 1 : -1));
      const res = await toggleRepost(post.id);
      if (res && !res.success) {
        throw new Error(res.error);
      }
    } catch {
      setOptimisticReposts(post._count.reposts ?? 0);
      setHasReposted(
        (post.reposts ?? []).some((repost) => repost.userId === dbUserId)
      );
      toast.error("Failed to repost");
    } finally {
      setIsReposting(false);
    }
  };

  const handleBookmark = async () => {
    if (isBookmarking) return;
    const nextBookmarked = !hasBookmarked;
    try {
      setIsBookmarking(true);
      setHasBookmarked(nextBookmarked);
      const res = await toggleBookmark(post.id);
      if (!res?.success) throw new Error(res?.error);
      toast.success(
        nextBookmarked ? "Saved to Bookmarks" : "Removed from Bookmarks"
      );
    } catch {
      setHasBookmarked(
        (post.bookmarks ?? []).some((b) => b.userId === dbUserId)
      );
      toast.error("Failed to update bookmark");
    } finally {
      setIsBookmarking(false);
    }
  };

  const handleCommentAdded = useCallback(
    (comment: Post["comments"][number]) => {
      setComments((prev) => [...prev, comment]);
    },
    []
  );

  const handleCloseDetail = useCallback(() => {
    setIsDetailOpen(false);
  }, []);

  const handleDeleteComment = async (commentId: string) => {
    if (deletingCommentId) return;
    try {
      setDeletingCommentId(commentId);
      const result = await deleteComment(commentId);
      if (result.success) {
        setComments((prev) => prev.filter((c) => c.id !== commentId));
        toast.success("Reply deleted");
      } else {
        toast.error(result.error || "Failed to delete reply");
      }
    } catch {
      toast.error("Failed to delete reply");
    } finally {
      setDeletingCommentId(null);
    }
  };

  const handleDeletePost = async () => {
    if (isDeleting) return;
    try {
      setIsDeleting(true);
      const result = await deletePost(post.id);
      if (result.success) {
        toast.success("Post deleted");
      } else {
        throw new Error(result.error);
      }
    } catch {
      toast.error("Failed to delete post");
    } finally {
      setIsDeleting(false);
      setConfirmDelete(false);
      setMenuOpen(false);
    }
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/post/${post.id}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${post.author.name ?? post.author.username} on X-lite`,
          text: post.content ?? undefined,
          url: shareUrl,
        });
        return;
      }
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore user-cancelled share sheets
    }
  };

  const isOwner = dbUserId === post.authorId;

  const authorTrigger = useMemo(
    () => (
      <Link
        href={`/profile/${post.author.username}`}
        prefetch={false}
        className="flex items-center gap-2 min-w-0 group"
      >
        <Avatar className="h-8 w-8 shrink-0">
          <AvatarImage
            src={post.author.image ?? "/avatar.png"}
            alt={post.author.name ?? post.author.username}
          />
        </Avatar>
        <span className="font-semibold tracking-tight group-hover:underline truncate">
          {post.author.name ?? post.author.username}
        </span>
      </Link>
    ),
    [post.author.image, post.author.name, post.author.username]
  );

  return (
    <article
      ref={cardRef}
      className={cn(
        "rounded-2xl bg-card/60 p-4 transition-colors duration-150 hover:bg-card [content-visibility:auto] [contain-intrinsic-size:auto_320px]",
        className
      )}
    >
      <div className="min-w-0">
        <div className="flex flex-nowrap items-center justify-between gap-2 h-8">
          <div className="flex items-center gap-1.5 min-w-0 text-sm leading-tight">
            <AuthorHoverCard author={post.author} dbUserId={dbUserId}>
              {authorTrigger}
            </AuthorHoverCard>
            <Link
              href={`/profile/${post.author.username}`}
              prefetch={false}
              className="text-xs text-muted-foreground truncate"
            >
              @{post.author.username}
            </Link>
            <span className="text-xs text-muted-foreground">·</span>
            <FormattedTime
              date={post.createdAt}
              className="text-xs text-muted-foreground whitespace-nowrap tabular-nums"
            />
          </div>

            <div ref={menuRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen((prev) => !prev);
                  setConfirmDelete(false);
                }}
                aria-label="Post options"
                className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-foreground active:scale-95"
              >
                <MoreHorizontalIcon className="h-4 w-4" />
              </button>

              {menuOpen && (
                <div className="animate-enter-scale origin-top-right absolute right-0 top-full z-30 mt-1 w-44 rounded-xl border border-border/60 bg-popover p-1 shadow-lg">
                  <Link
                    href={`/post/${post.id}`}
                    onClick={() => setMenuOpen(false)}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-secondary"
                  >
                    <MessageCircleIcon className="h-3.5 w-3.5" />
                    View post
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      handleShare();
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-secondary"
                  >
                    <ShareIcon className="h-3.5 w-3.5" />
                    Copy link
                  </button>
                  {post.image && (
                    <a
                      href={post.image}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setMenuOpen(false)}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-secondary"
                    >
                      <ExternalLinkIcon className="h-3.5 w-3.5" />
                      Open original image
                    </a>
                  )}
                  {isOwner && (
                    confirmDelete ? (
                      <div className="flex flex-col gap-1 p-1 border-t border-border/50 mt-1 pt-1.5">
                        <Button
                          variant="destructive"
                          size="sm"
                          className="h-8 w-full rounded-lg text-xs"
                          onClick={handleDeletePost}
                          disabled={isDeleting}
                        >
                          {isDeleting ? (
                            <Loader2Icon className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            "Confirm delete"
                          )}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 w-full rounded-lg text-xs"
                          onClick={() => setConfirmDelete(false)}
                          disabled={isDeleting}
                        >
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(true)}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-destructive transition-colors hover:bg-destructive/10 border-t border-border/50 mt-1 pt-2"
                      >
                        <Trash2Icon className="h-3.5 w-3.5" />
                        Delete post
                      </button>
                    )
                  )}
                </div>
              )}
            </div>
          </div>

          {post.content && (
            <RichText
              content={post.content}
              className="mt-2 text-sm leading-relaxed space-y-1"
            />
          )}

          {post.image && feedImageUrl && (
            <>
              {imgError ? (
                <div className="mt-2.5 relative w-full aspect-[4/3] flex items-center justify-center rounded-2xl overflow-hidden bg-muted/40">
                  <div className="flex flex-col items-center justify-center gap-1.5 py-10 px-4 text-xs text-muted-foreground">
                    <ImageOffIcon className="h-5 w-5 opacity-60" />
                    <span>Image unavailable</span>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsImageOpen(true)}
                  className="mt-2.5 relative w-full aspect-[4/3] flex items-center justify-center rounded-2xl overflow-hidden bg-muted/40 cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label="Zoom post image"
                >
                  {!priority && !imgLoaded && (
                    <Skeleton className="w-full h-full rounded-none" />
                  )}
                  <Image
                    ref={thumbRef}
                    src={feedImageUrl}
                    alt="Post content"
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, (max-width: 1800px) 25vw, 20vw"
                    loading={priority ? "eager" : undefined}
                    fetchPriority={priority ? "high" : undefined}
                    decoding="async"
                    onLoad={() => setLoadedSrc(feedImageUrl)}
                    onError={() => setErrorSrc(feedImageUrl)}
                    className={cn(
                      "object-contain transition-opacity duration-200",
                      priority || imgLoaded
                        ? "opacity-100"
                        : "opacity-0"
                    )}
                  />
                </button>
              )}

              {isImageOpen && (
                <ImageLightbox
                  src={post.image}
                  alt="Post content"
                  open={isImageOpen}
                  sourceRef={thumbRef}
                  onClose={() => setIsImageOpen(false)}
                />
              )}
            </>
          )}

          <div className="mt-2 -ml-2 flex items-center justify-between gap-1 text-muted-foreground">
            {/* Reply */}
            <button
              type="button"
              onClick={() => {
                if (defaultShowComments) {
                  setShowComments((prev) => !prev);
                } else {
                  setIsDetailOpen(true);
                }
              }}
              title="Reply"
              className={cn(
                "group flex items-center gap-0.5 text-xs transition-colors duration-150",
                showComments || isDetailOpen
                  ? "text-sky-500"
                  : "hover:text-sky-500"
              )}
            >
              <span className="sr-only">Reply </span>
              <span
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-150 group-active:scale-95",
                  showComments || isDetailOpen
                    ? "bg-sky-500/10"
                    : "group-hover:bg-sky-500/10"
                )}
              >
                <MessageCircleIcon className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="tabular-nums">
                {formatCompactNumber(comments.length)}
              </span>
            </button>

            {/* Repost */}
            {isSignedIn ? (
              <button
                type="button"
                onClick={handleRepost}
                title="Repost"
                className={cn(
                  "group flex items-center gap-0.5 text-xs transition-colors duration-150",
                  hasReposted ? "text-emerald-500" : "hover:text-emerald-500"
                )}
              >
                <span className="sr-only">
                  {hasReposted ? "Undo repost" : "Repost"}{" "}
                </span>
                <span
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-150 group-active:scale-95",
                    hasReposted
                      ? "bg-emerald-500/10"
                      : "group-hover:bg-emerald-500/10"
                  )}
                >
                  <Repeat2Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="tabular-nums">
                  {formatCompactNumber(optimisticReposts)}
                </span>
              </button>
            ) : (
              <SignInButton mode="modal">
                <button
                  type="button"
                  title="Repost"
                  className="group flex items-center gap-0.5 text-xs transition-colors duration-150 hover:text-emerald-500"
                >
                  <span className="sr-only">Sign in to repost </span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-150 group-hover:bg-emerald-500/10 group-active:scale-95">
                    <Repeat2Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="tabular-nums">
                    {formatCompactNumber(optimisticReposts)}
                  </span>
                </button>
              </SignInButton>
            )}

            {/* Like */}
            {isSignedIn ? (
              <button
                type="button"
                onClick={handleLike}
                title="Like"
                className={cn(
                  "group flex items-center gap-0.5 text-xs transition-colors duration-150",
                  hasLiked ? "text-rose-500" : "hover:text-rose-500"
                )}
              >
                <span className="sr-only">
                  {hasLiked ? "Unlike post" : "Like post"}{" "}
                </span>
                <span
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-150 group-active:scale-95",
                    hasLiked ? "bg-rose-500/10" : "group-hover:bg-rose-500/10"
                  )}
                >
                  <HeartIcon
                    aria-hidden="true"
                    className={cn(
                      "h-4 w-4 transition-transform duration-150 ease-[var(--ease-out)]",
                      hasLiked ? "fill-current scale-110" : "scale-100"
                    )}
                  />
                </span>
                <span className="tabular-nums">
                  {formatCompactNumber(optimisticLikes)}
                </span>
              </button>
            ) : (
              <SignInButton mode="modal">
                <button
                  type="button"
                  title="Like"
                  className="group flex items-center gap-0.5 text-xs transition-colors duration-150 hover:text-rose-500"
                >
                  <span className="sr-only">Sign in to like post </span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-150 group-hover:bg-rose-500/10 group-active:scale-95">
                    <HeartIcon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="tabular-nums">
                    {formatCompactNumber(optimisticLikes)}
                  </span>
                </button>
              </SignInButton>
            )}

            {/* Traffic / Views */}
            <div
              title={`${optimisticViews.toLocaleString()} views`}
              className="group flex items-center gap-0.5 text-xs transition-colors duration-150 hover:text-sky-500"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-150 group-hover:bg-sky-500/10">
                <BarChart2Icon className="h-4 w-4" />
              </span>
              <span className="tabular-nums">
                {formatCompactNumber(optimisticViews)}
              </span>
            </div>

            {/* Bookmark & Share */}
            <div className="flex items-center">
              {isSignedIn ? (
                <button
                  type="button"
                  onClick={handleBookmark}
                  aria-label={hasBookmarked ? "Remove bookmark" : "Bookmark post"}
                  title="Bookmark"
                  className={cn(
                    "group flex items-center text-xs transition-colors duration-150",
                    hasBookmarked ? "text-sky-500" : "hover:text-sky-500"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-150 group-active:scale-95",
                      hasBookmarked
                        ? "bg-sky-500/10"
                        : "group-hover:bg-sky-500/10"
                    )}
                  >
                    <BookmarkIcon
                      className={cn(
                        "h-4 w-4 transition-transform duration-150 ease-[var(--ease-out)]",
                        hasBookmarked && "fill-current scale-110"
                      )}
                    />
                  </span>
                </button>
              ) : (
                <SignInButton mode="modal">
                  <button
                    type="button"
                    aria-label="Sign in to bookmark post"
                    title="Bookmark"
                    className="group flex items-center text-xs transition-colors duration-150 hover:text-sky-500"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-150 group-hover:bg-sky-500/10 group-active:scale-95">
                      <BookmarkIcon className="h-4 w-4" />
                    </span>
                  </button>
                </SignInButton>
              )}

              <button
                type="button"
                onClick={handleShare}
                aria-label="Share post"
                title="Share"
                className="group flex items-center text-xs transition-colors duration-150 hover:text-sky-500"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-150 group-hover:bg-sky-500/10 group-active:scale-95">
                  {copied ? (
                    <CheckIcon className="h-4 w-4 text-emerald-500" />
                  ) : (
                    <ShareIcon className="h-4 w-4" />
                  )}
                </span>
              </button>
            </div>
          </div>

          {showComments && (
            <div className="animate-enter-up space-y-3 pt-3 mt-2 border-t border-border/50">
              {comments.length > 0 && (
                <div className="space-y-2.5">
                  {comments.map((comment) => (
                    <div key={comment.id} className="flex gap-2.5">
                      <Link
                        href={`/profile/${comment.author.username}`}
                        className="shrink-0"
                      >
                        <Avatar className="h-7 w-7">
                          <AvatarImage
                            src={comment.author.image ?? "/avatar.png"}
                            alt={comment.author.name ?? comment.author.username}
                          />
                        </Avatar>
                      </Link>
                      <div className="flex-1 min-w-0 rounded-xl bg-muted/40 px-3 py-2">
                        <div className="flex flex-nowrap items-center justify-between gap-2 h-8">
                          <div className="flex flex-wrap items-center gap-x-1.5 text-xs min-w-0">
                            <Link
                              href={`/profile/${comment.author.username}`}
                              className="font-semibold hover:underline"
                            >
                              {comment.author.name ?? comment.author.username}
                            </Link>
                            <span className="text-muted-foreground">
                              @{comment.author.username}
                            </span>
                            <span className="text-muted-foreground">·</span>
                            <FormattedTime
                              date={comment.createdAt}
                              className="text-muted-foreground tabular-nums"
                            />
                          </div>

                          {dbUserId === comment.author.id && (
                            <button
                              type="button"
                              onClick={() => handleDeleteComment(comment.id)}
                              disabled={deletingCommentId === comment.id}
                              aria-label="Delete reply"
                              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-50"
                            >
                              {deletingCommentId === comment.id ? (
                                <Loader2Icon className="h-3 w-3 animate-spin" />
                              ) : (
                                <Trash2Icon className="h-3 w-3" />
                              )}
                            </button>
                          )}
                        </div>
                        <RichText
                          content={comment.content}
                          className="mt-1 text-sm leading-snug space-y-0.5"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {isSignedIn ? (
                <ReplyComposer
                  postId={post.id}
                  onCommentAdded={handleCommentAdded}
                  variant="inline"
                />
              ) : (
                <div className="flex items-center justify-between rounded-xl bg-muted/20 px-3 py-2.5 text-xs text-muted-foreground">
                  <span>Sign in to reply to this post.</span>
                  <SignInButton mode="modal">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 rounded-full px-3 text-xs"
                    >
                      Sign in
                    </Button>
                  </SignInButton>
                </div>
              )}
            </div>
          )}
      </div>

      {isDetailOpen && (
        <PostDetailModal
          open={isDetailOpen}
          onClose={handleCloseDetail}
          post={post}
          comments={comments}
          dbUserId={dbUserId}
          hasLiked={hasLiked}
          optimisticLikes={optimisticLikes}
          hasReposted={hasReposted}
          optimisticReposts={optimisticReposts}
          hasBookmarked={hasBookmarked}
          optimisticViews={optimisticViews}
          copied={copied}
          deletingCommentId={deletingCommentId}
          onLike={handleLike}
          onRepost={handleRepost}
          onBookmark={handleBookmark}
          onShare={handleShare}
          onCommentAdded={handleCommentAdded}
          onDeleteComment={handleDeleteComment}
        />
      )}
    </article>
  );
});

export default PostCard;
