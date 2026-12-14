"use server";

import { revalidatePath } from "next/cache";
import { getDbUserId } from "./user.action";
import prisma from "@/lib/prisma";
import { deleteImageByUrl, resolvePostImageUrls } from "@/lib/s3";
import { POST_INCLUDE } from "@/lib/post-queries";

const MAX_POST_LENGTH = 2000;
const MAX_COMMENT_LENGTH = 1000;

export async function createPost(content: string, image: string) {
  try {
    const userId = await getDbUserId();
    if (!userId) return { success: false, error: "User not found" };

    const trimmedContent = typeof content === "string" ? content.trim() : "";
    const trimmedImage = typeof image === "string" ? image.trim() : "";

    if (!trimmedContent && !trimmedImage) {
      return { success: false, error: "Post content or image is required" };
    }

    if (trimmedContent.length > MAX_POST_LENGTH) {
      return {
        success: false,
        error: `Post content exceeds ${MAX_POST_LENGTH} characters`,
      };
    }

    if (
      trimmedImage &&
      !trimmedImage.startsWith("/") &&
      !trimmedImage.startsWith("https://")
    ) {
      return { success: false, error: "Invalid image URL" };
    }

    const post = await prisma.post.create({
      data: {
        content: trimmedContent,
        image: trimmedImage,
        authorId: userId,
      },
    });

    revalidatePath("/");
    return { success: true, post };
  } catch (error) {
    console.error("Failed to creaet post: ", error);
    return { success: false, error: "Failed to create post" };
  }
}

export async function getPosts() {
  try {
    const posts = await prisma.post.findMany({
      orderBy: {
        createdAt: "desc",
      },
      include: POST_INCLUDE,
      take: 30,
    });
    return await resolvePostImageUrls(posts);
  } catch (error) {
    console.error("Error in getPosts: ", error);
    throw new Error("Failed to get posts");
  }
}

export async function getPostsPage(params?: {
  cursor?: string | null;
  limit?: number;
}) {
  try {
    const limit = Math.min(Math.max(params?.limit ?? 15, 1), 50);
    const cursor = params?.cursor ?? undefined;

    const rows = await prisma.post.findMany({
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      include: POST_INCLUDE,
    });

    const hasMore = rows.length > limit;
    const pageRows = hasMore ? rows.slice(0, limit) : rows;
    const posts = await resolvePostImageUrls(pageRows);
    const nextCursor = hasMore ? pageRows[pageRows.length - 1]?.id ?? null : null;

    return { posts, nextCursor };
  } catch (error) {
    console.error("Error in getPostsPage: ", error);
    throw new Error("Failed to get posts");
  }
}

export async function toggleLike(postId: string) {
  try {
    const userId = await getDbUserId();
    if (!userId) return;

    // check if like exists and verify post exists in parallel
    const [existingLike, post] = await Promise.all([
      prisma.like.findUnique({
        where: {
          userId_postId: {
            userId,
            postId,
          },
        },
      }),
      prisma.post.findUnique({
        where: { id: postId },
        select: { authorId: true },
      }),
    ]);

    if (!post) throw new Error("Post not found");

    if (existingLike) {
      // unlike
      await prisma.like.delete({
        where: {
          userId_postId: {
            userId,
            postId,
          },
        },
      });
    } else {
      // like and create notification (only if liking someone else's post)
      await prisma.$transaction([
        prisma.like.create({
          data: {
            userId,
            postId,
          },
        }),
        ...(post.authorId !== userId
          ? [
              prisma.notification.create({
                data: {
                  type: "LIKE",
                  userId: post.authorId, // recipient (post author)
                  creatorId: userId, // person who liked
                  postId,
                },
              }),
            ]
          : []),
      ]);
    }

    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Failed to toggle like:", error);
    return { success: false, error: "Failed to toggle like" };
  }
}

export async function createComment(postId: string, content: string) {
  try {
    const userId = await getDbUserId();

    if (!userId) return;
    const trimmedContent = content?.trim();
    if (!trimmedContent) throw new Error("Content is required");
    if (trimmedContent.length > MAX_COMMENT_LENGTH) {
      return {
        success: false,
        error: `Comment exceeds ${MAX_COMMENT_LENGTH} characters`,
      };
    }

    const post = await prisma.post.findUnique({
      where: { id: postId },
      select: { authorId: true },
    });

    if (!post) throw new Error("Post not found");

    // Create comment and notification in a transaction
    const [comment] = await prisma.$transaction(async (tx) => {
      // Create comment first
      const newComment = await tx.comment.create({
        data: {
          content: trimmedContent,
          authorId: userId,
          postId,
        },
        include: {
          author: {
            select: {
              id: true,
              name: true,
              username: true,
              image: true,
            },
          },
        },
      });

      // Create notification if commenting on someone else's post
      if (post.authorId !== userId) {
        await tx.notification.create({
          data: {
            type: "COMMENT",
            userId: post.authorId,
            creatorId: userId,
            postId,
            commentId: newComment.id,
          },
        });
      }

      return [newComment];
    });

    revalidatePath("/");
    revalidatePath(`/post/${postId}`);
    return { success: true, comment };
  } catch (error) {
    console.error("Failed to create comment:", error);
    return { success: false, error: "Failed to create comment" };
  }
}

