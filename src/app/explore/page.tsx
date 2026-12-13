import Link from "next/link";
import { SearchIcon } from "lucide-react";
import { getPostsPage, searchPostsAndUsers } from "@/actions/post.action";
import { getDbUserId } from "@/actions/user.action";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import FollowButton from "@/components/FollowButton";
import PostCard from "@/components/PostCard";

export const metadata = {
  title: "Explore · X-lite",
  description: "Search people and posts on X-lite",
};

export default async function ExplorePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const query = q.trim();

  const [dbUserId, searchResults, recentPage] = await Promise.all([
    getDbUserId(),
    query ? searchPostsAndUsers(query) : Promise.resolve(null),
    !query ? getPostsPage({ limit: 15 }) : Promise.resolve(null),
  ]);

  const users = searchResults?.users ?? [];
  const posts = searchResults ? searchResults.posts : (recentPage?.posts ?? []);

  return (
    <div className="space-y-6">
      <div className="max-w-2xl mx-auto">
        <form action="/explore" method="GET" className="relative flex gap-2">
          <div className="relative flex-1">
            <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              name="q"
              defaultValue={query}
              placeholder="Search posts and people"
              className="h-10 rounded-full bg-card/70 pl-10 pr-4 border-border/60"
            />
          </div>
          <Button type="submit" className="h-10 rounded-full px-5">
            Search
          </Button>
        </form>
      </div>

      {query && (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold tracking-tight text-muted-foreground">
            People ({users.length})
          </h2>
          {users.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {users.map((u) => (
                <div
                  key={u.id}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-card/60 p-3.5 transition-colors hover:bg-card"
                >
                  <Link
                    href={`/profile/${u.username}`}
                    prefetch={false}
                    className="flex items-center gap-3 min-w-0 group"
                  >
                    <Avatar className="h-10 w-10 shrink-0">
                      <AvatarImage
                        src={u.image ?? "/avatar.png"}
                        alt={u.name ?? u.username}
                      />
                    </Avatar>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate group-hover:underline">
                        {u.name ?? u.username}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        @{u.username}
                        <span className="mx-1">·</span>
                        <span className="tabular-nums">
                          {u._count.followers.toLocaleString()}
                        </span>
                      </p>
                    </div>
                  </Link>
                  {dbUserId && dbUserId !== u.id && (
                    <FollowButton userId={u.id} />
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No people matching &ldquo;{query}&rdquo;.
            </p>
          )}
        </section>
      )}

      <section className="space-y-3">
        <h2 className="text-sm font-semibold tracking-tight text-muted-foreground">
          {query ? `Posts (${posts.length})` : "Discover"}
        </h2>

        {posts.length > 0 ? (
          <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 min-[1800px]:columns-5 gap-4">
            {posts.map((post, index) => (
              <div key={post.id} className="break-inside-avoid mb-4">
                <PostCard post={post} dbUserId={dbUserId} priority={index < 4} />
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-2xl bg-card/60 p-10 text-center text-sm text-muted-foreground">
            {query
              ? `No posts matching "${query}".`
              : "No posts to discover yet."}
          </div>
        )}
      </section>
    </div>
  );
}
