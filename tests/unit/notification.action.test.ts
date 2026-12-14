import { beforeEach, describe, expect, it } from "bun:test";
import { mockAuth, resetUnitMocks } from "../helpers/mock-env";
import {
  getNotifications,
  markNotificationsAsRead,
} from "@/actions/notification.action";

describe("notification.action unit tests", () => {
  let prisma: ReturnType<typeof resetUnitMocks>;

  beforeEach(() => {
    prisma = resetUnitMocks();
  });

  describe("getNotifications", () => {
    it("returns empty array when unauthenticated", async () => {
      mockAuth.mockResolvedValue({ userId: null });
      const result = await getNotifications();
      expect(result).toEqual([]);
      expect(prisma.notification.findMany).not.toHaveBeenCalled();
    });

    it("returns notifications ordered desc with creator, post, and comment", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_1" });
      prisma.user.findUnique.mockResolvedValue({ id: "db_1" });
      const items = [{ id: "n1", type: "LIKE", read: false }] as any;
      prisma.notification.findMany.mockResolvedValue(items);

      const result = await getNotifications();
      expect(result).toEqual(items);
      expect(prisma.notification.findMany).toHaveBeenCalledWith({
        where: { userId: "db_1" },
        include: {
          creator: {
            select: { id: true, name: true, username: true, image: true },
          },
          post: {
            select: { id: true, content: true, image: true },
          },
          comment: {
            select: { id: true, content: true, createdAt: true },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 50,
      });
    });

    it("throws 'Failed to fetch notifications' when getDbUserId or DB fails", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_1" });
      prisma.user.findUnique.mockResolvedValue({ id: "db_1" });
      prisma.notification.findMany.mockRejectedValue(new Error("DB error"));

      await expect(getNotifications()).rejects.toThrow(
        "Failed to fetch notifications"
      );
    });
  });

  describe("markNotificationsAsRead", () => {
    it("returns { success: false } when unauthenticated", async () => {
      mockAuth.mockResolvedValue({ userId: null });
      const result = await markNotificationsAsRead(["n1"]);
      expect(result).toEqual({ success: false });
      expect(prisma.notification.updateMany).not.toHaveBeenCalled();
    });

    it("marks provided notification ids owned by user as read and returns success", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_1" });
      prisma.user.findUnique.mockResolvedValue({ id: "db_1" });

      const result = await markNotificationsAsRead(["n1", "n2"]);
      expect(result).toEqual({ success: true });
      expect(prisma.notification.updateMany).toHaveBeenCalledWith({
        where: { id: { in: ["n1", "n2"] }, userId: "db_1" },
        data: { read: true },
      });
    });

    it("handles empty id array cleanly", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_1" });
      prisma.user.findUnique.mockResolvedValue({ id: "db_1" });

      const result = await markNotificationsAsRead([]);
      expect(result).toEqual({ success: true });
      expect(prisma.notification.updateMany).toHaveBeenCalledWith({
        where: { id: { in: [] }, userId: "db_1" },
        data: { read: true },
      });
    });

    it("returns { success: false } when prisma throws", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_1" });
      prisma.user.findUnique.mockResolvedValue({ id: "db_1" });
      prisma.notification.updateMany.mockRejectedValue(new Error("Write failed"));
      const result = await markNotificationsAsRead(["n1"]);
      expect(result).toEqual({ success: false });
    });
  });
});
