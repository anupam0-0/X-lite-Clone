import { currentUser } from "@clerk/nextjs/server";
import WhoToFollow from "@/components/WhoToFollow";
import { getPostsPage } from "@/actions/post.action";
import { getDbUserId } from "@/actions/user.action";
import { MasonryFeed } from "@/components/MasonryFeed";

const HomePage = async () => {
  const [user, page, dbUserId] = await Promise.all([
    currentUser(),
    getPostsPage({ limit: 15 }),
    getDbUserId(),
  ]);

  const feedKey = `${page.posts[0]?.id ?? "empty"}-${page.posts.length}`;

  return (
    <MasonryFeed
      key={feedKey}
      initialPosts={page.posts}
      initialNextCursor={page.nextCursor}
      dbUserId={dbUserId}
      isSignedIn={Boolean(user)}
      whoToFollowSlot={<WhoToFollow />}
    />
  );
};

export default HomePage;
