import { getRandomUsers } from "@/actions/user.action";
import { Avatar, AvatarImage } from "./ui/avatar";
import Link from "next/link";
import FollowButton from "./FollowButton";

const WhoToFollow = async () => {
  const users = await getRandomUsers();
  if (users.length === 0) return null;

  return (
    <section className="rounded-2xl bg-card/70 p-5">
      <h2 className="text-sm font-semibold tracking-tight mb-4">
        Who to follow
      </h2>

      <div className="space-y-3.5">
        {users.map((user) => (
          <div
            key={user.id}
            className="flex items-center justify-between gap-3"
          >
            <Link
              href={`/profile/${user.username}`}
              className="flex items-center gap-3 min-w-0 group"
            >
              <Avatar className="h-9 w-9 shrink-0 border">
                <AvatarImage
                  src={user.image ?? "/avatar.png"}
                  alt={user.name ?? user.username}
                />
              </Avatar>
              <div className="min-w-0">
                <p className="text-sm font-medium leading-tight truncate group-hover:underline">
                  {user.name ?? user.username}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  @{user.username}
                  <span className="mx-1">·</span>
                  <span className="tabular-nums">
                    {user._count.followers.toLocaleString()}
                  </span>
                </p>
              </div>
            </Link>
            <FollowButton userId={user.id} />
          </div>
        ))}
      </div>
    </section>
  );
};

export default WhoToFollow;
