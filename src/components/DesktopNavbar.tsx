"use client";

import { BellIcon, SearchIcon, UserIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignInButton, UserButton } from "@clerk/nextjs";
import ModeToggle from "./ModeToggle";
import { cn } from "@/lib/utils";

interface DesktopNavbarProps {
  isSignedIn: boolean;
  username: string;
  unreadCount: number;
}

function DesktopNavbar({
  isSignedIn,
  username,
  unreadCount,
}: DesktopNavbarProps) {
  const pathname = usePathname();
  const profileHref = username ? `/profile/${username}` : "/";

  const navItems = [
    {
      href: "/explore",
      label: "Explore",
      icon: SearchIcon,
      iconOnly: true,
      active: pathname.startsWith("/explore"),
      badge: 0,
      show: true,
    },
    {
      href: "/notifications",
      label: "Notifications",
      icon: BellIcon,
      iconOnly: true,
      active: pathname.startsWith("/notifications"),
      badge: unreadCount,
      show: isSignedIn,
    },
    {
      href: profileHref,
      label: "Profile",
      icon: UserIcon,
      iconOnly: false,
      active: Boolean(username) && pathname.startsWith(`/profile/${username}`),
      badge: 0,
      show: isSignedIn && Boolean(username),
    },
  ];

  const visibleItems = navItems.filter((item) => item.show);

  return (
    <div
      className="hidden md:flex items-center gap-2"
      suppressHydrationWarning
    >
      {visibleItems.length > 0 && (
        <>
          <nav aria-label="Primary" className="flex items-center gap-1">
            {visibleItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-label={item.label}
                title={item.label}
                className={cn(
                  "relative flex items-center justify-center rounded-full text-sm transition-colors",
                  item.iconOnly ? "h-9 w-9" : "gap-2 px-3.5 py-2",
                  item.active
                    ? "bg-secondary text-foreground font-semibold"
                    : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground font-medium"
                )}
              >
                <span className="relative">
                  <Icon className="h-4 w-4" />
                  {item.badge > 0 && (
                    <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-none text-primary-foreground tabular-nums">
                      {item.badge > 9 ? "9+" : item.badge}
                    </span>
                  )}
                </span>
                {!item.iconOnly && (
                  <span className="hidden lg:inline">{item.label}</span>
                )}
              </Link>
            );
          })}
          </nav>

          <div className="mx-1 h-5 w-px bg-border" aria-hidden="true" />
        </>
      )}

      <div className="flex items-center gap-2.5">
        <ModeToggle />

        {isSignedIn ? (
          <UserButton />
        ) : (
          <SignInButton mode="modal">
            <Button size="sm" className="rounded-full px-4 font-medium">
              Sign In
            </Button>
          </SignInButton>
        )}
      </div>
    </div>
  );
}

export default DesktopNavbar;
