"use client";

import Link from "next/link";
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { SignInButton, useUser } from "@clerk/nextjs";
import {
  BarChart2Icon,
  BookmarkIcon,
  CheckIcon,
  HeartIcon,
  Loader2Icon,
  MessageCircleIcon,
  Repeat2Icon,
  ShareIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";
import { getPosts } from "@/actions/post.action";
import { Avatar, AvatarImage } from "./ui/avatar";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import { RichText } from "./RichText";
import { cn, formatCompactNumber, formatCompactTime } from "@/lib/utils";

type Post = Awaited<ReturnType<typeof getPosts>>[number];

interface PostDetailModalProps {
  open: boolean;
  onClose: () => void;
  post: Post;
  comments: Post["comments"];
  dbUserId: string | null;
  hasLiked: boolean;
  optimisticLikes: number;
  hasReposted: boolean;
  optimisticReposts: number;
  hasBookmarked: boolean;
  optimisticViews: number;
  copied: boolean;
  newComment: string;
  setNewComment: (val: string) => void;
  isCommenting: boolean;
  deletingCommentId: string | null;
  onLike: () => void;
  onRepost: () => void;
  onBookmark: () => void;
  onShare: () => void;
  onAddComment: () => void;
  onDeleteComment: (commentId: string) => void;
}

export function PostDetailModal({
  open,
  onClose,
  post,
  comments,
  dbUserId,
  hasLiked,
  optimisticLikes,
  hasReposted,
  optimisticReposts,
  hasBookmarked,
  optimisticViews,
  copied,
  newComment,
  setNewComment,
  isCommenting,
  deletingCommentId,
  onLike,
  onRepost,
  onBookmark,
  onShare,
  onAddComment,
  onDeleteComment,
}: PostDetailModalProps) {
  const { user } = useUser();

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  const hasImage = Boolean(post.image);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Post by ${post.author.name ?? post.author.username}`}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
    >
      <div
        className="fixed inset-0 bg-black/80 backdrop-blur-sm animate-enter-scale"
        onClick={onClose}
      />

      <div
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "animate-enter-scale relative z-10 flex w-full overflow-hidden rounded-2xl border border-border/60 bg-card shadow-2xl",
          hasImage
            ? "max-w-5xl h-[88vh] flex-col md:flex-row"
            : "max-w-xl max-h-[85vh] flex-col"
        )}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close post modal"
          className="absolute top-3 right-3 z-20 flex h-8 w-8 items-center justify-center rounded-full bg-background/80 text-foreground border border-border/60 backdrop-blur-sm transition-transform duration-150 hover:bg-background active:scale-95"
        >
          <XIcon className="h-4 w-4" />
        </button>

        {hasImage && post.image && (
          <div className="flex-1 min-h-0 bg-black/95 flex items-center justify-center p-2 sm:p-4">
            <img
              src={post.image}
              alt="Post content"
              className="max-h-full max-w-full w-auto h-auto object-contain rounded-lg"
            />
          </div>
        )}

        <div
          className={cn(
            "flex flex-col min-h-0 bg-card",
            hasImage ? "w-full md:w-[400px] lg:w-[420px] shrink-0 border-t md:border-t-0 md:border-l border-border/60" : "w-full flex-1"
          )}
        >
          {/* Header + Post body + Action bar */}
          <div className="p-4 border-b border-border/50 shrink-0">
            <div className="flex items-center gap-3 pr-8">
              <Link
                href={`/profile/${post.author.username}`}
                onClick={onClose}
                className="shrink-0"
              >
                <Avatar className="h-10 w-10">
                  <AvatarImage src={post.author.image ?? "/avatar.png"} />
                </Avatar>
              </Link>
              <div className="min-w-0">
                <Link
                  href={`/profile/${post.author.username}`}
                  onClick={onClose}
                  className="block font-semibold text-sm leading-tight hover:underline truncate"
                >
                  {post.author.name ?? post.author.username}
                </Link>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Link
                    href={`/profile/${post.author.username}`}
                    onClick={onClose}
                    className="truncate"
                  >
                    @{post.author.username}
                  </Link>
                  <span>·</span>
                  <time
                    dateTime={new Date(post.createdAt).toISOString()}
                    title={new Date(post.createdAt).toLocaleString()}
                    className="tabular-nums"
                  >
                    {formatCompactTime(post.createdAt)}
                  </time>
                </div>
              </div>
            </div>

            {post.content && (
              <RichText
                content={post.content}
                className="mt-3 text-sm leading-relaxed space-y-1"
              />
            )}

            <div className="mt-3 -ml-2 flex items-center justify-between gap-1 text-muted-foreground">
              <div className="flex items-center gap-0.5 text-xs text-sky-500">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sky-500/10">
                  <MessageCircleIcon className="h-4 w-4" />
                </span>
                <span className="tabular-nums">
                  {formatCompactNumber(comments.length)}
                </span>
              </div>

              {user ? (
                <button
                  type="button"
                  onClick={onRepost}
                  aria-label={hasReposted ? "Undo repost" : "Repost"}
                  className={cn(
                    "group flex items-center gap-0.5 text-xs transition-colors duration-150",
                    hasReposted ? "text-emerald-500" : "hover:text-emerald-500"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-150 group-active:scale-95",
                      hasReposted
                        ? "bg-emerald-500/10"
                        : "group-hover:bg-emerald-500/10"
                    )}
                  >
                    <Repeat2Icon className="h-4 w-4" />
                  </span>
                  <span className="tabular-nums">
                    {formatCompactNumber(optimisticReposts)}
                  </span>
                </button>
              ) : (
                <SignInButton mode="modal">
                  <button
                    type="button"
                    className="group flex items-center gap-0.5 text-xs hover:text-emerald-500"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-full group-hover:bg-emerald-500/10">
                      <Repeat2Icon className="h-4 w-4" />
                    </span>
                    <span className="tabular-nums">
                      {formatCompactNumber(optimisticReposts)}
                    </span>
                  </button>
                </SignInButton>
              )}

              {user ? (
                <button
                  type="button"
                  onClick={onLike}
                  aria-label={hasLiked ? "Unlike post" : "Like post"}
                  className={cn(
                    "group flex items-center gap-0.5 text-xs transition-colors duration-150",
                    hasLiked ? "text-rose-500" : "hover:text-rose-500"
                  )}
                >
                  <span
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-150 group-active:scale-95",
                      hasLiked ? "bg-rose-500/10" : "group-hover:bg-rose-500/10"
                    )}
                  >
                    <HeartIcon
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
                    className="group flex items-center gap-0.5 text-xs hover:text-rose-500"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-full group-hover:bg-rose-500/10">
                      <HeartIcon className="h-4 w-4" />
                    </span>
                    <span className="tabular-nums">
                      {formatCompactNumber(optimisticLikes)}
                    </span>
                  </button>
                </SignInButton>
              )}

              <div className="flex items-center gap-0.5 text-xs">
                <span className="flex h-8 w-8 items-center justify-center rounded-full">
                  <BarChart2Icon className="h-4 w-4" />
                </span>
                <span className="tabular-nums">
                  {formatCompactNumber(optimisticViews)}
                </span>
              </div>

              <div className="flex items-center">
                {user ? (
                  <button
                    type="button"
                    onClick={onBookmark}
                    aria-label={hasBookmarked ? "Remove bookmark" : "Bookmark"}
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
                          "h-4 w-4",
                          hasBookmarked && "fill-current"
                        )}
                      />
                    </span>
                  </button>
                ) : (
                  <SignInButton mode="modal">
                    <button
                      type="button"
                      className="group flex items-center text-xs hover:text-sky-500"
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-full group-hover:bg-sky-500/10">
                        <BookmarkIcon className="h-4 w-4" />
                      </span>
                    </button>
                  </SignInButton>
                )}

                <button
                  type="button"
                  onClick={onShare}
                  aria-label="Share post"
                  className="group flex items-center text-xs hover:text-sky-500"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full group-hover:bg-sky-500/10 group-active:scale-95">
                    {copied ? (
                      <CheckIcon className="h-4 w-4 text-emerald-500" />
                    ) : (
                      <ShareIcon className="h-4 w-4" />
                    )}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Scrollable comments list */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {comments.length > 0 ? (
              comments.map((comment) => (
                <div key={comment.id} className="flex gap-2.5">
                  <Link
                    href={`/profile/${comment.author.username}`}
                    onClick={onClose}
                    className="shrink-0"
                  >
                    <Avatar className="h-8 w-8">
                      <AvatarImage
                        src={comment.author.image ?? "/avatar.png"}
                      />
                    </Avatar>
                  </Link>
                  <div className="flex-1 min-w-0 rounded-xl bg-muted/40 px-3 py-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-x-1.5 text-xs min-w-0">
                        <Link
                          href={`/profile/${comment.author.username}`}
                          onClick={onClose}
                          className="font-semibold hover:underline"
                        >
                          {comment.author.name ?? comment.author.username}
                        </Link>
                        <span className="text-muted-foreground">
                          @{comment.author.username}
                        </span>
                        <span className="text-muted-foreground">·</span>
                        <time
                          dateTime={new Date(comment.createdAt).toISOString()}
                          title={new Date(comment.createdAt).toLocaleString()}
                          className="text-muted-foreground tabular-nums"
                        >
                          {formatCompactTime(comment.createdAt)}
                        </time>
                      </div>

                      {dbUserId === comment.author.id && (
                        <button
                          type="button"
                          onClick={() => onDeleteComment(comment.id)}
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
              ))
            ) : (
              <div className="py-10 text-center text-xs text-muted-foreground">
                No replies yet. Be the first to reply.
              </div>
            )}
          </div>

          {/* Reply composer */}
          <div className="p-3.5 border-t border-border/50 shrink-0 bg-card">
            {user ? (
              <div className="flex gap-2.5 items-center">
                <Avatar className="h-9 w-9 shrink-0">
                  <AvatarImage src={user.imageUrl || "/avatar.png"} />
                </Avatar>
                <Textarea
                  rows={1}
                  placeholder="Post your reply"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  onKeyDown={(e) => {
                    if (
                      (e.metaKey || e.ctrlKey) &&
                      e.key === "Enter" &&
                      newComment.trim()
                    ) {
                      e.preventDefault();
                      onAddComment();
                    }
                  }}
                  className="min-h-0 h-9 resize-none rounded-full px-4 py-2 text-sm leading-5"
                />
                <Button
                  size="sm"
                  className="h-9 rounded-full px-4 text-xs font-medium shrink-0"
                  onClick={onAddComment}
                  disabled={!newComment.trim() || isCommenting}
                >
                  {isCommenting ? (
                    <Loader2Icon className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    "Reply"
                  )}
                </Button>
              </div>
            ) : (
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Sign in to reply to this post.</span>
                <SignInButton mode="modal">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 rounded-full px-4 text-xs"
                  >
                    Sign in
                  </Button>
                </SignInButton>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
