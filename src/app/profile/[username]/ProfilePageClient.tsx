"use client";

import {
  getProfileByUsername,
  getUserPosts,
  updateProfile,
} from "@/actions/profile.action";
import { toggleFollow } from "@/actions/user.action";
import PostCard from "@/components/PostCard";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { SignInButton, useUser } from "@clerk/nextjs";
import { format } from "date-fns";
import {
  BookmarkIcon,
  CalendarIcon,
  CameraIcon,
  EditIcon,
  FileTextIcon,
  HeartIcon,
  LinkIcon,
  Loader2Icon,
  MapPinIcon,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";

type User = Awaited<ReturnType<typeof getProfileByUsername>>;
type Posts = Awaited<ReturnType<typeof getUserPosts>>;

interface ProfilePageClientProps {
  user: NonNullable<User>;
  posts: Posts;
  likedPosts: Posts;
  bookmarkedPosts: Posts;
  isFollowing: boolean;
  currentDbUserId: string | null;
}

function ProfilePageClient({
  isFollowing: initialIsFollowing,
  likedPosts,
  bookmarkedPosts,
  posts,
  user,
  currentDbUserId,
}: ProfilePageClientProps) {
  const { user: currentUser } = useUser();
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [isFollowing, setIsFollowing] = useState(initialIsFollowing);
  const [isUpdatingFollow, setIsUpdatingFollow] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState(user.image ?? "/avatar.png");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (avatarPreviewUrl) URL.revokeObjectURL(avatarPreviewUrl);
    };
  }, [avatarPreviewUrl]);

  const [editForm, setEditForm] = useState({
    name: user.name || "",
    bio: user.bio || "",
    location: user.location || "",
    website: user.website || "",
  });

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
      toast.error("Please select a JPEG, PNG, WebP, or GIF image");
      e.target.value = "";
      return;
    }
    if (file.size <= 0 || file.size > 5 * 1024 * 1024) {
      toast.error("Image must be under 5 MB");
      e.target.value = "";
      return;
    }
    if (avatarPreviewUrl) URL.revokeObjectURL(avatarPreviewUrl);
    setAvatarFile(file);
    setAvatarPreviewUrl(URL.createObjectURL(file));
  };

  const handleEditSubmit = async () => {
    if (isSavingProfile) return;
    setIsSavingProfile(true);
    try {
      let uploadedImageUrl: string | null = null;
      if (avatarFile) {
        const presignRes = await fetch("/api/upload/presign", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            filename: avatarFile.name,
            contentType: avatarFile.type,
            sizeBytes: avatarFile.size,
            folder: "avatars",
          }),
        });
        const presignData = await presignRes.json();
        if (!presignRes.ok) {
          throw new Error(presignData?.error || "Failed to prepare avatar upload");
        }
        const putRes = await fetch(presignData.uploadUrl, {
          method: "PUT",
          headers: { "Content-Type": avatarFile.type },
          body: avatarFile,
        });
        if (!putRes.ok) {
          throw new Error("Failed to upload avatar");
        }
        uploadedImageUrl = presignData.publicUrl as string;
      }

      const formData = new FormData();
      Object.entries(editForm).forEach(([key, value]) => {
        formData.append(key, value);
      });
      if (uploadedImageUrl) {
        formData.append("image", uploadedImageUrl);
      }

      const result = await updateProfile(formData);
      if (result.success) {
        if (result.user?.image) {
          setAvatarUrl(result.user.image);
        }
        setAvatarFile(null);
        setAvatarPreviewUrl(null);
        setShowEditDialog(false);
        toast.success("Profile updated");
      } else {
        toast.error("Failed to update profile");
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update profile"
      );
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleFollow = async () => {
    if (!currentUser || isUpdatingFollow) return;

    try {
      setIsUpdatingFollow(true);
      await toggleFollow(user.id);
      setIsFollowing((prev) => !prev);
    } catch {
      toast.error("Failed to update follow status");
    } finally {
      setIsUpdatingFollow(false);
    }
  };

  const isOwnProfile =
    currentDbUserId === user.id ||
    currentUser?.username === user.username ||
    currentUser?.emailAddresses?.[0]?.emailAddress.split("@")[0] ===
      user.username;

  const formattedDate = format(new Date(user.createdAt), "MMMM yyyy");
  const websiteHref = user.website
    ? user.website.startsWith("http")
      ? user.website
      : `https://${user.website}`
    : null;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <section className="rounded-2xl bg-card/70 overflow-hidden">
        <div className="h-24 sm:h-32 bg-muted/40" />

        <div className="px-5 pb-5">
          <div className="flex items-end justify-between gap-4 -mt-10 sm:-mt-12 mb-4">
            <Avatar className="h-20 w-20 sm:h-24 sm:w-24 ring-4 ring-background border bg-background">
              <AvatarImage
                src={avatarUrl}
                alt={user.name ?? user.username}
              />
            </Avatar>

            <div className="pb-1">
              {!currentUser ? (
                <SignInButton mode="modal">
                  <Button size="sm" className="rounded-full px-5">
                    Follow
                  </Button>
                </SignInButton>
              ) : isOwnProfile ? (
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full px-4"
                  onClick={() => setShowEditDialog(true)}
                >
                  <EditIcon className="h-3.5 w-3.5" />
                  Edit profile
                </Button>
              ) : (
                <Button
                  size="sm"
                  className="rounded-full px-5"
                  onClick={handleFollow}
                  disabled={isUpdatingFollow}
                  variant={isFollowing ? "outline" : "default"}
                >
                  {isUpdatingFollow ? (
                    <Loader2Icon className="h-3.5 w-3.5 animate-spin" />
                  ) : isFollowing ? (
                    "Following"
                  ) : (
                    "Follow"
                  )}
                </Button>
              )}
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <h1 className="text-xl font-semibold tracking-tight">
                {user.name ?? user.username}
              </h1>
              <p className="text-sm text-muted-foreground">@{user.username}</p>
            </div>

            {user.bio && (
              <p className="text-sm leading-relaxed whitespace-pre-wrap">
                {user.bio}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
              {user.location && (
                <span className="flex items-center gap-1.5">
                  <MapPinIcon className="h-3.5 w-3.5" />
                  {user.location}
                </span>
              )}
              {websiteHref && (
                <a
                  href={websiteHref}
                  className="flex items-center gap-1.5 hover:text-foreground hover:underline transition-colors"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <LinkIcon className="h-3.5 w-3.5" />
                  {user.website}
                </a>
              )}
              <span className="flex items-center gap-1.5">
                <CalendarIcon className="h-3.5 w-3.5" />
                Joined {formattedDate}
              </span>
            </div>

            <div className="flex items-center gap-5 pt-1 text-sm">
              <div>
                <span className="font-semibold tabular-nums">
                  {user._count.following.toLocaleString()}
                </span>{" "}
                <span className="text-muted-foreground">Following</span>
              </div>
              <div>
                <span className="font-semibold tabular-nums">
                  {user._count.followers.toLocaleString()}
                </span>{" "}
                <span className="text-muted-foreground">Followers</span>
              </div>
              <div>
                <span className="font-semibold tabular-nums">
                  {user._count.posts.toLocaleString()}
                </span>{" "}
                <span className="text-muted-foreground">Posts</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Tabs defaultValue="posts" className="w-full">
        <TabsList className="w-full justify-start border-b rounded-none h-auto p-0 bg-transparent gap-2">
          <TabsTrigger
            value="posts"
            className="flex items-center gap-2 rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-2.5 text-sm font-medium"
          >
            <FileTextIcon className="h-4 w-4" />
            <span>Posts</span>
            <span className="text-xs text-muted-foreground tabular-nums">
              {posts.length}
            </span>
          </TabsTrigger>
          <TabsTrigger
            value="likes"
            className="flex items-center gap-2 rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-2.5 text-sm font-medium"
          >
            <HeartIcon className="h-4 w-4" />
            <span>Likes</span>
            <span className="text-xs text-muted-foreground tabular-nums">
              {likedPosts.length}
            </span>
          </TabsTrigger>
          {isOwnProfile && (
            <TabsTrigger
              value="bookmarks"
              className="flex items-center gap-2 rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-2.5 text-sm font-medium"
            >
              <BookmarkIcon className="h-4 w-4" />
              <span>Bookmarks</span>
              <span className="text-xs text-muted-foreground tabular-nums">
                {bookmarkedPosts.length}
              </span>
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="posts" className="mt-4 animate-enter-up">
          {posts.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 grid-flow-dense items-start">
              {posts.map((post, index) => (
                <PostCard
                  key={post.id}
                  post={post}
                  dbUserId={currentDbUserId}
                  priority={index < 4}
                  className={post.image ? "md:col-span-2" : undefined}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl bg-card/40 py-10 text-center text-sm text-muted-foreground">
              No posts yet
            </div>
          )}
        </TabsContent>

        <TabsContent value="likes" className="mt-4 animate-enter-up">
          {likedPosts.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 grid-flow-dense items-start">
              {likedPosts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  dbUserId={currentDbUserId}
                  className={post.image ? "md:col-span-2" : undefined}
                />
              ))}
            </div>
          ) : (
            <div className="rounded-2xl bg-card/40 py-10 text-center text-sm text-muted-foreground">
              No liked posts yet
            </div>
          )}
        </TabsContent>

        {isOwnProfile && (
          <TabsContent value="bookmarks" className="mt-4 animate-enter-up">
            {bookmarkedPosts.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 grid-flow-dense items-start">
                {bookmarkedPosts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    dbUserId={currentDbUserId}
                    className={post.image ? "md:col-span-2" : undefined}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl bg-card/40 py-10 text-center text-sm text-muted-foreground">
                No bookmarked posts yet
              </div>
            )}
          </TabsContent>
        )}
      </Tabs>

      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="sm:max-w-[460px] rounded-2xl">
          <DialogHeader>
            <DialogTitle>Edit profile</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="flex items-center gap-4">
              <Avatar className="h-16 w-16 border">
                <AvatarImage
                  src={avatarPreviewUrl ?? avatarUrl}
                  alt={user.name ?? user.username}
                />
              </Avatar>
              <div>
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleAvatarChange}
                  className="hidden"
                  disabled={isSavingProfile}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                  onClick={() => avatarInputRef.current?.click()}
                  disabled={isSavingProfile}
                >
                  <CameraIcon className="h-3.5 w-3.5" />
                  Change photo
                </Button>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-name">Name</Label>
              <Input
                id="edit-name"
                name="name"
                value={editForm.name}
                onChange={(e) =>
                  setEditForm({ ...editForm, name: e.target.value })
                }
                placeholder="Your name"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-bio">Bio</Label>
              <Textarea
                id="edit-bio"
                name="bio"
                value={editForm.bio}
                onChange={(e) =>
                  setEditForm({ ...editForm, bio: e.target.value })
                }
                className="min-h-[92px] resize-none"
                placeholder="Tell people about yourself"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-location">Location</Label>
              <Input
                id="edit-location"
                name="location"
                value={editForm.location}
                onChange={(e) =>
                  setEditForm({ ...editForm, location: e.target.value })
                }
                placeholder="City, Country"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-website">Website</Label>
              <Input
                id="edit-website"
                name="website"
                value={editForm.website}
                onChange={(e) =>
                  setEditForm({ ...editForm, website: e.target.value })
                }
                placeholder="https://example.com"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <DialogClose asChild>
              <Button variant="outline" className="rounded-full" size="sm">
                Cancel
              </Button>
            </DialogClose>
            <Button
              className="rounded-full"
              size="sm"
              onClick={handleEditSubmit}
              disabled={isSavingProfile}
            >
              {isSavingProfile ? (
                <>
                  <Loader2Icon className="h-3.5 w-3.5 animate-spin" />
                  Saving
                </>
              ) : (
                "Save changes"
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default ProfilePageClient;
