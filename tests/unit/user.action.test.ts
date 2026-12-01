import { beforeEach, describe, expect, it } from "bun:test";
import {
  mockAuth,
  mockCurrentUser,
  mockRevalidatePath,
  resetUnitMocks,
} from "../helpers/mock-env";
import {
  getDbUserId,
  getRandomUsers,
  getUserById,
  syncUser,
  toggleFollow,
} from "@/actions/user.action";

describe("user.action unit tests", () => {
  let prisma: ReturnType<typeof resetUnitMocks>;

  beforeEach(() => {
    prisma = resetUnitMocks();
  });

  describe("syncUser", () => {
    it("returns undefined when auth has no userId", async () => {
      mockAuth.mockResolvedValue({ userId: null });
      mockCurrentUser.mockResolvedValue({ id: "clerk_1" });

      const result = await syncUser();
      expect(result).toBeUndefined();
      expect(prisma.user.findUnique).not.toHaveBeenCalled();
    });

    it("returns undefined when currentUser is null", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_1" });
      mockCurrentUser.mockResolvedValue(null);

      const result = await syncUser();
      expect(result).toBeUndefined();
      expect(prisma.user.findUnique).not.toHaveBeenCalled();
    });

    it("returns existing user without creating a duplicate", async () => {
      const existing = { id: "db_1", clerkId: "clerk_1", username: "alice" } as any;
      mockAuth.mockResolvedValue({ userId: "clerk_1" });
      mockCurrentUser.mockResolvedValue({
        id: "clerk_1",
        username: "alice",
        emailAddresses: [{ emailAddress: "alice@example.com" }],
      });
      prisma.user.findUnique.mockResolvedValue(existing);

      const result = await syncUser();
      expect(result).toEqual(existing);
      expect(prisma.user.create).not.toHaveBeenCalled();
    });

    it("creates a new user using Clerk username when provided", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_2" });
      mockCurrentUser.mockResolvedValue({
        id: "clerk_2",
        firstName: "Bob",
        lastName: "Builder",
        username: "bob_b",
        emailAddresses: [{ emailAddress: "bob@example.com" }],
        imageUrl: "https://img.example.com/bob.png",
      });
      prisma.user.findUnique.mockResolvedValue(null);

      const result = await syncUser();
      expect(prisma.user.create).toHaveBeenCalledWith({
        data: {
          clerkId: "clerk_2",
          name: "Bob Builder",
          username: "bob_b",
          email: "bob@example.com",
          image: "https://img.example.com/bob.png",
        },
      });
      expect(result?.username).toBe("bob_b");
    });

    it("falls back to email prefix and null name when username/names are missing", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_3" });
      mockCurrentUser.mockResolvedValue({
        id: "clerk_3",
        firstName: null,
        lastName: null,
        username: null,
        emailAddresses: [{ emailAddress: "charlie.dev@example.com" }],
        imageUrl: "",
      });
      prisma.user.findUnique.mockResolvedValue(null);

      await syncUser();
      expect(prisma.user.create).toHaveBeenCalledWith({
        data: {
          clerkId: "clerk_3",
          name: null,
          username: "charlie.dev",
          email: "charlie.dev@example.com",
          image: "",
        },
      });
    });

    it("appends clerkId suffix when derived username already exists", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_999999" });
      mockCurrentUser.mockResolvedValue({
        id: "clerk_999999",
        firstName: "Alice",
        lastName: null,
        username: null,
        emailAddresses: [{ emailAddress: "alice@other.com" }],
        imageUrl: "",
      });
      prisma.user.findUnique
        .mockResolvedValueOnce(null) // clerkId lookup
        .mockResolvedValueOnce({ id: "existing_alice" }); // username lookup

      await syncUser();
      expect(prisma.user.create).toHaveBeenCalledWith({
        data: {
          clerkId: "clerk_999999",
          name: "Alice",
          username: "alice_999999",
          email: "alice@other.com",
          image: "",
        },
      });
    });

    it("returns undefined when Clerk user has no email addresses", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_no_email" });
      mockCurrentUser.mockResolvedValue({
        id: "clerk_no_email",
        emailAddresses: [],
      });
      prisma.user.findUnique.mockResolvedValue(null);

      expect(await syncUser()).toBeUndefined();
      expect(prisma.user.create).not.toHaveBeenCalled();
    });

    it("swallows errors and returns undefined if prisma throws", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_err" });
      mockCurrentUser.mockResolvedValue({
        id: "clerk_err",
        emailAddresses: [{ emailAddress: "err@example.com" }],
      });
      prisma.user.findUnique.mockRejectedValue(new Error("DB down"));

      const result = await syncUser();
      expect(result).toBeUndefined();
    });
  });

  describe("getUserById", () => {
    it("queries by clerkId with follower/following/posts counts", async () => {
      const user = { id: "db_1", clerkId: "clerk_1", _count: { followers: 1, following: 2, posts: 3 } } as any;
      prisma.user.findUnique.mockResolvedValue(user);

      const result = await getUserById("clerk_1");
      expect(result).toEqual(user);
      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { clerkId: "clerk_1" },
        include: {
          _count: {
            select: { followers: true, following: true, posts: true },
          },
        },
      });
    });

    it("returns null when user is not found", async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      expect(await getUserById("missing")).toBeNull();
    });
  });

  describe("getDbUserId", () => {
    it("returns null when unauthenticated", async () => {
      mockAuth.mockResolvedValue({ userId: null });
      expect(await getDbUserId()).toBeNull();
    });

    it("throws 'User not found' when Clerk user is missing in DB", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_missing" });
      prisma.user.findUnique.mockResolvedValue(null);

      await expect(getDbUserId()).rejects.toThrow("User not found");
    });

    it("returns DB user id when authenticated and synced", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_1" });
      prisma.user.findUnique.mockResolvedValue({ id: "db_1" });

      expect(await getDbUserId()).toBe("db_1");
    });
  });

  describe("getRandomUsers", () => {
    it("returns empty array when unauthenticated", async () => {
      mockAuth.mockResolvedValue({ userId: null });
      expect(await getRandomUsers()).toEqual([]);
      expect(prisma.user.findMany).not.toHaveBeenCalled();
    });

    it("queries up to 5 users excluding self and already-followed users", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_1" });
      prisma.user.findUnique.mockResolvedValue({ id: "db_1" });
      const suggested = [{ id: "db_2", username: "bob" }] as any;
      prisma.user.findMany.mockResolvedValue(suggested);

      const result = await getRandomUsers();
      expect(result).toEqual(suggested);
      expect(prisma.user.findMany).toHaveBeenCalledWith({
        take: 5,
        where: {
          AND: [
            { NOT: { id: "db_1" } },
            {
              NOT: {
                followers: {
                  some: { followerId: "db_1" },
                },
              },
            },
          ],
        },
        select: {
          id: true,
          name: true,
          username: true,
          image: true,
          _count: { select: { followers: true } },
        },
      });
    });

    it("returns empty array when getDbUserId throws or DB fails", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_missing" });
      prisma.user.findUnique.mockResolvedValue(null);

      expect(await getRandomUsers()).toEqual([]);
    });
  });

  describe("toggleFollow", () => {
    it("returns error when unauthenticated", async () => {
      mockAuth.mockResolvedValue({ userId: null });
      const result = await toggleFollow("db_2");
      expect(result).toEqual({ success: false, error: "User not found" });
    });

    it("returns error when attempting to follow yourself", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_1" });
      prisma.user.findUnique.mockResolvedValue({ id: "db_1" });

      const result = await toggleFollow("db_1");
      expect(result).toEqual({ success: false, error: "Error toggling follow" });
      expect(prisma.follows.findUnique).not.toHaveBeenCalled();
    });

    it("unfollows when existing follow record exists", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_1" });
      prisma.user.findUnique.mockResolvedValue({ id: "db_1" });
      prisma.follows.findUnique.mockResolvedValue({
        followerId: "db_1",
        followingId: "db_2",
      });

      const result = await toggleFollow("db_2");
      expect(result).toEqual({ success: true });
      expect(prisma.follows.delete).toHaveBeenCalledWith({
        where: {
          followerId_followingId: {
            followerId: "db_1",
            followingId: "db_2",
          },
        },
      });
      expect(prisma.notification.create).not.toHaveBeenCalled();
      expect(mockRevalidatePath).toHaveBeenCalledWith("/");
    });

    it("creates follow and FOLLOW notification in a transaction when not following", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_1" });
      prisma.user.findUnique.mockResolvedValue({ id: "db_1" });
      prisma.follows.findUnique.mockResolvedValue(null);

      const result = await toggleFollow("db_2");
      expect(result).toEqual({ success: true });
      expect(prisma.$transaction).toHaveBeenCalledTimes(1);
      expect(prisma.follows.create).toHaveBeenCalledWith({
        data: { followerId: "db_1", followingId: "db_2" },
      });
      expect(prisma.notification.create).toHaveBeenCalledWith({
        data: {
          type: "FOLLOW",
          userId: "db_2",
          creatorId: "db_1",
        },
      });
      expect(mockRevalidatePath).toHaveBeenCalledWith("/");
    });
  });
});
