import { afterEach, describe, expect, it, spyOn } from "bun:test";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import * as postActions from "@/actions/post.action";
import { MasonryFeed } from "@/components/MasonryFeed";

type Posts = Awaited<ReturnType<typeof postActions.getPosts>>;

function makePost(id: string, content: string): Posts[number] {
  return {
    id,
    authorId: "user_1",
    content,
    image: null,
    views: 10,
    createdAt: new Date("2026-12-01T10:00:00.000Z"),
    updatedAt: new Date("2026-12-01T10:00:00.000Z"),
    author: {
      id: "user_1",
      name: "Test User",
      username: "testuser",
      image: null,
      bio: null,
      location: null,
      _count: { followers: 1, following: 2 },
    },
    comments: [],
    likes: [],
    reposts: [],
    bookmarks: [],
    _count: { likes: 0, comments: 0, reposts: 0 },
  };
}

describe("MasonryFeed component", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders initial posts in a CSS columns container without shifting on pagination", async () => {
    const initialPosts = [makePost("p1", "First post"), makePost("p2", "Second post")];
    const page2Posts = [makePost("p3", "Third post")];

    let intersectionCb: ((entries: IntersectionObserverEntry[]) => void) | null = null;
    const origObserver = globalThis.IntersectionObserver;
    class CapturingObserver {
      constructor(cb: (entries: IntersectionObserverEntry[]) => void) {
        intersectionCb = cb;
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    globalThis.IntersectionObserver = CapturingObserver as unknown as typeof IntersectionObserver;

    const spy = spyOn(postActions, "getPostsPage").mockResolvedValue({
      posts: page2Posts,
      nextCursor: null,
    });

    try {
      const { container } = render(
        <MasonryFeed
          initialPosts={initialPosts}
          initialNextCursor="p2"
          dbUserId="user_1"
          isSignedIn={false}
          whoToFollowSlot={<div data-testid="who-to-follow">Suggestions</div>}
        />
      );

      expect(screen.getByText("First post")).toBeTruthy();
      expect(screen.getByText("Second post")).toBeTruthy();
      expect(screen.getByTestId("who-to-follow")).toBeTruthy();

      const batchesBefore = container.querySelectorAll(".columns-1");
      expect(batchesBefore.length).toBe(1);
      const firstBatchEl = batchesBefore[0];
      expect(firstBatchEl.children.length).toBe(3);

      await act(async () => {
        intersectionCb?.([{ isIntersecting: true } as IntersectionObserverEntry]);
      });

      await waitFor(() => {
        expect(screen.getByText("Third post")).toBeTruthy();
      });

      const batchesAfter = container.querySelectorAll(".columns-1");
      expect(batchesAfter.length).toBe(2);
      // Initial batch remains untouched (prevents pagination shuffling)
      expect(batchesAfter[0]).toBe(firstBatchEl);
      expect(batchesAfter[0].children.length).toBe(3);
      expect(batchesAfter[1].children.length).toBe(1);
    } finally {
      spy.mockRestore();
      globalThis.IntersectionObserver = origObserver;
    }
  });
});
