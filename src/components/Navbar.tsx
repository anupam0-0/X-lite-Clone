import Link from "next/link";
import DesktopNavbar from "./DesktopNavbar";
import MobileNavbar from "./MobileNavbar";
import { currentUser } from "@clerk/nextjs/server";
import { syncUser } from "@/actions/user.action";
import prisma from "@/lib/prisma";

const Navbar = async () => {
  const user = await currentUser();
  const dbUser = user ? await syncUser() : null;

  const username =
    dbUser?.username ??
    user?.username ??
    user?.emailAddresses?.[0]?.emailAddress?.split("@")[0] ??
    "";

  let unreadCount = 0;
  if (dbUser?.id) {
    try {
      unreadCount = await prisma.notification.count({
        where: { userId: dbUser.id, read: false },
      });
    } catch {
      unreadCount = 0;
    }
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/60 bg-background/80 backdrop-blur-md supports-[backdrop-filter]:bg-background/65">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6">
        <div className="flex h-16 items-center justify-between gap-4">
          <Link
            href="/"
            className="group flex items-center gap-2.5 rounded-full py-1 pr-2 transition-opacity hover:opacity-90"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-foreground text-background shadow-sm transition-transform group-hover:scale-105">
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="h-4 w-4 fill-current"
              >
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
            </span>
            <span className="text-lg font-bold tracking-tight font-mono">
              X-lite
            </span>
          </Link>

          <DesktopNavbar
            isSignedIn={Boolean(user)}
            username={username}
            unreadCount={unreadCount}
          />
          <MobileNavbar
            isSignedIn={Boolean(user)}
            username={username}
            unreadCount={unreadCount}
          />
        </div>
      </div>
    </header>
  );
};

export default Navbar;
