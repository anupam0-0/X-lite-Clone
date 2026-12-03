"use client";

import {
  getNotifications,
  markNotificationsAsRead,
} from "@/actions/notification.action";
import { NotificationsSkeleton } from "@/components/NotificationSkeleton";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import { cn, formatCompactTime } from "@/lib/utils";
import {
  BellIcon,
  HeartIcon,
  MessageCircleIcon,
  Repeat2Icon,
  UserPlusIcon,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

type Notifications = Awaited<ReturnType<typeof getNotifications>>;
type Notification = Notifications[number];
type FilterType = "ALL" | "LIKE" | "COMMENT" | "REPOST" | "FOLLOW";

const FILTERS: { value: FilterType; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "LIKE", label: "Likes" },
  { value: "COMMENT", label: "Replies" },
  { value: "REPOST", label: "Reposts" },
  { value: "FOLLOW", label: "Follows" },
];

const getNotificationIcon = (type: string) => {
  switch (type) {
    case "LIKE":
      return <HeartIcon className="h-3.5 w-3.5 text-rose-500 fill-rose-500" />;
    case "COMMENT":
      return <MessageCircleIcon className="h-3.5 w-3.5 text-sky-500" />;
    case "REPOST":
      return <Repeat2Icon className="h-3.5 w-3.5 text-emerald-500" />;
    case "FOLLOW":
      return <UserPlusIcon className="h-3.5 w-3.5 text-emerald-500" />;
    default:
      return null;
  }
};

function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<FilterType>("ALL");

  useEffect(() => {
    const fetchNotifications = async () => {
      setIsLoading(true);
      try {
        const data = await getNotifications();
        setNotifications(data);

        const unreadIds = data.filter((n) => !n.read).map((n) => n.id);
        if (unreadIds.length > 0) await markNotificationsAsRead(unreadIds);
      } catch {
        toast.error("Failed to fetch notifications");
      } finally {
        setIsLoading(false);
      }
    };

    fetchNotifications();
  }, []);

  if (isLoading) return <NotificationsSkeleton />;

  const unreadCount = notifications.filter((n) => !n.read).length;
  const filteredNotifications =
    filter === "ALL"
      ? notifications
      : notifications.filter((n) => n.type === filter);

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className="rounded-2xl bg-card/70 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <h1 className="text-base font-semibold tracking-tight">
              Notifications
            </h1>
            {unreadCount > 0 && (
              <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-medium tabular-nums">
                {unreadCount} new
              </span>
            )}
          </div>

          <div className="flex items-center gap-1" role="tablist">
            {FILTERS.map((item) => (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={filter === item.value}
                onClick={() => setFilter(item.value)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-medium transition-colors duration-150",
                  filter === item.value
                    ? "bg-secondary text-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {filteredNotifications.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <BellIcon className="h-6 w-6 mx-auto text-muted-foreground/60 mb-2" />
            <p className="text-sm font-medium">No notifications</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {filter === "ALL"
                ? "Activity on your posts and profile will appear here."
                : "Nothing in this category yet."}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border/50">
            {filteredNotifications.map((notification) => (
              <div
                key={notification.id}
                className="flex items-start gap-3.5 p-4 transition-colors duration-150 hover:bg-muted/25"
              >
                <Link
                  href={`/profile/${notification.creator.username}`}
                  className="shrink-0 mt-0.5"
                >
                  <Avatar className="h-9 w-9 border">
                    <AvatarImage
                      src={notification.creator.image ?? "/avatar.png"}
                    />
                  </Avatar>
                </Link>

                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0 text-sm">
                      <span className="shrink-0">
                        {getNotificationIcon(notification.type)}
                      </span>
                      <p className="truncate">
                        <Link
                          href={`/profile/${notification.creator.username}`}
                          className="font-semibold hover:underline"
                        >
                          {notification.creator.name ??
                            notification.creator.username}
                        </Link>{" "}
                        <span className="text-muted-foreground">
                          {notification.type === "FOLLOW"
                            ? "started following you"
                            : notification.type === "LIKE"
                              ? "liked your post"
                              : notification.type === "REPOST"
                                ? "reposted your post"
                                : "replied to your post"}
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {!notification.read && (
                        <span
                          className="h-2 w-2 rounded-full bg-primary"
                          aria-label="Unread"
                        />
                      )}
                      <time
                        dateTime={new Date(notification.createdAt).toISOString()}
                        title={new Date(notification.createdAt).toLocaleString()}
                        className="text-xs text-muted-foreground whitespace-nowrap tabular-nums"
                      >
                        {formatCompactTime(notification.createdAt)}
                      </time>
                    </div>
                  </div>

                  {notification.post &&
                    (notification.type === "LIKE" ||
                      notification.type === "COMMENT" ||
                      notification.type === "REPOST") && (
                      <div className="space-y-2 pt-0.5">
                        <div className="rounded-xl border bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
                          {notification.post.content && (
                            <p className="line-clamp-2">
                              {notification.post.content}
                            </p>
                          )}
                          {notification.post.image && (
                            <img
                              src={notification.post.image}
                              alt="Post content"
                              className="mt-2 rounded-lg max-h-36 w-auto max-w-full object-contain border bg-muted/20"
                            />
                          )}
                        </div>

                        {notification.type === "COMMENT" &&
                          notification.comment && (
                            <div className="rounded-xl bg-secondary/50 px-3 py-2 text-sm">
                              {notification.comment.content}
                            </div>
                          )}
                      </div>
                    )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default NotificationsPage;
