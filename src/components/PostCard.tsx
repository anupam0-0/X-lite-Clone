"use client";

import {
  createComment,
  deletePost,
  getPosts,
  toggleLike,
} from "@/actions/post.action";
import { SignInButton, useUser } from "@clerk/nextjs";
import { useRef, useState } from "react";
import toast from "react-hot-toast";
import Link from "next/link";
import { Avatar, AvatarImage } from "./ui/avatar";
import { Button } from "./ui/button";
import {
  HeartIcon,
  Loader2Icon,
  MessageCircleIcon,
  Trash2Icon,
} from "lucide-react";
import { Textarea } from "./ui/textarea";
import { ImageLightbox } from "./ImageLightbox";
import { AuthorHoverCard } from "./AuthorHoverCard";
import { cn, formatCompactTime } from "@/lib/utils";

type Posts = Awaited<ReturnType<typeof getPosts>>;
type Post = Posts[number];

function PostCard({
  post,
  dbUserId,
  className,
}: {
  post: Post;
  dbUserId: string | null;
  className?: string;
}) {
  const { user } = useUser();
  const [newComment, setNewComment] = useState("");
  const [isCommenting, setIsCommenting] = useState(false);
  const [isLiking, setIsLiking] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [hasLiked, setHasLiked] = useState(
    post.likes.some((like) => like.userId === dbUserId)
  );
  const [optimisticLikes, setOptimisticLikes] = useState(post._count.likes);
  const [showComments, setShowComments] = useState(false);
  const [isImageOpen, setIsImageOpen] = useState(false);
  const thumbRef = useRef<HTMLImageElement>(null);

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

  const handleAddComment = async () => {
    if (!newComment.trim() || isCommenting) return;
    try {
      setIsCommenting(true);
      const result = await createComment(post.id, newComment.trim());
      if (result?.success) {
        setNewComment("");
        toast.success("Reply posted");
      }
    } catch {
      toast.error("Failed to post reply");
    } finally {
      setIsCommenting(false);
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
    }
  };

  return (
    <article
      className={cn(
        "rounded-2xl bg-card/60 p-4 transition-colors duration-150 hover:bg-card",
        className
      )}
    >
      <div className="flex gap-3">
        <AuthorHoverCard author={post.author} dbUserId={dbUserId}>
          <Link href={`/profile/${post.author.username}`} className="shrink-0">
            <Avatar className="h-9 w-9 border">
              <AvatarImage src={post.author.image ?? "/avatar.png"} />
            </Avatar>
          </Link>
        </AuthorHoverCard>

        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 min-w-0 text-sm">
              <AuthorHoverCard author={post.author} dbUserId={dbUserId}>
                <Link
                  href={`/profile/${post.author.username}`}
                  className="font-semibold tracking-tight hover:underline truncate"
                >
                  {post.author.name ?? post.author.username}
                </Link>
              </AuthorHoverCard>
              <Link
                href={`/profile/${post.author.username}`}
                className="text-muted-foreground truncate"
              >
                @{post.author.username}
              </Link>
              <span className="text-muted-foreground">·</span>
              <time
                dateTime={new Date(post.createdAt).toISOString()}
                title={new Date(post.createdAt).toLocaleString()}
                className="text-xs text-muted-foreground whitespace-nowrap tabular-nums"
              >
                {formatCompactTime(post.createdAt)}
              </time>
            </div>

            {dbUserId === post.authorId && (
              <div className="flex items-center gap-1 shrink-0">
                {confirmDelete ? (
                  <div className="animate-enter-scale flex items-center gap-1">
                    <Button
                      variant="destructive"
                      size="sm"
                      className="h-7 rounded-full px-2.5 text-xs"
                      onClick={handleDeletePost}
                      disabled={isDeleting}
                    >
                      {isDeleting ? (
                        <Loader2Icon className="h-3 w-3 animate-spin" />
                      ) : (
                        "Delete"
                      )}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 rounded-full px-2 text-xs"
                      onClick={() => setConfirmDelete(false)}
                      disabled={isDeleting}
                    >
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 rounded-full text-muted-foreground hover:text-destructive"
                    onClick={() => setConfirmDelete(true)}
                    aria-label="Delete post"
                  >
                    <Trash2Icon className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            )}
          </div>

          {post.content && (
            <p className="text-[15px] leading-relaxed whitespace-pre-wrap break-words">
              {post.content}
            </p>
          )}

          {post.image && (
            <>
              <button
                type="button"
                onClick={() => setIsImageOpen(true)}
                className="block w-full aspect-[4/3] rounded-xl overflow-hidden cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="Zoom post image"
              >
                <img
                  ref={thumbRef}
                  src={post.image}
                  alt="Post content"
                  className="w-full h-full object-contain"
                />
              </button>

              <ImageLightbox
                src={post.image}
                alt="Post content"
                open={isImageOpen}
                sourceRef={thumbRef}
                onClose={() => setIsImageOpen(false)}
              />
            </>
          )}

          <div className="flex items-center gap-1 pt-1 -ml-2">
            {user ? (
              <Button
                variant="ghost"
                size="sm"
                className={cn(
                  "h-8 rounded-full px-2.5 gap-1.5 text-muted-foreground",
                  hasLiked
                    ? "text-rose-500 hover:text-rose-600"
                    : "hover:text-rose-500"
                )}
                onClick={handleLike}
                aria-label={hasLiked ? "Unlike post" : "Like post"}
              >
                <HeartIcon
                  className={cn(
                    "h-4 w-4 transition-transform duration-150 ease-[var(--ease-out)]",
                    hasLiked ? "fill-current scale-110" : "scale-100"
                  )}
                />
                <span className="text-xs tabular-nums">{optimisticLikes}</span>
              </Button>
            ) : (
              <SignInButton mode="modal">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 rounded-full px-2.5 gap-1.5 text-muted-foreground hover:text-rose-500"
                >
                  <HeartIcon className="h-4 w-4" />
                  <span className="text-xs tabular-nums">
                    {optimisticLikes}
                  </span>
                </Button>
              </SignInButton>
            )}

            <Button
              variant="ghost"
              size="sm"
              className={cn(
                "h-8 rounded-full px-2.5 gap-1.5 text-muted-foreground hover:text-foreground",
                showComments && "text-foreground bg-secondary/70"
              )}
              onClick={() => setShowComments((prev) => !prev)}
              aria-label="Toggle replies"
            >
              <MessageCircleIcon className="h-4 w-4" />
              <span className="text-xs tabular-nums">
                {post.comments.length}
              </span>
            </Button>
          </div>

          {showComments && (
            <div className="animate-enter-up space-y-3 pt-3 border-t">
              {post.comments.length > 0 && (
                <div className="space-y-3">
                  {post.comments.map((comment) => (
                    <div key={comment.id} className="flex gap-2.5">
                      <Link
                        href={`/profile/${comment.author.username}`}
                        className="shrink-0"
                      >
                        <Avatar className="h-7 w-7 border">
                          <AvatarImage
                            src={comment.author.image ?? "/avatar.png"}
                          />
                        </Avatar>
                      </Link>
                      <div className="flex-1 min-w-0 rounded-xl bg-muted/40 px-3 py-2">
                        <div className="flex flex-wrap items-center gap-x-1.5 text-xs">
                          <Link
                            href={`/profile/${comment.author.username}`}
                            className="font-medium hover:underline"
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
                        <p className="mt-1 text-sm leading-relaxed break-words">
                          {comment.content}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {user ? (
                <div className="flex gap-2.5 pt-1">
                  <Avatar className="h-7 w-7 border shrink-0 mt-1">
                    <AvatarImage src={user?.imageUrl || "/avatar.png"} />
                  </Avatar>
                  <div className="flex-1 space-y-2">
                    <Textarea
                      placeholder="Write a reply..."
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      onKeyDown={(e) => {
                        if (
                          (e.metaKey || e.ctrlKey) &&
                          e.key === "Enter" &&
                          newComment.trim()
                        ) {
                          e.preventDefault();
                          handleAddComment();
                        }
                      }}
                      className="min-h-[64px] resize-none rounded-xl text-sm"
                    />
                    <div className="flex justify-end">
                      <Button
                        size="sm"
                        className="h-8 rounded-full px-4 text-xs font-medium"
                        onClick={handleAddComment}
                        disabled={!newComment.trim() || isCommenting}
                      >
                        {isCommenting ? (
                          <Loader2Icon className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          "Reply"
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between rounded-xl border bg-muted/20 px-3 py-2.5 text-xs text-muted-foreground">
                  <span>Sign in to reply to this post.</span>
                  <SignInButton mode="modal">
                    <Button size="sm" variant="outline" className="h-7 rounded-full px-3 text-xs">
                      Sign in
                    </Button>
                  </SignInButton>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

export default PostCard;
