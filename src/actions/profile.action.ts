"use server";

import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { getDbUserId } from "./user.action";
import { resolveImageReadUrl, resolvePostImageUrls } from "@/lib/s3";
import { POST_INCLUDE } from "@/lib/post-queries";
import { sanitizeExternalUrl } from "@/lib/utils";

export async function getProfileByUsername(username: string) {
  try {
    const user = await prisma.user.findUnique({
      where: { username: username },
      select: {
        id: true,
        name: true,
        username: true,
        bio: true,
        image: true,
        location: true,
        website: true,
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
    return {
      ...user,
      image: await resolveImageReadUrl(user.image),
    };
  } catch (error) {
    console.error("Error fetching profile:", error);
    throw new Error("Failed to fetch profile");
  }
}

export async function getUserPosts(userId: string) {
  try {
    const posts = await prisma.post.findMany({
      where: {
        authorId: userId,
      },
      include: POST_INCLUDE,
      orderBy: {
        createdAt: "desc",
      },
      take: 50,
    });

    return await resolvePostImageUrls(posts);
  } catch (error) {
    console.error("Error fetching user posts:", error);
    throw new Error("Failed to fetch user posts");
  }
}

export async function getUserLikedPosts(userId: string) {
  try {
    const likedPosts = await prisma.post.findMany({
      where: {
        likes: {
          some: {
            userId,
          },
        },
      },
      include: POST_INCLUDE,
      orderBy: {
        createdAt: "desc",
      },
      take: 50,
    });

    return await resolvePostImageUrls(likedPosts);
  } catch (error) {
    console.error("Error fetching liked posts:", error);
    throw new Error("Failed to fetch liked posts");
  }
}

export async function getUserBookmarkedPosts(userId: string) {
  try {
    const bookmarkedPosts = await prisma.post.findMany({
      where: {
        bookmarks: {
          some: {
            userId,
          },
        },
      },
      include: POST_INCLUDE,
      orderBy: {
        createdAt: "desc",
      },
      take: 50,
    });

    return await resolvePostImageUrls(bookmarkedPosts);
  } catch (error) {
    console.error("Error fetching bookmarked posts:", error);
    throw new Error("Failed to fetch bookmarked posts");
  }
}

export async function updateProfile(formData: FormData) {
  try {
    const { userId: clerkId } = await auth();
    if (!clerkId) throw new Error("Unauthorized");

    const rawName = formData.get("name");
    const rawBio = formData.get("bio");
    const rawLocation = formData.get("location");
    const rawWebsite = formData.get("website");
    const image = formData.get("image");

    const name = typeof rawName === "string" ? rawName.trim().slice(0, 100) : "";
    const bio = typeof rawBio === "string" ? rawBio.trim().slice(0, 500) : "";
    const location =
      typeof rawLocation === "string" ? rawLocation.trim().slice(0, 100) : "";
    const websiteTrimmed =
      typeof rawWebsite === "string" ? rawWebsite.trim().slice(0, 200) : "";
    const website = websiteTrimmed
      ? sanitizeExternalUrl(websiteTrimmed) ?? ""
      : "";

    const data: {
      name: string;
      bio: string;
      location: string;
      website: string;
      image?: string;
    } = {
      name,
      bio,
      location,
      website,
    };

    if (typeof image === "string" && image.trim()) {
      const trimmedImage = image.trim();
      const isSafeImage =
        trimmedImage.startsWith("/") || trimmedImage.startsWith("https://");
      if (isSafeImage) {
        data.image = trimmedImage;
      }
    }

    const user = await prisma.user.update({
      where: { clerkId },
      data,
    });

    revalidatePath("/profile");
    return {
      success: true,
      user: {
        ...user,
        image: await resolveImageReadUrl(user.image),
      },
    };
  } catch (error) {
    console.error("Error updating profile:", error);
    return { success: false, error: "Failed to update profile" };
  }
}

export async function isFollowing(userId: string) {
  try {
    const currentUserId = await getDbUserId();
    if (!currentUserId) return false;

    const follow = await prisma.follows.findUnique({
      where: {
        followerId_followingId: {
          followerId: currentUserId,
          followingId: userId,
        },
      },
      select: { followerId: true },
    });

    //  !!{} => true, !!null => false
    return !!follow;  
  } catch (error) {
    console.error("Error checking follow status:", error);
    return false;
  }
}