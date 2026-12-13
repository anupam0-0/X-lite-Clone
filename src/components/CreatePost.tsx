"use client";

import { memo, useEffect, useRef, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { createPost } from "@/actions/post.action";
import { toast } from "react-hot-toast";
import {
  BoldIcon,
  CodeIcon,
  ImageIcon,
  ItalicIcon,
  LinkIcon,
  ListIcon,
  Loader2Icon,
  XIcon,
} from "lucide-react";
import { Avatar, AvatarImage } from "./ui/avatar";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export const CreatePost = memo(function CreatePost() {
  const { user } = useUser();
  const [content, setContent] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isPosting, setIsPosting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const applyFormat = (prefix: string, suffix = prefix, placeholder = "text") => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? content.length;
    const end = el.selectionEnd ?? content.length;
    const selected = content.slice(start, end) || placeholder;
    const next =
      content.slice(0, start) + prefix + selected + suffix + content.slice(end);
    setContent(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(
        start + prefix.length,
        start + prefix.length + selected.length
      );
    });
  };

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const clearSelectedImage = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      toast.error("Please select a JPEG, PNG, WebP, or GIF image");
      event.target.value = "";
      return;
    }

    if (file.size <= 0 || file.size > MAX_IMAGE_SIZE_BYTES) {
      toast.error("Image must be between 1 byte and 5 MB");
      event.target.value = "";
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const uploadSelectedImage = async (file: File): Promise<string> => {
    const presignRes = await fetch("/api/upload/presign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        filename: file.name,
        contentType: file.type,
        sizeBytes: file.size,
      }),
    });

    const presignData = await presignRes.json();
    if (!presignRes.ok) {
      throw new Error(presignData?.error || "Failed to prepare image upload");
    }

    const uploadRes = await fetch(presignData.uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": file.type },
      body: file,
    });

    if (!uploadRes.ok) {
      throw new Error("Failed to upload image to storage");
    }

    return presignData.publicUrl as string;
  };

  const handleSubmit = async () => {
    const postContent = content.trim();
    if (!postContent && !selectedFile) return;
    if (isPosting) return;

    setIsPosting(true);
    try {
      let imageUrl = "";
      if (selectedFile) {
        imageUrl = await uploadSelectedImage(selectedFile);
      }

      const result = await createPost(postContent, imageUrl);
      if (result?.success) {
        setContent("");
        clearSelectedImage();
        toast.success("Posted");
      } else {
        toast.error(result?.error || "Failed to create post");
      }
    } catch (error) {
      console.error("Failed to create post:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to create post"
      );
    } finally {
      setIsPosting(false);
    }
  };

  const canSubmit = Boolean(content.trim() || selectedFile) && !isPosting;

  return (
    <div className="rounded-2xl bg-card/70 p-4">
      <div className="flex gap-3">
        <Avatar className="h-9 w-9 shrink-0 border mt-0.5">
          <AvatarImage
            src={user?.imageUrl || "/avatar.png"}
            alt={user?.fullName ?? user?.username ?? "Your avatar"}
          />
        </Avatar>

        <div className="flex-1 min-w-0 space-y-3">
          <Textarea
            ref={textareaRef}
            placeholder="What's happening?"
            className="min-h-[76px] resize-none border-none bg-transparent px-0 py-1 text-sm leading-relaxed placeholder:text-muted-foreground/70 focus-visible:ring-0"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && canSubmit) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            disabled={isPosting}
          />

          {previewUrl && (
            <div className="animate-enter-scale relative flex items-center justify-center w-full aspect-[4/3] rounded-xl overflow-hidden bg-muted/20">
              <img
                src={previewUrl}
                alt="Selected post preview"
                className="w-full h-full object-contain"
              />
              <Button
                type="button"
                variant="secondary"
                size="icon"
                className="absolute top-2 right-2 h-7 w-7 rounded-full bg-background/80 backdrop-blur-sm hover:bg-background"
                onClick={clearSelectedImage}
                disabled={isPosting}
                aria-label="Remove image"
              >
                <XIcon className="h-3.5 w-3.5" />
              </Button>
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-0.5">
              <input
                ref={fileInputRef}
                type="file"
                accept={ALLOWED_IMAGE_TYPES.join(",")}
                onChange={handleFileChange}
                className="hidden"
                disabled={isPosting}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-full text-muted-foreground hover:text-foreground"
                onClick={() => fileInputRef.current?.click()}
                disabled={isPosting}
                aria-label="Add image"
                title="Add image"
              >
                <ImageIcon className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-full text-muted-foreground hover:text-foreground"
                onClick={() => applyFormat("**", "**", "bold")}
                disabled={isPosting}
                aria-label="Bold"
                title="Bold"
              >
                <BoldIcon className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-full text-muted-foreground hover:text-foreground"
                onClick={() => applyFormat("*", "*", "italic")}
                disabled={isPosting}
                aria-label="Italic"
                title="Italic"
              >
                <ItalicIcon className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-full text-muted-foreground hover:text-foreground"
                onClick={() => applyFormat("`", "`", "code")}
                disabled={isPosting}
                aria-label="Inline code"
                title="Code"
              >
                <CodeIcon className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-full text-muted-foreground hover:text-foreground"
                onClick={() => applyFormat("[", "](https://)", "link")}
                disabled={isPosting}
                aria-label="Insert link"
                title="Link"
              >
                <LinkIcon className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 rounded-full text-muted-foreground hover:text-foreground"
                onClick={() => applyFormat("- ", "", "item")}
                disabled={isPosting}
                aria-label="Bullet list"
                title="List"
              >
                <ListIcon className="h-3.5 w-3.5" />
              </Button>
            </div>

            <div className="flex items-center gap-3">
              {content.length > 0 && (
                <span className="text-xs text-muted-foreground tabular-nums">
                  {content.length}
                </span>
              )}
              <Button
                size="sm"
                className="h-8 rounded-full px-4 font-medium"
                onClick={handleSubmit}
                disabled={!canSubmit}
              >
                {isPosting ? (
                  <>
                    <Loader2Icon className="h-3.5 w-3.5 animate-spin" />
                    Posting
                  </>
                ) : (
                  "Post"
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});
