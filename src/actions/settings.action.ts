"use server";

import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
import { resolveImageReadUrl } from "@/lib/s3";

export async function getSettingsPageData() {
  const { userId: clerkId } = await auth();
  if (!clerkId) return null;

  const user = await prisma.user.findUnique({
    where: { clerkId },
    select: {
      id: true,
      name: true,
      username: true,
      email: true,
      bio: true,
      location: true,
      website: true,
      image: true,
      createdAt: true,
      _count: {
        select: {
          followers: true,
          following: true,
          posts: true,
        },
      },
    },
  });

  if (!user) return null;

  const [rawUserPosts, rawInspirationPosts] = await Promise.all([
    prisma.post.findMany({
      where: { authorId: user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        content: true,
        image: true,
        views: true,
        createdAt: true,
        _count: {
          select: {
            likes: true,
            comments: true,
            reposts: true,
            bookmarks: true,
          },
        },
      },
    }),
    prisma.post.findMany({
      orderBy: { views: "desc" },
      take: 5,
      select: {
        id: true,
        content: true,
        image: true,
        views: true,
        createdAt: true,
        author: {
          select: {
            name: true,
            username: true,
            image: true,
          },
        },
        _count: {
          select: {
            likes: true,
            comments: true,
            reposts: true,
            bookmarks: true,
          },
        },
      },
    }),
  ]);

  const userImage = await resolveImageReadUrl(user.image);

  const userPosts = await Promise.all(
    rawUserPosts.map(async (p) => ({
      ...p,
      image: await resolveImageReadUrl(p.image),
    }))
  );

  const inspirationPosts = await Promise.all(
    rawInspirationPosts.map(async (p) => ({
      ...p,
      image: await resolveImageReadUrl(p.image),
      author: {
        ...p.author,
        image: await resolveImageReadUrl(p.author.image),
      },
    }))
  );

  let totalViews = 0;
  let totalLikes = 0;
  let totalComments = 0;
  let totalReposts = 0;
  let totalBookmarks = 0;

  for (const post of userPosts) {
    totalViews += post.views;
    totalLikes += post._count.likes;
    totalComments += post._count.comments;
    totalReposts += post._count.reposts;
    totalBookmarks += post._count.bookmarks;
  }

  const totalEngagements =
    totalLikes + totalComments + totalReposts + totalBookmarks;
  const engagementRate =
    totalViews > 0 ? Number(((totalEngagements / totalViews) * 100).toFixed(1)) : 0;

  const topPosts = [...userPosts]
    .sort((a, b) => {
      const scoreA =
        a.views +
        a._count.likes * 3 +
        a._count.comments * 4 +
        a._count.reposts * 5 +
        a._count.bookmarks * 3;
      const scoreB =
        b.views +
        b._count.likes * 3 +
        b._count.comments * 4 +
        b._count.reposts * 5 +
        b._count.bookmarks * 3;
      return scoreB - scoreA;
    })
    .slice(0, 5);

  return {
    user: {
      ...user,
      image: userImage ?? null,
    },
    analytics: {
      totalViews,
      totalLikes,
      totalComments,
      totalReposts,
      totalBookmarks,
      totalEngagements,
      engagementRate,
      topPosts,
    },
    inspirationPosts,
  };
}