export async function deleteComment(commentId: string) {
  try {
    const userId = await getDbUserId();
    if (!userId) throw new Error("Unauthorized");

    const comment = await prisma.comment.findUnique({
      where: { id: commentId },
      select: { authorId: true, postId: true },
    });

    if (!comment) throw new Error("Comment not found");
    if (comment.authorId !== userId) {
      throw new Error("Unauthorized - no delete permission");
    }

    await prisma.comment.delete({
      where: { id: commentId },
    });

    revalidatePath("/");
    revalidatePath(`/post/${comment.postId}`);
    return { success: true };
  } catch (error) {
    console.error("Failed to delete comment:", error);
    return { success: false, error: "Failed to delete comment" };
  }
}

export async function deletePost(postId: string) {
  try {
    const userId = await getDbUserId();
    if (!userId) throw new Error("Unauthorized");

    const post = await prisma.post.findUnique({
      where: { id: postId },
      select: { authorId: true, image: true },
    });

    if (!post) throw new Error("Post not found");
    if (post.authorId !== userId)
      throw new Error("Unauthorized - no delete permission");

    await prisma.post.delete({
      where: { id: postId },
    });

    if (post.image) {
      try {
        await deleteImageByUrl(post.image);
      } catch (cleanupError) {
        console.error("Failed to delete post image from S3:", cleanupError);
      }
    }

    revalidatePath("/"); // purge the cache
    return { success: true };
  } catch (error) {
    console.error("Failed to delete post:", error);
    return { success: false, error: "Failed to delete post" };
  }
}

export async function toggleRepost(postId: string) {
  try {
    const userId = await getDbUserId();
    if (!userId) return;

    const [existingRepost, post] = await Promise.all([
      prisma.repost.findUnique({
        where: {
          userId_postId: {
            userId,
            postId,
          },
        },
      }),
      prisma.post.findUnique({
        where: { id: postId },
        select: { authorId: true },
      }),
    ]);

    if (!post) throw new Error("Post not found");

    if (existingRepost) {
      await prisma.repost.delete({
        where: {
          userId_postId: {
            userId,
            postId,
          },
        },
      });
    } else {
      await prisma.$transaction([
        prisma.repost.create({
          data: {
            userId,
            postId,
          },
        }),
        ...(post.authorId !== userId
          ? [
              prisma.notification.create({
                data: {
                  type: "REPOST",
                  userId: post.authorId,
                  creatorId: userId,
                  postId,
                },
              }),
            ]
          : []),
      ]);
    }

    revalidatePath("/");
    return { success: true };
  } catch (error) {
    console.error("Failed to toggle repost:", error);
    return { success: false, error: "Failed to toggle repost" };
  }
}

export async function toggleBookmark(postId: string) {
  try {
    const userId = await getDbUserId();
    if (!userId) return { success: false, error: "Unauthorized" };

    const deleted = await prisma.bookmark.deleteMany({
      where: {
        userId,
        postId,
      },
    });

    if (deleted.count > 0) {
      revalidatePath("/");
      return { success: true, bookmarked: false };
    }

    await prisma.bookmark.create({
      data: {
        userId,
        postId,
      },
    });

    revalidatePath("/");
    return { success: true, bookmarked: true };
  } catch (error) {
    console.error("Failed to toggle bookmark:", error);
    return { success: false, error: "Failed to toggle bookmark" };
  }
}

export async function incrementPostView(postId: string) {
  try {
    if (!postId) return;
    await prisma.post.update({
      where: { id: postId },
      data: {
        views: { increment: 1 },
      },
    });
  } catch {
    // Non-critical telemetry; ignore transient errors
  }
}

export async function getPostById(postId: string) {
  try {
    if (!postId) return null;
    const post = await prisma.post.findUnique({
      where: { id: postId },
      include: POST_INCLUDE,
    });
    if (!post) return null;
    const [resolved] = await resolvePostImageUrls([post]);
    return resolved ?? null;
  } catch (error) {
    console.error("Error in getPostById:", error);
    return null;
  }
}

export async function searchPostsAndUsers(rawQuery: string) {
  const query = rawQuery.trim();
  if (!query) {
    return { users: [], posts: [] };
  }

  try {
    const [users, posts] = await Promise.all([
      prisma.user.findMany({
        where: {
          OR: [
            { name: { contains: query, mode: "insensitive" } },
            { username: { contains: query, mode: "insensitive" } },
            { bio: { contains: query, mode: "insensitive" } },
          ],
        },
        select: {
          id: true,
          name: true,
          username: true,
          image: true,
          bio: true,
          _count: {
            select: { followers: true },
          },
        },
        take: 12,
      }),
      prisma.post.findMany({
        where: {
          content: { contains: query, mode: "insensitive" },
        },
        orderBy: { createdAt: "desc" },
        include: POST_INCLUDE,
        take: 24,
      }),
    ]);

    const resolvedPosts = await resolvePostImageUrls(posts);
    return { users, posts: resolvedPosts };
  } catch (error) {
    console.error("Error in searchPostsAndUsers:", error);
    return { users: [], posts: [] };
  }
}
