"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MapPinIcon } from "lucide-react";
import { Avatar, AvatarImage } from "./ui/avatar";
import FollowButton from "./FollowButton";

export interface HoverAuthor {
  id?: string;
  name: string | null;
  username: string;
  image: string | null;
  bio?: string | null;
  location?: string | null;
  _count?: {
    followers: number;
    following: number;
  };
}

interface AuthorHoverCardProps {
  author: HoverAuthor;
  dbUserId: string | null;
  children: React.ReactNode;
}

export function AuthorHoverCard({
  author,
  dbUserId,
  children,
}: AuthorHoverCardProps) {
  const [open, setOpen] = useState(false);
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = () => {
    if (openTimerRef.current) clearTimeout(openTimerRef.current);
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const handleMouseEnter = () => {
    if (
      typeof window !== "undefined" &&
      !window.matchMedia("(hover: hover)").matches
    ) {
      return;
    }
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    openTimerRef.current = setTimeout(() => setOpen(true), 240);
  };

  const handleMouseLeave = () => {
    if (openTimerRef.current) clearTimeout(openTimerRef.current);
    closeTimerRef.current = setTimeout(() => setOpen(false), 120);
  };

  const canFollow = Boolean(dbUserId && author.id && dbUserId !== author.id);

  return (
    <div
      className="relative inline-flex"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {children}

      {open && (
        <div className="absolute left-0 top-full z-40 pt-2 w-72">
          <div className="animate-enter-scale origin-top-left rounded-2xl border border-border/60 bg-popover p-4 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <Link
                href={`/profile/${author.username}`}
                className="shrink-0"
              >
                <Avatar className="h-12 w-12 border">
                  <AvatarImage src={author.image ?? "/avatar.png"} />
                </Avatar>
              </Link>
              {canFollow && author.id && <FollowButton userId={author.id} />}
            </div>

            <div className="mt-2.5 space-y-1">
              <Link
                href={`/profile/${author.username}`}
                className="block font-semibold text-sm tracking-tight hover:underline truncate"
              >
                {author.name ?? author.username}
              </Link>
              <Link
                href={`/profile/${author.username}`}
                className="block text-xs text-muted-foreground truncate"
              >
                @{author.username}
              </Link>
            </div>

            {author.bio && (
              <p className="mt-2.5 text-xs text-muted-foreground leading-relaxed line-clamp-3">
                {author.bio}
              </p>
            )}

            {author.location && (
              <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                <MapPinIcon className="h-3 w-3 shrink-0" />
                <span className="truncate">{author.location}</span>
              </p>
            )}

            {author._count && (
              <div className="mt-3 flex items-center gap-4 text-xs">
                <span>
                  <span className="font-semibold text-foreground tabular-nums">
                    {author._count.following.toLocaleString()}
                  </span>{" "}
                  <span className="text-muted-foreground">Following</span>
                </span>
                <span>
                  <span className="font-semibold text-foreground tabular-nums">
                    {author._count.followers.toLocaleString()}
                  </span>{" "}
                  <span className="text-muted-foreground">Followers</span>
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
