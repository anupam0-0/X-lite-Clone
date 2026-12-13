"use client";

import {
  BellIcon,
  LogOutIcon,
  MenuIcon,
  SearchIcon,
  UserIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import { useState } from "react";
import { useUser, SignInButton, SignOutButton } from "@clerk/nextjs";
import Link from "next/link";
import { usePathname } from "next/navigation";
import ModeToggle from "./ModeToggle";
import { UserMenu } from "./UserMenu";
import { cn } from "@/lib/utils";

interface MobileNavbarProps {
  isSignedIn: boolean;
  username: string;
  unreadCount: number;
}

function MobileNavbar({
  isSignedIn,
  username,
  unreadCount,
}: MobileNavbarProps) {
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const { user } = useUser();
  const pathname = usePathname();
  const profileHref = username ? `/profile/${username}` : "/";

  const closeMenu = () => setShowMobileMenu(false);

  const navItems = [
    {
      href: "/explore",
      label: "Explore",
      icon: SearchIcon,
      active: pathname.startsWith("/explore"),
      badge: 0,
      show: true,
    },
    {
      href: "/notifications",
      label: "Notifications",
      icon: BellIcon,
      active: pathname.startsWith("/notifications"),
      badge: unreadCount,
      show: isSignedIn,
    },
    {
      href: profileHref,
      label: "Profile",
      icon: UserIcon,
      active: Boolean(username) && pathname.startsWith(`/profile/${username}`),
      badge: 0,
      show: isSignedIn && Boolean(username),
    },
  ];

  return (
    <div className="flex md:hidden items-center gap-2">
      <ModeToggle />
      {isSignedIn && <UserMenu username={username} />}

      <Sheet open={showMobileMenu} onOpenChange={setShowMobileMenu}>
        <SheetTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full"
            aria-label="Open navigation menu"
          >
            <MenuIcon className="h-5 w-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side="right" className="w-72 sm:w-80 flex flex-col">
          <SheetHeader className="text-left border-b pb-4">
            <SheetTitle className="tracking-tight">X-lite</SheetTitle>
          </SheetHeader>

          {isSignedIn && user && (
            <div className="flex items-center gap-3 rounded-xl border bg-muted/30 p-3 mt-4">
              <Avatar className="h-10 w-10">
                <AvatarImage
                  src={user.imageUrl || "/avatar.png"}
                  alt={user.fullName || username || "Your avatar"}
                />
              </Avatar>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">
                  {user.fullName || username}
                </p>
                {username && (
                  <p className="truncate text-xs text-muted-foreground">
                    @{username}
                  </p>
                )}
              </div>
            </div>
          )}

          <nav aria-label="Mobile" className="flex flex-col gap-1.5 mt-4 flex-1">
            {navItems
              .filter((item) => item.show)
              .map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={closeMenu}
                    className={cn(
                      "flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm transition-colors",
                      item.active
                        ? "bg-secondary text-foreground font-semibold"
                        : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground font-medium"
                    )}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </span>
                    {item.badge > 0 && (
                      <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-bold text-primary-foreground">
                        {item.badge > 99 ? "99+" : item.badge}
                      </span>
                    )}
                  </Link>
                );
              })}
          </nav>

          <div className="border-t pt-4 mt-auto">
            {isSignedIn ? (
              <SignOutButton>
                <Button
                  variant="ghost"
                  onClick={closeMenu}
                  className="w-full justify-start gap-3 rounded-xl text-muted-foreground hover:text-destructive"
                >
                  <LogOutIcon className="h-4 w-4" />
                  Logout
                </Button>
              </SignOutButton>
            ) : (
              <SignInButton mode="modal">
                <Button
                  className="w-full rounded-full font-medium"
                  onClick={closeMenu}
                >
                  Sign In
                </Button>
              </SignInButton>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

export default MobileNavbar;
