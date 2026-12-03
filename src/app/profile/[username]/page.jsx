import {
  getProfileByUsername,
  getUserBookmarkedPosts,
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

  const currentDbUserId = await getDbUserId();
  const isOwn = currentDbUserId === user.id;

  const [posts, likedPosts, bookmarkedPosts, isCurrentUserFollowing] =
    await Promise.all([
      getUserPosts(user.id),
      getUserLikedPosts(user.id),
      isOwn ? getUserBookmarkedPosts(user.id) : Promise.resolve([]),
      isFollowing(user.id),
    ]);

  return {
    user,
    posts,
    likedPosts,
    bookmarkedPosts,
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
    bookmarkedPosts,
    isCurrentUserFollowing,
    currentDbUserId,
  } = data;

  return (
    <ProfilePageClient
      user={user}
      posts={posts}
      likedPosts={likedPosts}
      bookmarkedPosts={bookmarkedPosts}
      isFollowing={isCurrentUserFollowing}
      currentDbUserId={currentDbUserId}
    />
  );
}
