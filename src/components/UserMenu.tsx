"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useClerk, useUser } from "@clerk/nextjs";
import { LogOutIcon, SettingsIcon, SparklesIcon, UserIcon } from "lucide-react";
import { Avatar, AvatarImage } from "./ui/avatar";

interface UserMenuProps {
  username: string;
}

export function UserMenu({ username }: UserMenuProps) {
  const { user } = useUser();
  const { signOut } = useClerk();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const displayName = user?.fullName || user?.username || username || "Account";
  const subtitle = username
    ? `@${username}`
    : user?.primaryEmailAddress?.emailAddress ?? "";

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Open account menu"
        aria-expanded={open}
        className="flex rounded-full cursor-pointer transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Avatar className="h-8 w-8">
          <AvatarImage
            src={user?.imageUrl ?? "/avatar.png"}
            alt={displayName}
          />
        </Avatar>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-2 z-50 w-56 rounded-2xl border border-border/60 bg-card p-1.5 shadow-xl"
        >
          <div className="px-2.5 py-2 border-b border-border/50 mb-1">
            <p className="text-xs font-semibold truncate">{displayName}</p>
            {subtitle && (
              <p className="text-[11px] text-muted-foreground truncate">
                {subtitle}
              </p>
            )}
          </div>

          {username && (
            <Link
              href={`/profile/${username}`}
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-secondary/70"
            >
              <UserIcon className="h-3.5 w-3.5 text-muted-foreground" />
              <span>View Profile</span>
            </Link>
          )}

          <Link
            href="/settings?tab=studio"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-secondary/70"
          >
            <SparklesIcon className="h-3.5 w-3.5 text-muted-foreground" />
            <span>Creator Studio</span>
          </Link>

          <Link
            href="/settings"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-secondary/70"
          >
            <SettingsIcon className="h-3.5 w-3.5 text-muted-foreground" />
            <span>Settings</span>
          </Link>

          <div className="my-1 h-px bg-border/50" />

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              signOut({ redirectUrl: "/" });
            }}
            className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium text-destructive transition-colors hover:bg-destructive/10 cursor-pointer text-left"
          >
            <LogOutIcon className="h-3.5 w-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      )}
    </div>
  );
}
