import { beforeEach, describe, expect, it } from "bun:test";
import {
  mockAuth,
  mockRevalidatePath,
  resetUnitMocks,
} from "../helpers/mock-env";
import {
  getProfileByUsername,
  getUserLikedPosts,
  getUserPosts,
  isFollowing,
  updateProfile,
} from "@/actions/profile.action";

describe("profile.action unit tests", () => {
  let prisma: ReturnType<typeof resetUnitMocks>;

  beforeEach(() => {
    prisma = resetUnitMocks();
  });

  describe("getProfileByUsername", () => {
    it("returns user profile when found", async () => {
      const profile = { id: "db_1", username: "alice", _count: { followers: 1, following: 2, posts: 3 } } as any;
      prisma.user.findUnique.mockResolvedValue(profile);

      expect(await getProfileByUsername("alice")).toEqual(profile);
    });

    it("returns null when username does not exist", async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      expect(await getProfileByUsername("nobody")).toBeNull();
    });

    it("throws 'Failed to fetch profile' on DB error", async () => {
      prisma.user.findUnique.mockRejectedValue(new Error("DB error"));
      await expect(getProfileByUsername("alice")).rejects.toThrow(
        "Failed to fetch profile"
      );
    });
  });

  describe("getUserPosts", () => {
    it("fetches posts authored by userId", async () => {
      const posts = [{ id: "p1", authorId: "db_1" }] as any;
      prisma.post.findMany.mockResolvedValue(posts);

      const result = await getUserPosts("db_1");
      expect(result).toEqual(posts);
      expect(prisma.post.findMany).toHaveBeenCalledTimes(1);
    });

    it("throws 'Failed to fetch user posts' on DB error", async () => {
      prisma.post.findMany.mockRejectedValue(new Error("DB error"));
      await expect(getUserPosts("db_1")).rejects.toThrow(
        "Failed to fetch user posts"
      );
    });
  });

  describe("getUserLikedPosts", () => {
    it("fetches posts liked by userId", async () => {
      const liked = [{ id: "p2" }] as any;
      prisma.post.findMany.mockResolvedValue(liked);

      const result = await getUserLikedPosts("db_1");
      expect(result).toEqual(liked);
      expect(prisma.post.findMany).toHaveBeenCalledTimes(1);
    });

    it("throws 'Failed to fetch liked posts' on DB error", async () => {
      prisma.post.findMany.mockRejectedValue(new Error("DB error"));
      await expect(getUserLikedPosts("db_1")).rejects.toThrow(
        "Failed to fetch liked posts"
      );
    });
  });

  describe("updateProfile", () => {
    it("returns error when unauthenticated", async () => {
      mockAuth.mockResolvedValue({ userId: null });
      const formData = new FormData();
      formData.set("name", "Alice");

      const result = await updateProfile(formData);
      expect(result).toEqual({
        success: false,
        error: "Failed to update profile",
      });
      expect(prisma.user.update).not.toHaveBeenCalled();
    });

    it("updates profile fields from FormData and revalidates '/profile'", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_1" });
      const updatedUser = {
        id: "db_1",
        clerkId: "clerk_1",
        name: "Alice Updated",
        bio: "Hello",
        location: "NYC",
        website: "https://alice.dev",
      } as any;
      prisma.user.update.mockResolvedValue(updatedUser);

      const formData = new FormData();
      formData.set("name", "Alice Updated");
      formData.set("bio", "Hello");
      formData.set("location", "NYC");
      formData.set("website", "https://alice.dev");

      const result = await updateProfile(formData);
      expect(result).toEqual({ success: true, user: updatedUser });
      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { clerkId: "clerk_1" },
        data: {
          name: "Alice Updated",
          bio: "Hello",
          location: "NYC",
          website: "https://alice.dev",
        },
      });
      expect(mockRevalidatePath).toHaveBeenCalledWith("/profile");
    });

    it("returns error when prisma.user.update throws", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_1" });
      prisma.user.update.mockRejectedValue(new Error("DB error"));

      const result = await updateProfile(new FormData());
      expect(result).toEqual({
        success: false,
        error: "Failed to update profile",
      });
    });

    it("strips unsafe website/image URLs and enforces max lengths", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_1" });
      prisma.user.update.mockResolvedValue({
        id: "db_1",
        clerkId: "clerk_1",
        name: "A".repeat(100),
        bio: "B".repeat(500),
        location: "C".repeat(100),
        website: "",
        image: null,
      } as any);

      const formData = new FormData();
      formData.set("name", "A".repeat(150));
      formData.set("bio", "B".repeat(600));
      formData.set("location", "C".repeat(150));
      formData.set("website", "javascript:alert(1)");
      formData.set("image", "http://insecure.example.com/avatar.png");

      const result = await updateProfile(formData);
      expect(result.success).toBe(true);
      expect(prisma.user.update).toHaveBeenCalledWith({
        where: { clerkId: "clerk_1" },
        data: {
          name: "A".repeat(100),
          bio: "B".repeat(500),
          location: "C".repeat(100),
          website: "",
        },
      });
    });
  });

  describe("isFollowing", () => {
    it("returns false when unauthenticated", async () => {
      mockAuth.mockResolvedValue({ userId: null });
      expect(await isFollowing("db_2")).toBe(false);
    });

    it("returns true when follow record exists", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_1" });
      prisma.user.findUnique.mockResolvedValue({ id: "db_1" });
      prisma.follows.findUnique.mockResolvedValue({
        followerId: "db_1",
        followingId: "db_2",
      });

      expect(await isFollowing("db_2")).toBe(true);
    });

    it("returns false when follow record does not exist", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_1" });
      prisma.user.findUnique.mockResolvedValue({ id: "db_1" });
      prisma.follows.findUnique.mockResolvedValue(null);

      expect(await isFollowing("db_2")).toBe(false);
    });

    it("returns false when getDbUserId throws or DB fails", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_missing" });
      prisma.user.findUnique.mockResolvedValue(null);

      expect(await isFollowing("db_2")).toBe(false);
    });
  });
});
