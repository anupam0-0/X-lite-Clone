import { beforeEach, describe, expect, it } from "bun:test";
import {
  mockAuth,
  mockCurrentUser,
  mockRevalidatePath,
  setPrismaMock,
} from "../helpers/mock-env";
import {
  getDbUserId,
  getRandomUsers,
  getUserById,
  syncUser,
  toggleFollow,
} from "@/actions/user.action";
import {
  createComment,
  createPost,
  deletePost,
  getPosts,
  toggleLike,
} from "@/actions/post.action";
import {
  getProfileByUsername,
  getUserLikedPosts,
  getUserPosts,
  isFollowing,
  updateProfile,
} from "@/actions/profile.action";
import {
  getNotifications,
  markNotificationsAsRead,
} from "@/actions/notification.action";

function createInMemoryPrisma() {
  let seq = 0;
  const nextId = (prefix: string) => `${prefix}_${++seq}`;

  const db = {
    users: [] as any[],
    posts: [] as any[],
    comments: [] as any[],
    likes: [] as any[],
    follows: [] as any[],
    notifications: [] as any[],
  };

  function pick(obj: any, select?: Record<string, any>) {
    if (!select) return { ...obj };
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(select)) {
      if (v === true) out[k] = obj[k];
    }
    return out;
  }

  function hydratePost(post: any) {
    const author = db.users.find((u) => u.id === post.authorId);
    const comments = db.comments
      .filter((c) => c.postId === post.id)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .map((c) => {
        const cAuthor = db.users.find((u) => u.id === c.authorId);
        return {
          ...c,
          author: cAuthor
            ? pick(cAuthor, { id: true, name: true, username: true, image: true })
            : null,
        };
      });
    const likes = db.likes
      .filter((l) => l.postId === post.id)
      .map((l) => ({ userId: l.userId }));
    return {
      ...post,
      author: author
        ? pick(author, { id: true, name: true, username: true, image: true })
        : null,
      comments,
      likes,
      _count: {
        likes: likes.length,
        comments: comments.length,
      },
    };
  }

  const client: any = {
    user: {
      findUnique: async ({ where, select, include }: any) => {
        const user = db.users.find((u) =>
          where.clerkId
            ? u.clerkId === where.clerkId
            : where.username
              ? u.username === where.username
              : u.id === where.id
        );
        if (!user) return null;
        const base = select ? pick(user, select) : { ...user };
        if (select?._count || include?._count) {
          base._count = {
            followers: db.follows.filter((f) => f.followingId === user.id).length,
            following: db.follows.filter((f) => f.followerId === user.id).length,
            posts: db.posts.filter((p) => p.authorId === user.id).length,
          };
        }
        return base;
      },
      findMany: async ({ take, where }: any) => {
        let rows = [...db.users];
        if (where?.AND) {
          for (const cond of where.AND) {
            if (cond.NOT?.id) {
              rows = rows.filter((u) => u.id !== cond.NOT.id);
            }
            if (cond.NOT?.followers?.some?.followerId) {
              const fid = cond.NOT.followers.some.followerId;
              rows = rows.filter(
                (u) => !db.follows.some((f) => f.followerId === fid && f.followingId === u.id)
              );
            }
          }
        }
        if (typeof take === "number") rows = rows.slice(0, take);
        return rows.map((u) => ({
          id: u.id,
          name: u.name,
          username: u.username,
          image: u.image,
          _count: {
            followers: db.follows.filter((f) => f.followingId === u.id).length,
          },
        }));
      },
      create: async ({ data }: any) => {
        if (db.users.some((u) => u.clerkId === data.clerkId || u.username === data.username)) {
          throw new Error("Unique constraint failed");
        }
        const now = new Date(Date.now() + seq);
        const user = {
          id: nextId("user"),
          bio: null,
          location: null,
          website: null,
          createdAt: now,
          updatedAt: now,
          ...data,
        };
        db.users.push(user);
        return { ...user };
      },
      update: async ({ where, data }: any) => {
        const idx = db.users.findIndex((u) => u.clerkId === where.clerkId);
        if (idx === -1) throw new Error("Record not found");
        db.users[idx] = { ...db.users[idx], ...data, updatedAt: new Date() };
        return { ...db.users[idx] };
      },
    },
    post: {
      findUnique: async ({ where, select }: any) => {
        const post = db.posts.find((p) => p.id === where.id);
        if (!post) return null;
        return select ? pick(post, select) : { ...post };
      },
      findMany: async ({ where }: any = {}) => {
        let rows = [...db.posts];
        if (where?.authorId) {
          rows = rows.filter((p) => p.authorId === where.authorId);
        }
        if (where?.likes?.some?.userId) {
          const uid = where.likes.some.userId;
          rows = rows.filter((p) =>
            db.likes.some((l) => l.postId === p.id && l.userId === uid)
          );
        }
        rows.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
        return rows.map(hydratePost);
      },
      create: async ({ data }: any) => {
        const now = new Date(Date.now() + ++seq);
        const post = {
          id: nextId("post"),
          createdAt: now,
          updatedAt: now,
          ...data,
        };
        db.posts.push(post);
        return { ...post };
      },
      delete: async ({ where }: any) => {
        const idx = db.posts.findIndex((p) => p.id === where.id);
        if (idx === -1) throw new Error("Post not found");
        const [removed] = db.posts.splice(idx, 1);
        // Cascade deletes
        db.comments = db.comments.filter((c) => c.postId !== removed.id);
        db.likes = db.likes.filter((l) => l.postId !== removed.id);
        db.notifications = db.notifications.filter((n) => n.postId !== removed.id);
        return removed;
      },
    },
    comment: {
      create: async ({ data }: any) => {
        const comment = {
          id: nextId("comment"),
          createdAt: new Date(Date.now() + ++seq),
          ...data,
        };
        db.comments.push(comment);
        return { ...comment };
      },
    },
    like: {
      findUnique: async ({ where }: any) => {
        const { userId, postId } = where.userId_postId;
        return (
          db.likes.find((l) => l.userId === userId && l.postId === postId) ?? null
        );
      },
      create: async ({ data }: any) => {
        if (
          db.likes.some(
            (l) => l.userId === data.userId && l.postId === data.postId
          )
        ) {
          throw new Error("Duplicate like");
        }
        const like = {
          id: nextId("like"),
          createdAt: new Date(),
          ...data,
        };
        db.likes.push(like);
        return { ...like };
      },
      delete: async ({ where }: any) => {
        const { userId, postId } = where.userId_postId;
        const idx = db.likes.findIndex(
          (l) => l.userId === userId && l.postId === postId
        );
        if (idx === -1) throw new Error("Like not found");
        return db.likes.splice(idx, 1)[0];
      },
    },
    follows: {
      findUnique: async ({ where }: any) => {
        const { followerId, followingId } = where.followerId_followingId;
        return (
          db.follows.find(
            (f) => f.followerId === followerId && f.followingId === followingId
          ) ?? null
        );
      },
      create: async ({ data }: any) => {
        if (
          db.follows.some(
            (f) =>
              f.followerId === data.followerId &&
              f.followingId === data.followingId
          )
        ) {
          throw new Error("Duplicate follow");
        }
        const follow = { createdAt: new Date(), ...data };
        db.follows.push(follow);
        return { ...follow };
      },
      delete: async ({ where }: any) => {
        const { followerId, followingId } = where.followerId_followingId;
        const idx = db.follows.findIndex(
          (f) => f.followerId === followerId && f.followingId === followingId
        );
        if (idx === -1) throw new Error("Follow not found");
        return db.follows.splice(idx, 1)[0];
      },
    },
    notification: {
      findMany: async ({ where }: any) => {
        return db.notifications
          .filter((n) => n.userId === where.userId)
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
          .map((n) => ({
            ...n,
            creator: pick(
              db.users.find((u) => u.id === n.creatorId),
              { id: true, name: true, username: true, image: true }
            ),
            post: n.postId
              ? pick(
                  db.posts.find((p) => p.id === n.postId),
                  { id: true, content: true, image: true }
                )
              : null,
            comment: n.commentId
              ? pick(
                  db.comments.find((c) => c.id === n.commentId),
                  { id: true, content: true, createdAt: true }
                )
              : null,
          }));
      },
      create: async ({ data }: any) => {
        const notif = {
          id: nextId("notif"),
          read: false,
          postId: null,
          commentId: null,
          createdAt: new Date(Date.now() + ++seq),
          ...data,
        };
        db.notifications.push(notif);
        return { ...notif };
      },
      updateMany: async ({ where, data }: any) => {
        let count = 0;
        for (const n of db.notifications) {
          const matchesId = where.id.in.includes(n.id);
          const matchesUser = !where.userId || n.userId === where.userId;
          if (matchesId && matchesUser) {
            Object.assign(n, data);
            count++;
          }
        }
        return { count };
      },
    },
    $transaction: async (arg: any) => {
      if (typeof arg === "function") return arg(client);
      if (Array.isArray(arg)) return Promise.all(arg);
      return [];
    },
  };

  return { client, db };
}

