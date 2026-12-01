import {
  getProfileByUsername,
  getUserLikedPosts,
  getUserPosts,
  isFollowing,
} from "@/actions/profile.action";
import { getDbUserId } from "@/actions/user.action";
import { notFound } from "next/navigation";
import ProfilePageClient from "./ProfilePageClient";

export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const user = await getProfileByUsername(resolvedParams.username);
  if (!user) return;

  return {
    title: `${user.name ?? user.username} (@${user.username})`,
    description: user.bio || `Check out ${user.username}'s profile.`,
  };
}

async function getPageData(username) {
  const user = await getProfileByUsername(username);
  if (!user) return null;

  const [posts, likedPosts, isCurrentUserFollowing, currentDbUserId] =
    await Promise.all([
      getUserPosts(user.id),
      getUserLikedPosts(user.id),
      isFollowing(user.id),
      getDbUserId(),
    ]);

  return {
    user,
    posts,
    likedPosts,
    isCurrentUserFollowing,
    currentDbUserId,
  };
}

// @ts-ignore: bypass Next.js type constraint error
export default async function Page({ params }) {
  const resolvedParams = await params;
  const data = await getPageData(resolvedParams.username);
  if (!data) notFound();

  const {
    user,
    posts,
    likedPosts,
    isCurrentUserFollowing,
    currentDbUserId,
  } = data;

  return (
    <ProfilePageClient
      user={user}
      posts={posts}
      likedPosts={likedPosts}
      isFollowing={isCurrentUserFollowing}
      currentDbUserId={currentDbUserId}
    />
  );
}
