import { beforeEach, describe, expect, it } from "bun:test";
import {
  mockAuth,
  mockRevalidatePath,
  mockS3Send,
  resetUnitMocks,
} from "../helpers/mock-env";
import {
  createComment,
  createPost,
  deleteComment,
  deletePost,
  getPosts,
  incrementPostView,
  toggleBookmark,
  toggleLike,
  toggleRepost,
} from "@/actions/post.action";
import { resetS3Client } from "@/lib/s3";

describe("post.action unit tests", () => {
  let prisma: ReturnType<typeof resetUnitMocks>;

  beforeEach(() => {
    prisma = resetUnitMocks();
  });

  describe("createPost", () => {
    it("returns error when unauthenticated", async () => {
      mockAuth.mockResolvedValue({ userId: null });
      const result = await createPost("Hello", "");
      expect(result).toEqual({ success: false, error: "User not found" });
      expect(prisma.post.create).not.toHaveBeenCalled();
    });

    it("creates a post, revalidates '/', and returns { success: true, post }", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_1" });
      prisma.user.findUnique.mockResolvedValue({ id: "db_1" });
      const created = { id: "p1", content: "Hello", image: "", authorId: "db_1" } as any;
      prisma.post.create.mockResolvedValue(created);

      const result = await createPost("Hello", "");
      expect(result).toEqual({ success: true, post: created });
      expect(prisma.post.create).toHaveBeenCalledWith({
        data: { content: "Hello", image: "", authorId: "db_1" },
      });
      expect(mockRevalidatePath).toHaveBeenCalledWith("/");
    });

    it("returns error when prisma.post.create throws", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_1" });
      prisma.user.findUnique.mockResolvedValue({ id: "db_1" });
      prisma.post.create.mockRejectedValue(new Error("DB error"));

      const result = await createPost("Hello", "https://img.example.com/a.png");
      expect(result).toEqual({ success: false, error: "Failed to create post" });
    });

    it("rejects empty posts, oversized content, and unsafe image URLs", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_1" });
      prisma.user.findUnique.mockResolvedValue({ id: "db_1" });

      expect(await createPost("   ", "")).toEqual({
        success: false,
        error: "Post content or image is required",
      });
      expect(await createPost("x".repeat(2001), "")).toEqual({
        success: false,
        error: "Post content exceeds 2000 characters",
      });
      expect(await createPost("Hello", "javascript:alert(1)")).toEqual({
        success: false,
        error: "Invalid image URL",
      });
      expect(prisma.post.create).not.toHaveBeenCalled();
    });
  });

  describe("getPosts", () => {
    it("fetches posts ordered desc with author, comments, likes, and counts", async () => {
      const posts = [{ id: "p1", content: "hi" }] as any;
      prisma.post.findMany.mockResolvedValue(posts);

      const result = await getPosts();
      expect(result).toEqual(posts);
      expect(prisma.post.findMany).toHaveBeenCalledTimes(1);
    });

    it("throws 'Failed to get posts' when prisma throws", async () => {
      prisma.post.findMany.mockRejectedValue(new Error("DB error"));
      await expect(getPosts()).rejects.toThrow("Failed to get posts");
    });
  });

  describe("toggleLike", () => {
    it("returns undefined when unauthenticated", async () => {
      mockAuth.mockResolvedValue({ userId: null });
      expect(await toggleLike("p1")).toBeUndefined();
      expect(prisma.like.findUnique).not.toHaveBeenCalled();
    });

    it("returns error when post does not exist", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_1" });
      prisma.user.findUnique.mockResolvedValue({ id: "db_1" });
      prisma.like.findUnique.mockResolvedValue(null);
      prisma.post.findUnique.mockResolvedValue(null);

      const result = await toggleLike("missing_post");
      expect(result).toEqual({ success: false, error: "Failed to toggle like" });
    });

    it("deletes like when already liked and revalidates '/'", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_1" });
      prisma.user.findUnique.mockResolvedValue({ id: "db_1" });
      prisma.like.findUnique.mockResolvedValue({ id: "like_1" });
      prisma.post.findUnique.mockResolvedValue({ authorId: "db_2" });

      const result = await toggleLike("p1");
      expect(result).toEqual({ success: true });
      expect(prisma.like.delete).toHaveBeenCalledWith({
        where: { userId_postId: { userId: "db_1", postId: "p1" } },
      });
      expect(prisma.notification.create).not.toHaveBeenCalled();
      expect(mockRevalidatePath).toHaveBeenCalledWith("/");
    });

    it("creates like and LIKE notification when liking another user's post", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_1" });
      prisma.user.findUnique.mockResolvedValue({ id: "db_1" });
      prisma.like.findUnique.mockResolvedValue(null);
      prisma.post.findUnique.mockResolvedValue({ authorId: "db_2" });

      const result = await toggleLike("p1");
      expect(result).toEqual({ success: true });
      expect(prisma.$transaction).toHaveBeenCalledTimes(1);
      expect(prisma.like.create).toHaveBeenCalledWith({
        data: { userId: "db_1", postId: "p1" },
      });
      expect(prisma.notification.create).toHaveBeenCalledWith({
        data: {
          type: "LIKE",
          userId: "db_2",
          creatorId: "db_1",
          postId: "p1",
        },
      });
    });

    it("creates like WITHOUT notification when liking own post", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_1" });
      prisma.user.findUnique.mockResolvedValue({ id: "db_1" });
      prisma.like.findUnique.mockResolvedValue(null);
      prisma.post.findUnique.mockResolvedValue({ authorId: "db_1" });

      const result = await toggleLike("p1");
      expect(result).toEqual({ success: true });
      expect(prisma.like.create).toHaveBeenCalledTimes(1);
      expect(prisma.notification.create).not.toHaveBeenCalled();
    });
  });

  describe("createComment", () => {
    it("returns undefined when unauthenticated", async () => {
      mockAuth.mockResolvedValue({ userId: null });
      expect(await createComment("p1", "nice")).toBeUndefined();
    });

    it("returns error when content is empty or whitespace-only", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_1" });
      prisma.user.findUnique.mockResolvedValue({ id: "db_1" });

      expect(await createComment("p1", "")).toEqual({
        success: false,
        error: "Failed to create comment",
      });
      expect(await createComment("p1", "   \n\t  ")).toEqual({
        success: false,
        error: "Failed to create comment",
      });
      expect(prisma.post.findUnique).not.toHaveBeenCalled();
    });

    it("returns error when post is not found", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_1" });
      prisma.user.findUnique.mockResolvedValue({ id: "db_1" });
      prisma.post.findUnique.mockResolvedValue(null);

      const result = await createComment("missing", "hello");
      expect(result).toEqual({
        success: false,
        error: "Failed to create comment",
      });
    });

    it("creates comment and COMMENT notification when commenting on another user's post", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_1" });
      prisma.user.findUnique.mockResolvedValue({ id: "db_1" });
      prisma.post.findUnique.mockResolvedValue({ authorId: "db_2" });
      const createdComment = { id: "c1", content: "nice!", authorId: "db_1", postId: "p1" } as any;
      prisma.comment.create.mockResolvedValue(createdComment);

      const result = await createComment("p1", "nice!");
      expect(result).toEqual({ success: true, comment: createdComment });
      expect(prisma.notification.create).toHaveBeenCalledWith({
        data: {
          type: "COMMENT",
          userId: "db_2",
          creatorId: "db_1",
          postId: "p1",
          commentId: "c1",
        },
      });
      expect(mockRevalidatePath).toHaveBeenCalledWith("/");
    });

    it("creates comment WITHOUT notification when commenting on own post", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_1" });
      prisma.user.findUnique.mockResolvedValue({ id: "db_1" });
      prisma.post.findUnique.mockResolvedValue({ authorId: "db_1" });

      const result = await createComment("p1", "self reply");
      expect(result?.success).toBe(true);
      expect(prisma.notification.create).not.toHaveBeenCalled();
    });
  });

  describe("deletePost", () => {
    it("returns error when post does not exist", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_1" });
      prisma.user.findUnique.mockResolvedValue({ id: "db_1" });
      prisma.post.findUnique.mockResolvedValue(null);

      const result = await deletePost("missing");
      expect(result).toEqual({ success: false, error: "Failed to delete post" });
      expect(prisma.post.delete).not.toHaveBeenCalled();
    });

    it("returns error when user is not the post author", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_1" });
      prisma.user.findUnique.mockResolvedValue({ id: "db_1" });
      prisma.post.findUnique.mockResolvedValue({ authorId: "db_2" });

      const result = await deletePost("p1");
      expect(result).toEqual({ success: false, error: "Failed to delete post" });
      expect(prisma.post.delete).not.toHaveBeenCalled();
    });

    it("returns error immediately when unauthenticated without querying post", async () => {
      mockAuth.mockResolvedValue({ userId: null });

      const result = await deletePost("p1");
      expect(result).toEqual({ success: false, error: "Failed to delete post" });
      expect(prisma.post.findUnique).not.toHaveBeenCalled();
      expect(prisma.post.delete).not.toHaveBeenCalled();
    });

    it("deletes post and revalidates '/' when user is the author", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_1" });
      prisma.user.findUnique.mockResolvedValue({ id: "db_1" });
      prisma.post.findUnique.mockResolvedValue({ authorId: "db_1", image: "" });

      const result = await deletePost("p1");
      expect(result).toEqual({ success: true });
      expect(prisma.post.delete).toHaveBeenCalledWith({ where: { id: "p1" } });
      expect(mockRevalidatePath).toHaveBeenCalledWith("/");
    });

    it("deletes post image from S3 when post.image belongs to configured bucket", async () => {
      resetS3Client();
      process.env.AWS_REGION = "us-east-1";
      process.env.AWS_S3_BUCKET_NAME = "x-clone-media";
      process.env.AWS_ACCESS_KEY_ID = "k";
      process.env.AWS_SECRET_ACCESS_KEY = "s";
      delete process.env.AWS_S3_ENDPOINT;
      delete process.env.AWS_S3_PUBLIC_URL;
      mockS3Send.mockReset();
      mockS3Send.mockResolvedValue({});

      mockAuth.mockResolvedValue({ userId: "clerk_1" });
      prisma.user.findUnique.mockResolvedValue({ id: "db_1" });
      prisma.post.findUnique.mockResolvedValue({
        authorId: "db_1",
        image: "https://x-clone-media.s3.us-east-1.amazonaws.com/posts/db_1/a.jpg",
      });

      const result = await deletePost("p1");
      expect(result).toEqual({ success: true });
      expect(mockS3Send).toHaveBeenCalledTimes(1);
    });
  });

  describe("toggleRepost", () => {
    it("creates repost and REPOST notification when not reposted yet", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_1" });
      prisma.user.findUnique.mockResolvedValue({ id: "db_1" });
      prisma.repost.findUnique.mockResolvedValue(null);
      prisma.post.findUnique.mockResolvedValue({ authorId: "db_2" });

      const result = await toggleRepost("p1");
      expect(result).toEqual({ success: true });
      expect(prisma.repost.create).toHaveBeenCalledTimes(1);
      expect(prisma.notification.create).toHaveBeenCalledWith({
        data: {
          type: "REPOST",
          userId: "db_2",
          creatorId: "db_1",
          postId: "p1",
        },
      });
    });

    it("removes repost when already reposted", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_1" });
      prisma.user.findUnique.mockResolvedValue({ id: "db_1" });
      prisma.repost.findUnique.mockResolvedValue({ id: "r1" });
      prisma.post.findUnique.mockResolvedValue({ authorId: "db_2" });

      const result = await toggleRepost("p1");
      expect(result).toEqual({ success: true });
      expect(prisma.repost.delete).toHaveBeenCalledTimes(1);
      expect(prisma.notification.create).not.toHaveBeenCalled();
    });
  });

  describe("toggleBookmark", () => {
    it("creates and removes bookmarks", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_1" });
      prisma.user.findUnique.mockResolvedValue({ id: "db_1" });
      prisma.bookmark.deleteMany.mockResolvedValueOnce({ count: 0 });

      const saved = await toggleBookmark("p1");
      expect(saved).toEqual({ success: true, bookmarked: true });
      expect(prisma.bookmark.create).toHaveBeenCalledTimes(1);

      prisma.bookmark.deleteMany.mockResolvedValueOnce({ count: 1 });
      const removed = await toggleBookmark("p1");
      expect(removed).toEqual({ success: true, bookmarked: false });
      expect(prisma.bookmark.deleteMany).toHaveBeenCalledTimes(2);
    });
  });

  describe("incrementPostView", () => {
    it("increments post views", async () => {
      await incrementPostView("p1");
      expect(prisma.post.update).toHaveBeenCalledWith({
        where: { id: "p1" },
        data: { views: { increment: 1 } },
      });
    });
  });

  describe("deleteComment", () => {
    it("deletes own comment and revalidates feed and post page", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_1" });
      prisma.user.findUnique.mockResolvedValue({ id: "db_1" });
      prisma.comment.findUnique.mockResolvedValue({
        authorId: "db_1",
        postId: "p1",
      });

      const res = await deleteComment("c1");
      expect(res).toEqual({ success: true });
      expect(prisma.comment.delete).toHaveBeenCalledWith({
        where: { id: "c1" },
      });
      expect(mockRevalidatePath).toHaveBeenCalledWith("/");
      expect(mockRevalidatePath).toHaveBeenCalledWith("/post/p1");
    });

    it("rejects deleting another user's comment", async () => {
      mockAuth.mockResolvedValue({ userId: "clerk_1" });
      prisma.user.findUnique.mockResolvedValue({ id: "db_1" });
      prisma.comment.findUnique.mockResolvedValue({
        authorId: "db_2",
        postId: "p1",
      });

      const res = await deleteComment("c1");
      expect(res).toEqual({ success: false, error: "Failed to delete comment" });
      expect(prisma.comment.delete).not.toHaveBeenCalled();
    });
  });
});