function setActiveClerkUser(
  user: {
    id: string;
    firstName?: string | null;
    lastName?: string | null;
    username?: string | null;
    email: string;
    imageUrl?: string;
  } | null
) {
  if (!user) {
    mockAuth.mockResolvedValue({ userId: null });
    mockCurrentUser.mockResolvedValue(null);
    return;
  }
  mockAuth.mockResolvedValue({ userId: user.id });
  mockCurrentUser.mockResolvedValue({
    id: user.id,
    firstName: user.firstName ?? null,
    lastName: user.lastName ?? null,
    username: user.username ?? null,
    emailAddresses: [{ emailAddress: user.email }],
    imageUrl: user.imageUrl ?? "",
  });
}

describe("integration workflows", () => {
  let store: ReturnType<typeof createInMemoryPrisma>;

  beforeEach(() => {
    mockAuth.mockReset();
    mockCurrentUser.mockReset();
    mockRevalidatePath.mockReset();
    store = createInMemoryPrisma();
    setPrismaMock(store.client);
  });

  it("handles user onboarding, idempotent sync, and profile updates", async () => {
    setActiveClerkUser({
      id: "clerk_alice",
      firstName: "Alice",
      lastName: "Smith",
      username: null,
      email: "alice@example.com",
      imageUrl: "https://example.com/a.png",
    });

    const created = await syncUser();
    expect(created?.username).toBe("alice");

    // Second sync should return existing record without creating a duplicate
    const second = await syncUser();
    expect(second?.id).toBe(created?.id);
    expect(store.db.users).toHaveLength(1);

    // Update profile
    const fd = new FormData();
    fd.set("name", "Alice Dev");
    fd.set("bio", "Building with Bun");
    fd.set("location", "Remote");
    fd.set("website", "https://alice.dev");
    const updated = await updateProfile(fd);
    expect(updated.success).toBe(true);

    const profile = await getProfileByUsername("alice");
    expect(profile?.name).toBe("Alice Dev");
    expect(profile?.bio).toBe("Building with Bun");
    expect(await getDbUserId()).toBe(created?.id ?? null);

    // Another user with the same email prefix should sync without colliding
    setActiveClerkUser({
      id: "clerk_alice_2",
      firstName: "Alice",
      lastName: null,
      username: null,
      email: "alice@other.com",
    });
    const secondAlice = await syncUser();
    expect(secondAlice?.username).toBe("alice_lice_2");
    expect(secondAlice?.name).toBe("Alice");
    expect(store.db.users).toHaveLength(2);
  });

  it("runs full post, like, comment, notification, and cascade delete lifecycle", async () => {
    // Sync Alice & Bob
    setActiveClerkUser({
      id: "clerk_alice",
      username: "alice",
      email: "alice@example.com",
    });
    const alice = await syncUser();

    setActiveClerkUser({
      id: "clerk_bob",
      username: "bob",
      email: "bob@example.com",
    });
    const bob = await syncUser();

    // Alice creates a post
    setActiveClerkUser({
      id: "clerk_alice",
      username: "alice",
      email: "alice@example.com",
    });
    const postRes = await createPost("Hello world!", "");
    expect(postRes.success).toBe(true);
    const postId = postRes.post!.id;

    // Alice likes and comments on her own post -> 0 notifications for Alice
    await toggleLike(postId);
    await createComment(postId, "First!");
    expect(await getNotifications()).toHaveLength(0);
    expect(await getUserLikedPosts(alice!.id)).toHaveLength(1);

    // Bob likes and comments on Alice's post -> Alice gets 2 notifications
    setActiveClerkUser({
      id: "clerk_bob",
      username: "bob",
      email: "bob@example.com",
    });
    await toggleLike(postId);
    await createComment(postId, "Nice post Alice");

    const feed = await getPosts();
    expect(feed).toHaveLength(1);
    expect(feed[0]._count.likes).toBe(2);
    expect(feed[0]._count.comments).toBe(2);

    // Bob tries to delete Alice's post -> rejected
    const forbiddenDelete = await deletePost(postId);
    expect(forbiddenDelete.success).toBe(false);
    expect(store.db.posts).toHaveLength(1);

    // Bob unlikes -> liked posts for Bob becomes empty
    await toggleLike(postId);
    expect(await getUserLikedPosts(bob!.id)).toHaveLength(0);

    // Alice checks notifications
    setActiveClerkUser({
      id: "clerk_alice",
      username: "alice",
      email: "alice@example.com",
    });
    const notifs = await getNotifications();
    expect(notifs).toHaveLength(2);
    expect(notifs.map((n) => n.type).sort()).toEqual(["COMMENT", "LIKE"]);
    expect(notifs.every((n) => n.read === false)).toBe(true);

    // Bob cannot mark Alice's notifications as read
    setActiveClerkUser({
      id: "clerk_bob",
      username: "bob",
      email: "bob@example.com",
    });
    await markNotificationsAsRead(notifs.map((n) => n.id));

    // Alice marks her own notifications as read
    setActiveClerkUser({
      id: "clerk_alice",
      username: "alice",
      email: "alice@example.com",
    });
    expect((await getNotifications()).every((n) => n.read === false)).toBe(true);
    await markNotificationsAsRead(notifs.map((n) => n.id));
    const afterRead = await getNotifications();
    expect(afterRead.every((n) => n.read === true)).toBe(true);

    // Alice deletes her post -> post, comments, likes, and post notifications cascade-delete
    const delRes = await deletePost(postId);
    expect(delRes.success).toBe(true);
    expect(await getUserPosts(alice!.id)).toHaveLength(0);
    expect(await getNotifications()).toHaveLength(0);
  });

  it("handles follow, unfollow, random user filtering, and self-follow guard", async () => {
    setActiveClerkUser({ id: "c_a", username: "alice", email: "a@test.com" });
    const alice = await syncUser();
    setActiveClerkUser({ id: "c_b", username: "bob", email: "b@test.com" });
    const bob = await syncUser();
    setActiveClerkUser({ id: "c_c", username: "carol", email: "c@test.com" });
    const carol = await syncUser();

    // Active user = Alice
    setActiveClerkUser({ id: "c_a", username: "alice", email: "a@test.com" });
    const initialSuggestions = await getRandomUsers();
    expect(initialSuggestions.map((u) => u.id).sort()).toEqual(
      [bob!.id, carol!.id].sort()
    );

    // Alice cannot follow herself
    const selfFollow = await toggleFollow(alice!.id);
    expect(selfFollow.success).toBe(false);

    // Alice follows Bob
    expect(await isFollowing(bob!.id)).toBe(false);
    expect((await toggleFollow(bob!.id)).success).toBe(true);
    expect(await isFollowing(bob!.id)).toBe(true);

    // Suggestions for Alice now exclude Bob
    const afterFollowSuggestions = await getRandomUsers();
    expect(afterFollowSuggestions.map((u) => u.id)).toEqual([carol!.id]);

    // Bob has 1 follower and 1 FOLLOW notification
    const bobProfile = await getUserById("c_b");
    expect(bobProfile?._count.followers).toBe(1);
    setActiveClerkUser({ id: "c_b", username: "bob", email: "b@test.com" });
    const bobNotifs = await getNotifications();
    expect(bobNotifs).toHaveLength(1);
    expect(bobNotifs[0].type).toBe("FOLLOW");

    // Alice unfollows Bob -> isFollowing becomes false and Bob reappears in suggestions
    setActiveClerkUser({ id: "c_a", username: "alice", email: "a@test.com" });
    expect((await toggleFollow(bob!.id)).success).toBe(true);
    expect(await isFollowing(bob!.id)).toBe(false);
    const afterUnfollow = await getRandomUsers();
    expect(afterUnfollow.map((u) => u.id).sort()).toEqual(
      [bob!.id, carol!.id].sort()
    );
  });
});
