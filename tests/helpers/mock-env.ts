import { mock } from "bun:test";
import { resetRateLimiters } from "@/lib/rate-limit";

export type MockAuthResult = { userId: string | null };

export const mockAuth = mock(async (): Promise<MockAuthResult> => ({ userId: null }));
export const mockCurrentUser = mock(async (): Promise<any> => null);
export const mockRevalidatePath = mock((_path: string) => {});
export const mockS3Send = mock(async (_command: any): Promise<any> => ({}));
export const mockGetSignedUrl = mock(
  async (_client: any, _command: any, _opts?: any): Promise<string> =>
    "https://signed.example.com/upload"
);

// Mutable prisma proxy so unit tests can attach per-method mocks and
// integration tests can swap in an in-memory relational store.
const prismaState: Record<string, any> = {
  user: {},
  post: {},
  comment: {},
  like: {},
  repost: {},
  bookmark: {},
  follows: {},
  notification: {},
  $transaction: async (arg: any) => {
    if (typeof arg === "function") {
      return arg(prismaProxy);
    }
    if (Array.isArray(arg)) {
      return Promise.all(arg);
    }
    return [];
  },
};

export const prismaProxy: any = new Proxy(prismaState, {
  get(target, prop: string) {
    return target[prop];
  },
});

export function setPrismaMock(next: Record<string, any>) {
  for (const key of Object.keys(next)) {
    prismaState[key] = next[key];
  }
}

export function createDefaultPrismaUnitMock() {
  return {
    user: {
      findUnique: mock(async (..._args: any[]): Promise<any> => null),
      findMany: mock(async (..._args: any[]): Promise<any> => []),
      create: mock(async (args: any): Promise<any> => ({ id: "user_1", ...args.data })),
      update: mock(async (args: any): Promise<any> => ({ id: "user_1", ...args.data })),
    },
    post: {
      findUnique: mock(async (..._args: any[]): Promise<any> => null),
      findMany: mock(async (..._args: any[]): Promise<any> => []),
      create: mock(async (args: any): Promise<any> => ({ id: "post_1", ...args.data })),
      update: mock(async (args: any): Promise<any> => ({ id: "post_1", ...args.data })),
      delete: mock(async (..._args: any[]): Promise<any> => ({ id: "post_1" })),
    },
    comment: {
      findUnique: mock(async (..._args: any[]): Promise<any> => null),
      create: mock(async (args: any): Promise<any> => ({ id: "comment_1", ...args.data })),
      delete: mock(async (..._args: any[]): Promise<any> => ({ id: "comment_1" })),
    },
    like: {
      findUnique: mock(async (..._args: any[]): Promise<any> => null),
      create: mock(async (args: any): Promise<any> => ({ id: "like_1", ...args.data })),
      delete: mock(async (..._args: any[]): Promise<any> => ({ id: "like_1" })),
    },
    repost: {
      findUnique: mock(async (..._args: any[]): Promise<any> => null),
      create: mock(async (args: any): Promise<any> => ({ id: "repost_1", ...args.data })),
      delete: mock(async (..._args: any[]): Promise<any> => ({ id: "repost_1" })),
    },
    bookmark: {
      findUnique: mock(async (..._args: any[]): Promise<any> => null),
      create: mock(async (args: any): Promise<any> => ({ id: "bookmark_1", ...args.data })),
      delete: mock(async (..._args: any[]): Promise<any> => ({ id: "bookmark_1" })),
      deleteMany: mock(async (..._args: any[]): Promise<any> => ({ count: 0 })),
    },
    follows: {
      findUnique: mock(async (..._args: any[]): Promise<any> => null),
      create: mock(async (args: any): Promise<any> => args.data),
      delete: mock(async (..._args: any[]): Promise<any> => ({})),
    },
    notification: {
      findMany: mock(async (..._args: any[]): Promise<any> => []),
      create: mock(async (args: any): Promise<any> => ({ id: "notif_1", ...args.data })),
      updateMany: mock(async (..._args: any[]): Promise<any> => ({ count: 0 })),
    },
    $transaction: mock(async (arg: any): Promise<any> => {
      if (typeof arg === "function") {
        return arg(prismaProxy);
      }
      if (Array.isArray(arg)) {
        return Promise.all(arg);
      }
      return [];
    }),
  };
}

export function resetUnitMocks() {
  mockAuth.mockReset();
  mockAuth.mockImplementation(async () => ({ userId: null }));
  mockCurrentUser.mockReset();
  mockCurrentUser.mockImplementation(async () => null);
  mockRevalidatePath.mockReset();
  resetRateLimiters();
  const fresh = createDefaultPrismaUnitMock();
  setPrismaMock(fresh);
  return fresh;
}

mock.module("@clerk/nextjs/server", () => ({
  auth: mockAuth,
  currentUser: mockCurrentUser,
}));

mock.module("next/cache", () => ({
  revalidatePath: mockRevalidatePath,
}));

mock.module("@/lib/prisma", () => ({
  default: prismaProxy,
}));

mock.module("@aws-sdk/client-s3", () => ({
  S3Client: class MockS3Client {
    config: any;
    constructor(config: any) {
      this.config = config;
    }
    send = mockS3Send;
  },
  PutObjectCommand: class MockPutObjectCommand {
    input: any;
    constructor(input: any) {
      this.input = input;
    }
  },
  GetObjectCommand: class MockGetObjectCommand {
    input: any;
    constructor(input: any) {
      this.input = input;
    }
  },
  DeleteObjectCommand: class MockDeleteObjectCommand {
    input: any;
    constructor(input: any) {
      this.input = input;
    }
  },
}));

mock.module("@aws-sdk/s3-request-presigner", () => ({
  getSignedUrl: mockGetSignedUrl,
}));
