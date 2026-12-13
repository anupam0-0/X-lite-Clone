"use client";

import { memo, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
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

const CARD_WIDTH = 288; // w-72
const VIEWPORT_MARGIN = 12;

export const AuthorHoverCard = memo(function AuthorHoverCard({
  author,
  dbUserId,
  children,
}: AuthorHoverCardProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{
    top: number;
    left: number;
    placement: "bottom" | "top";
  }>({ top: 0, left: 0, placement: "bottom" });

  const triggerRef = useRef<HTMLDivElement>(null);
  const openTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = () => {
    if (openTimerRef.current) clearTimeout(openTimerRef.current);
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const updatePosition = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const placement = spaceBelow < 220 && rect.top > 220 ? "top" : "bottom";
    const maxLeft = window.innerWidth - CARD_WIDTH - VIEWPORT_MARGIN;
    const left = Math.max(VIEWPORT_MARGIN, Math.min(rect.left, maxLeft));
    const top = placement === "bottom" ? rect.bottom : rect.top;

    setCoords({ top, left, placement });
  };

  const handleMouseEnter = () => {
    if (
      typeof window !== "undefined" &&
      !window.matchMedia("(hover: hover)").matches
    ) {
      return;
    }
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    openTimerRef.current = setTimeout(() => {
      updatePosition();
      setOpen(true);
    }, 240);
  };

  const handleMouseLeave = () => {
    if (openTimerRef.current) clearTimeout(openTimerRef.current);
    closeTimerRef.current = setTimeout(() => setOpen(false), 120);
  };

  const canFollow = Boolean(dbUserId && author.id && dbUserId !== author.id);

  return (
    <div
      ref={triggerRef}
      className="inline-flex self-start items-center min-w-0"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {children}

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            style={{
              position: "fixed",
              left: coords.left,
              top: coords.top,
              transform:
                coords.placement === "top" ? "translateY(-100%)" : undefined,
              width: CARD_WIDTH,
            }}
            className={
              coords.placement === "top" ? "z-50 pb-2" : "z-50 pt-2"
            }
          >
            <div
              className={`animate-enter-scale rounded-2xl border border-border/60 bg-popover p-4 shadow-xl ${
                coords.placement === "top"
                  ? "origin-bottom-left"
                  : "origin-top-left"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <Link
                  href={`/profile/${author.username}`}
                  className="shrink-0"
                >
                  <Avatar className="h-12 w-12 border">
                    <AvatarImage
                      src={author.image ?? "/avatar.png"}
                      alt={author.name ?? author.username}
                    />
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
          </div>,
          document.body
        )}
    </div>
  );
});
