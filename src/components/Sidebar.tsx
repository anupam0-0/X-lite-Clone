import Link from "next/link";
import { currentUser } from "@clerk/nextjs/server";
import { Button } from "./ui/button";
import { SignInButton, SignUpButton } from "@clerk/nextjs";
import { getUserById } from "@/actions/user.action";
import { Avatar, AvatarImage } from "./ui/avatar";
import { LinkIcon, MapPinIcon } from "lucide-react";

async function Sidebar() {
  const authUser = await currentUser();
  if (!authUser) return <UnAuthenticatedSidebar />;

  const user = await getUserById(authUser.id);
  if (!user) return null;

  const websiteHref = user.website
    ? user.website.startsWith("http")
      ? user.website
      : `https://${user.website}`
    : null;

  return (
    <div className="rounded-2xl bg-card/70 p-4">
      <div className="flex flex-col items-center text-center">
        <Link
          href={`/profile/${user.username}`}
          className="group flex flex-col items-center"
        >
          <Avatar className="h-14 w-14 border transition-transform duration-150 ease-[var(--ease-out)] group-hover:scale-[1.03]">
            <AvatarImage
              src={user.image || "/avatar.png"}
              alt={user.name ?? user.username}
            />
          </Avatar>

          <div className="mt-2.5 space-y-0.5">
            <h3 className="font-semibold tracking-tight leading-snug">
              {user.name ?? user.username}
            </h3>
            <p className="text-xs text-muted-foreground">@{user.username}</p>
          </div>
        </Link>

        {user.bio && (
          <p className="mt-2.5 text-sm text-muted-foreground leading-relaxed line-clamp-3">
            {user.bio}
          </p>
        )}

        <div className="mt-3.5 w-full grid grid-cols-3 gap-2 text-center">
          <div>
            <p className="text-sm font-semibold tabular-nums">
              {user._count.following.toLocaleString()}
            </p>
            <p className="text-[11px] text-muted-foreground">Following</p>
          </div>
          <div>
            <p className="text-sm font-semibold tabular-nums">
              {user._count.followers.toLocaleString()}
            </p>
            <p className="text-[11px] text-muted-foreground">Followers</p>
          </div>
          <div>
            <p className="text-sm font-semibold tabular-nums">
              {user._count.posts.toLocaleString()}
            </p>
            <p className="text-[11px] text-muted-foreground">Posts</p>
          </div>
        </div>

        {(user.location || websiteHref) && (
          <div className="mt-3 w-full space-y-1.5 text-xs text-muted-foreground">
            {user.location && (
              <div className="flex items-center gap-2">
                <MapPinIcon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{user.location}</span>
              </div>
            )}
            {websiteHref && (
              <div className="flex items-center gap-2">
                <LinkIcon className="h-3.5 w-3.5 shrink-0" />
                <a
                  href={websiteHref}
                  className="hover:text-foreground hover:underline truncate transition-colors"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {user.website}
                </a>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default Sidebar;

const UnAuthenticatedSidebar = () => (
  <div className="rounded-2xl bg-card/70 p-5 space-y-4">
    <div className="space-y-1">
      <h2 className="text-base font-semibold tracking-tight">Join X-lite</h2>
      <p className="text-xs text-muted-foreground leading-relaxed">
        Sign in to publish posts, follow people, and join the conversation.
      </p>
    </div>
    <div className="flex flex-col gap-2">
      <SignInButton mode="modal">
        <Button className="w-full rounded-full" size="sm">
          Sign in
        </Button>
      </SignInButton>
      <SignUpButton mode="modal">
        <Button className="w-full rounded-full" size="sm" variant="outline">
          Create account
        </Button>
      </SignUpButton>
    </div>
  </div>
);
