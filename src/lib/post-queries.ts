export const POST_INCLUDE = {
  author: {
    select: {
      id: true,
      name: true,
      username: true,
      image: true,
      bio: true,
      location: true,
      _count: {
        select: {
          followers: true,
          following: true,
        },
      },
    },
  },
  comments: {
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
    orderBy: {
      createdAt: "asc" as const,
    },
  },
  likes: {
    select: {
      userId: true,
    },
  },
  reposts: {
    select: {
      userId: true,
    },
  },
  bookmarks: {
    select: {
      userId: true,
    },
  },
  _count: {
    select: {
      likes: true,
      comments: true,
      reposts: true,
    },
  },
};
