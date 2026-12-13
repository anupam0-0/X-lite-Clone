"use server";

import prisma from "@/lib/prisma";
import { getDbUserId } from "./user.action";
import { resolveImageReadUrl } from "@/lib/s3";

export async function getNotifications() {
  try {
    const userId = await getDbUserId();
    if (!userId) return [];

    const notifications = await prisma.notification.findMany({
      where: {
        userId,
      },
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            username: true,
            image: true,
          },
        },
        post: {
          select: {
            id: true,
            content: true,
            image: true,
          },
        },
        comment: {
          select: {
            id: true,
            content: true,
            createdAt: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 50,
    });

    return await Promise.all(
      notifications.map(async (notification) => {
        if (!notification.post?.image) return notification;
        const signedUrl = await resolveImageReadUrl(notification.post.image);
        if (signedUrl === notification.post.image) return notification;
        return {
          ...notification,
          post: { ...notification.post, image: signedUrl },
        };
      })
    );
  } catch (error) {
    console.error("Error fetching notifications:", error);
    throw new Error("Failed to fetch notifications");
  }
}

export async function markNotificationsAsRead(notificationIds: string[]) {
  try {
    const userId = await getDbUserId();
    if (!userId) return { success: false };

    await prisma.notification.updateMany({
      where: {
        id: {
          in: notificationIds,
        },
        userId,
      },
      data: {
        read: true,
      },
    });

    return { success: true };
  } catch (error) {
    console.error("Error marking notifications as read:", error);
    return { success: false };
  }
}