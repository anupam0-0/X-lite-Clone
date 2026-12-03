import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon } from "lucide-react";
import { getPostById } from "@/actions/post.action";
import { getDbUserId } from "@/actions/user.action";
import PostCard from "@/components/PostCard";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const post = await getPostById(id);
  if (!post) return { title: "Post not found" };

  return {
    title: `${post.author.name ?? post.author.username} on X-lite`,
    description: post.content?.slice(0, 140) || "View post on X-lite",
  };
}

export default async function PostDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [post, dbUserId] = await Promise.all([
    getPostById(id),
    getDbUserId(),
  ]);

  if (!post) notFound();

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div className="flex items-center gap-3">
        <Link
          href="/"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          aria-label="Back to feed"
        >
          <ArrowLeftIcon className="h-4 w-4" />
        </Link>
        <h1 className="text-base font-semibold tracking-tight">Post</h1>
      </div>

      <PostCard post={post} dbUserId={dbUserId} defaultShowComments />
    </div>
  );
}
