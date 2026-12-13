"use client";

import { useState } from "react";
import { useUser } from "@clerk/nextjs";
import toast from "react-hot-toast";
import { Loader2Icon } from "lucide-react";
import { createComment, getPosts } from "@/actions/post.action";
import { Avatar, AvatarImage } from "./ui/avatar";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";

type Post = Awaited<ReturnType<typeof getPosts>>[number];

interface ReplyComposerProps {
  postId: string;
  onCommentAdded: (comment: Post["comments"][number]) => void;
  variant?: "inline" | "modal";
}

export function ReplyComposer({
  postId,
  onCommentAdded,
  variant = "inline",
}: ReplyComposerProps) {
  const { user } = useUser();
  const [draft, setDraft] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const userImageUrl = user?.imageUrl || "/avatar.png";
  const userLabel = user?.fullName ?? user?.username ?? "Your avatar";

  const handleSubmit = async () => {
    const trimmed = draft.trim();
    if (!trimmed || isSubmitting) return;

    try {
      setIsSubmitting(true);
      const result = await createComment(postId, trimmed);
      if (result?.success && result.comment) {
        onCommentAdded(result.comment as Post["comments"][number]);
        setDraft("");
        toast.success("Reply posted");
      } else {
        toast.error(result?.error || "Failed to post reply");
      }
    } catch {
      toast.error("Failed to post reply");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && draft.trim()) {
      e.preventDefault();
      handleSubmit();
    }
  };

  if (variant === "modal") {
    return (
      <div className="flex gap-2.5 items-center">
        <Avatar className="h-9 w-9 shrink-0">
          <AvatarImage src={userImageUrl} alt={userLabel} />
        </Avatar>
        <Textarea
          rows={1}
          placeholder="Post your reply"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          className="min-h-0 h-9 resize-none rounded-full px-4 py-2 text-sm leading-5"
        />
        <Button
          size="sm"
          className="h-9 rounded-full px-4 text-xs font-medium shrink-0"
          onClick={handleSubmit}
          disabled={!draft.trim() || isSubmitting}
        >
          {isSubmitting ? (
            <Loader2Icon className="h-3.5 w-3.5 animate-spin" />
          ) : (
            "Reply"
          )}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex gap-2.5 pt-1">
      <Avatar className="h-7 w-7 shrink-0 mt-1">
        <AvatarImage src={userImageUrl} alt={userLabel} />
      </Avatar>
      <div className="flex-1 space-y-2">
        <Textarea
          placeholder="Post your reply"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          className="min-h-[60px] resize-none rounded-xl text-sm"
        />
        <div className="flex justify-end">
          <Button
            size="sm"
            className="h-8 rounded-full px-4 text-xs font-medium"
            onClick={handleSubmit}
            disabled={!draft.trim() || isSubmitting}
          >
            {isSubmitting ? (
              <Loader2Icon className="h-3.5 w-3.5 animate-spin" />
            ) : (
              "Reply"
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
