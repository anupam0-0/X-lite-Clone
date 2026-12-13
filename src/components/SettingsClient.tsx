"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useClerk } from "@clerk/nextjs";
import { useTheme } from "next-themes";
import toast from "react-hot-toast";
import { format } from "date-fns";
import {
  AwardIcon,
  BarChart2Icon,
  BellIcon,
  BookOpenIcon,
  ChevronRightIcon,
  EyeIcon,
  HeartIcon,
  HelpCircleIcon,
  LockIcon,
  MessageCircleIcon,
  MonitorIcon,
  MoonIcon,
  Repeat2Icon,
  SearchIcon,
  SettingsIcon,
  ShieldIcon,
  SparklesIcon,
  SunIcon,
  UserCheckIcon,
  UserIcon,
} from "lucide-react";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { updateProfile } from "@/actions/profile.action";
import { getSettingsPageData } from "@/actions/settings.action";
import { cn, formatCompactNumber } from "@/lib/utils";

type SettingsData = NonNullable<Awaited<ReturnType<typeof getSettingsPageData>>>;

export type SettingsTab =
  | "profile"
  | "account"
  | "security"
  | "notifications"
  | "display"
  | "privacy"
  | "studio"
  | "analytics"
  | "inspiration";

interface NavItem {
  id: SettingsTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: "Account",
    items: [
      { id: "profile", label: "Profile", icon: UserIcon },
      { id: "account", label: "Account", icon: SettingsIcon },
      { id: "security", label: "Security", icon: LockIcon },
    ],
  },
  {
    title: "Preferences",
    items: [
      { id: "notifications", label: "Notifications", icon: BellIcon },
      { id: "display", label: "Display", icon: MonitorIcon },
      { id: "privacy", label: "Privacy", icon: ShieldIcon },
    ],
  },
  {
    title: "Creator Studio",
    items: [
      { id: "studio", label: "Creator Studio", icon: SparklesIcon, badge: "New" },
      { id: "analytics", label: "Analytics", icon: BarChart2Icon },
      { id: "inspiration", label: "Inspiration", icon: AwardIcon },
    ],
  },
];

const VALID_TABS = new Set<SettingsTab>(
  NAV_GROUPS.flatMap((g) => g.items.map((i) => i.id))
);

interface NotificationPrefs {
  mentions: boolean;
  replies: boolean;
  likes: boolean;
  reposts: boolean;
  follows: boolean;
  digest: "instant" | "hourly" | "daily" | "off";
}

interface PrivacyPrefs {
  allowDmsFromEveryone: boolean;
  discoverableByEmail: boolean;
  hideSensitiveMedia: boolean;
}

const DEFAULT_NOTIF_PREFS: NotificationPrefs = {
  mentions: true,
  replies: true,
  likes: true,
  reposts: true,
  follows: true,
  digest: "hourly",
};

const DEFAULT_PRIVACY_PREFS: PrivacyPrefs = {
  allowDmsFromEveryone: false,
  discoverableByEmail: true,
  hideSensitiveMedia: true,
};

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        checked ? "bg-foreground" : "bg-muted"
      )}
    >
      <span
        className={cn(
          "pointer-events-none block h-4 w-4 rounded-full bg-background shadow-sm transition-transform",
          checked ? "translate-x-4" : "translate-x-0.5"
        )}
      />
    </button>
  );
}

export function SettingsClient({
  data,
  initialTab = "profile",
}: {
  data: SettingsData;
  initialTab?: SettingsTab;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { openUserProfile, signOut } = useClerk();
  const { theme, setTheme } = useTheme();
  const [isPending, startTransition] = useTransition();

  const paramTab = searchParams.get("tab") as SettingsTab | null;
  const activeTab: SettingsTab =
    paramTab && VALID_TABS.has(paramTab) ? paramTab : initialTab;
  const [searchQuery, setSearchQuery] = useState("");
  const [showAcademyTips, setShowAcademyTips] = useState(false);

  // Profile form state
  const [name, setName] = useState(data.user.name ?? "");
  const [bio, setBio] = useState(data.user.bio ?? "");
  const [location, setLocation] = useState(data.user.location ?? "");
  const [website, setWebsite] = useState(data.user.website ?? "");

  // Local preference state
  const [notifPrefs, setNotifPrefs] =
    useState<NotificationPrefs>(DEFAULT_NOTIF_PREFS);
  const [privacyPrefs, setPrivacyPrefs] =
    useState<PrivacyPrefs>(DEFAULT_PRIVACY_PREFS);

  useEffect(() => {
    queueMicrotask(() => {
      try {
        const savedNotifs = localStorage.getItem("xlite:notif-prefs");
        if (savedNotifs) setNotifPrefs(JSON.parse(savedNotifs));
        const savedPrivacy = localStorage.getItem("xlite:privacy-prefs");
        if (savedPrivacy) setPrivacyPrefs(JSON.parse(savedPrivacy));
      } catch {
        // Ignore malformed localStorage
      }
    });
  }, []);

  const selectTab = (tab: SettingsTab) => {
    router.replace(`/settings?tab=${tab}`, { scroll: false });
  };

  const updateNotifPref = <K extends keyof NotificationPrefs>(
    key: K,
    value: NotificationPrefs[K]
  ) => {
    setNotifPrefs((prev) => {
      const next = { ...prev, [key]: value };
      try {
        localStorage.setItem("xlite:notif-prefs", JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
    toast.success("Notification preference saved");
  };

  const updatePrivacyPref = <K extends keyof PrivacyPrefs>(
    key: K,
    value: PrivacyPrefs[K]
  ) => {
    setPrivacyPrefs((prev) => {
      const next = { ...prev, [key]: value };
      try {
        localStorage.setItem("xlite:privacy-prefs", JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
    toast.success("Privacy preference saved");
  };

  const handleProfileSave = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      const formData = new FormData();
      formData.append("name", name.trim());
      formData.append("bio", bio.trim());
      formData.append("location", location.trim());
      formData.append("website", website.trim());

      const res = await updateProfile(formData);
      if (res?.success) {
        toast.success("Profile updated");
        router.refresh();
      } else {
        toast.error("Failed to update profile");
      }
    });
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter(
      (item) =>
        !normalizedQuery ||
        item.label.toLowerCase().includes(normalizedQuery) ||
        group.title.toLowerCase().includes(normalizedQuery)
    ),
  })).filter((g) => g.items.length > 0);

  const rewardsEligible =
    data.analytics.totalViews >= 5000 && data.user._count.followers >= 10;
  const subscriptionsEligible =
    data.user._count.followers >= 25 && data.user._count.posts >= 10;

  return (
    <div className="-my-6 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row min-h-[calc(100vh-4rem-1px)] bg-background">
        {/* Left Sidebar */}
        <aside className="w-full md:w-72 shrink-0 border-b md:border-b-0 md:border-r border-border/60 bg-card/40 flex flex-col justify-between">
          <div className="p-4 space-y-4">
            <div className="px-1">
              <h1 className="text-base font-semibold tracking-tight">
                Settings
              </h1>
            </div>

            <div className="relative">
              <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search settings"
                className="h-8 pl-8 rounded-xl bg-background/70 border-border/60 text-xs"
              />
            </div>

            <nav aria-label="Settings sections" className="space-y-4">
              {filteredGroups.map((group, groupIdx) => (
                <div
                  key={group.title}
                  className={cn(
                    "space-y-1",
                    groupIdx > 0 && "pt-3 border-t border-dotted border-border/60"
                  )}
                >
                  <p className="px-2.5 text-[11px] font-medium text-muted-foreground">
                    {group.title}
                  </p>
                  <div className="space-y-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeTab === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => selectTab(item.id)}
                          className={cn(
                            "relative flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer",
                            isActive
                              ? "bg-secondary/80 text-foreground"
                              : "text-muted-foreground hover:bg-secondary/40 hover:text-foreground"
                          )}
                        >
                          <span className="flex items-center gap-2.5">
                            {isActive && (
                              <span
                                className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-full bg-foreground"
                                aria-hidden="true"
                              />
                            )}
                            <Icon className="h-3.5 w-3.5 shrink-0" />
                            <span>{item.label}</span>
                          </span>
                          {item.badge && (
                            <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-medium text-primary">
                              {item.badge}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>
          </div>
        </aside>

        {/* Right Content Pane */}
        <section className="flex-1 min-w-0 p-6 sm:p-8">
          {activeTab === "profile" && (
            <form onSubmit={handleProfileSave} className="space-y-6">
              <div className="pb-4 border-b border-dotted border-border/60">
                <h2 className="text-base font-semibold">Profile</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Customize how your public profile appears across X-lite.
                </p>
              </div>

              <div className="flex items-center gap-4 pb-5 border-b border-dotted border-border/60">
                <Avatar className="h-14 w-14 rounded-2xl">
                  <AvatarImage
                    src={data.user.image ?? "/avatar.png"}
                    alt={data.user.name ?? data.user.username}
                  />
                </Avatar>
                <div className="space-y-1">
                  <p className="text-xs font-medium">Profile photo</p>
                  <button
                    type="button"
                    onClick={() => openUserProfile()}
                    className="text-xs font-medium text-sky-400 hover:text-sky-300 transition-colors cursor-pointer"
                  >
                    Change photo in Clerk
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="settings-name" className="text-xs">
                    Display name
                  </Label>
                  <Input
                    id="settings-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="h-9 rounded-xl bg-background/60 border-border/60 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="settings-location" className="text-xs">
                    Location
                  </Label>
                  <Input
                    id="settings-location"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="San Francisco, CA"
                    className="h-9 rounded-xl bg-background/60 border-border/60 text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="settings-bio" className="text-xs">
                  Bio
                </Label>
                <Textarea
                  id="settings-bio"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tell people a bit about yourself..."
                  rows={3}
                  className="rounded-xl bg-background/60 border-border/60 text-xs resize-none"
                />
              </div>

              <div className="space-y-1.5 pb-5 border-b border-dotted border-border/60">
                <Label htmlFor="settings-website" className="text-xs">
                  Website
                </Label>
                <Input
                  id="settings-website"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://example.com"
                  className="h-9 rounded-xl bg-background/60 border-border/60 text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="rounded-xl text-xs"
                  onClick={() => {
                    setName(data.user.name ?? "");
                    setBio(data.user.bio ?? "");
                    setLocation(data.user.location ?? "");
                    setWebsite(data.user.website ?? "");
                  }}
                >
                  Reset
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isPending}
                  className="rounded-xl text-xs px-4"
                >
                  {isPending ? "Saving..." : "Save changes"}
                </Button>
              </div>
            </form>
          )}

          {activeTab === "account" && (
            <div className="space-y-6">
              <div className="pb-4 border-b border-dotted border-border/60">
                <h2 className="text-base font-semibold">Account</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Manage your account details and connected login providers.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-5 border-b border-dotted border-border/60">
                <div className="space-y-1.5">
                  <Label className="text-xs">Username</Label>
                  <Input
                    value={`@${data.user.username}`}
                    readOnly
                    className="h-9 rounded-xl bg-background/40 border-border/60 text-xs text-muted-foreground"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Email</Label>
                  <Input
                    value={data.user.email}
                    readOnly
                    className="h-9 rounded-xl bg-background/40 border-border/60 text-xs text-muted-foreground"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Member since</Label>
                  <Input
                    value={format(new Date(data.user.createdAt), "MMMM d, yyyy")}
                    readOnly
                    className="h-9 rounded-xl bg-background/40 border-border/60 text-xs text-muted-foreground"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Network</Label>
                  <Input
                    value={`${data.user._count.followers} followers · ${data.user._count.following} following`}
                    readOnly
                    className="h-9 rounded-xl bg-background/40 border-border/60 text-xs text-muted-foreground"
                  />
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-medium">
                    Email, password & connected accounts
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Update your login credentials or link social providers via Clerk.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => openUserProfile()}
                  className="rounded-xl text-xs shrink-0"
                >
                  Open account portal
                </Button>
              </div>
            </div>
          )}

          {activeTab === "security" && (
            <div className="space-y-6">
              <div className="pb-4 border-b border-dotted border-border/60">
                <h2 className="text-base font-semibold">Security</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Protect your account with two-factor authentication and active session controls.
                </p>
              </div>

              <div className="space-y-4 pb-5 border-b border-dotted border-border/60">
                <div className="flex items-center justify-between gap-4 rounded-xl border border-border/60 bg-background/40 p-4">
                  <div>
                    <p className="text-xs font-medium">Password & 2FA</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Configure authenticator apps, passkeys, or change your password.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openUserProfile()}
                    className="rounded-xl text-xs shrink-0"
                  >
                    Manage security
                  </Button>
                </div>

                <div className="flex items-center justify-between gap-4 rounded-xl border border-border/60 bg-background/40 p-4">
                  <div>
                    <p className="text-xs font-medium">Active sessions</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Review devices currently signed into your account.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openUserProfile()}
                    className="rounded-xl text-xs shrink-0"
                  >
                    View devices
                  </Button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-destructive">
                    Sign out of this device
                  </p>
                  <p className="text-xs text-muted-foreground">
                    You can sign back in anytime with your email or social login.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => signOut({ redirectUrl: "/" })}
                  className="rounded-xl text-xs shrink-0"
                >
                  Sign out
                </Button>
              </div>
            </div>
          )}

          {activeTab === "notifications" && (
            <div className="space-y-6">
              <div className="pb-4 border-b border-dotted border-border/60">
                <h2 className="text-base font-semibold">Notifications</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Manage when and how you receive activity notifications.
                </p>
              </div>

              <div className="space-y-4 pb-5 border-b border-dotted border-border/60">
                {[
                  {
                    key: "mentions" as const,
                    title: "Mentions",
                    desc: "Notify when someone mentions your @username",
                  },
                  {
                    key: "replies" as const,
                    title: "Replies",
                    desc: "Notify when someone comments on your posts",
                  },
                  {
                    key: "likes" as const,
                    title: "Likes",
                    desc: "Notify when someone likes your post",
                  },
                  {
                    key: "reposts" as const,
                    title: "Reposts",
                    desc: "Notify when someone reposts your content",
                  },
                  {
                    key: "follows" as const,
                    title: "New followers",
                    desc: "Notify when someone starts following you",
                  },
                ].map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs font-medium">{item.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.desc}
                      </p>
                    </div>
                    <ToggleSwitch
                      checked={notifPrefs[item.key]}
                      onChange={(val) => updateNotifPref(item.key, val)}
                      label={item.title}
                    />
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium">Email digest</p>
                <p className="text-xs text-muted-foreground">
                  Choose how frequently unread notifications are bundled into an email.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {(
                    [
                      { id: "instant", label: "Instant" },
                      { id: "hourly", label: "Hourly digest" },
                      { id: "daily", label: "Daily summary" },
                      { id: "off", label: "Off" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateNotifPref("digest", opt.id)}
                      className={cn(
                        "rounded-xl px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer",
                        notifPrefs.digest === opt.id
                          ? "bg-foreground text-background border-foreground"
                          : "bg-background/40 text-muted-foreground border-border/60 hover:text-foreground"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === "display" && (
            <div className="space-y-6">
              <div className="pb-4 border-b border-dotted border-border/60">
                <h2 className="text-base font-semibold">
                  Display & Appearance
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Customize your theme across X-lite.
                </p>
              </div>

              <div className="space-y-3">
                <p className="text-xs font-medium">Theme</p>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { id: "dark", label: "Dark", icon: MoonIcon },
                    { id: "light", label: "Light", icon: SunIcon },
                    { id: "system", label: "System", icon: MonitorIcon },
                  ].map((opt) => {
                    const Icon = opt.icon;
                    const selected = theme === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setTheme(opt.id);
                          toast.success(`Theme set to ${opt.label}`);
                        }}
                        className={cn(
                          "flex flex-col items-center gap-2 rounded-2xl border p-4 text-xs font-medium transition-colors cursor-pointer",
                          selected
                            ? "border-foreground bg-secondary/70 text-foreground"
                            : "border-border/60 bg-background/40 text-muted-foreground hover:text-foreground"
                        )}
                      >
                        <Icon className="h-4 w-4" />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === "privacy" && (
            <div className="space-y-6">
              <div className="pb-4 border-b border-dotted border-border/60">
                <h2 className="text-base font-semibold">Privacy & Safety</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Control who can interact with you and what you see in your feed.
                </p>
              </div>

              <div className="space-y-4">
                {[
                  {
                    key: "allowDmsFromEveryone" as const,
                    title: "Allow message requests from everyone",
                    desc: "Let accounts you don't follow send you direct message requests.",
                  },
                  {
                    key: "discoverableByEmail" as const,
                    title: "Discoverable by email",
                    desc: "Allow people who have your email address to find your profile.",
                  },
                  {
                    key: "hideSensitiveMedia" as const,
                    title: "Hide sensitive media warnings",
                    desc: "Show a warning before displaying potentially sensitive media.",
                  },
                ].map((item) => (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-4 pb-4 border-b border-dotted border-border/60 last:border-b-0 last:pb-0"
                  >
                    <div>
                      <p className="text-xs font-medium">{item.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.desc}
                      </p>
                    </div>
                    <ToggleSwitch
                      checked={privacyPrefs[item.key]}
                      onChange={(val) => updatePrivacyPref(item.key, val)}
                      label={item.title}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "studio" && (
            <div className="space-y-6">
              <div className="pb-4 border-b border-dotted border-border/60">
                <h2 className="text-base font-semibold">Creator Studio</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Programs, analytics, and tools to grow your audience on X-lite.
                </p>
              </div>

              {/* Programs */}
              <div className="space-y-2 pb-5 border-b border-dotted border-border/60">
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  Programs
                </p>
                <div className="divide-y divide-border/50 rounded-2xl border border-border/60 bg-background/40 overflow-hidden">
                  <div className="flex items-center justify-between gap-4 p-3.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <AwardIcon className="h-4 w-4 text-muted-foreground shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-medium">
                          Original Content Rewards
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Earn from your posts ·{" "}
                          {formatCompactNumber(data.analytics.totalViews)} / 5K
                          views
                        </p>
                      </div>
                    </div>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[11px] font-medium shrink-0",
                        rewardsEligible
                          ? "bg-emerald-500/15 text-emerald-400"
                          : "bg-secondary text-muted-foreground"
                      )}
                    >
                      {rewardsEligible ? "Eligible" : "Ineligible"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-4 p-3.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <UserCheckIcon className="h-4 w-4 text-muted-foreground shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-medium">Subscriptions</p>
                        <p className="text-[11px] text-muted-foreground">
                          {data.user._count.followers} / 25 followers ·{" "}
                          {data.user._count.posts} / 10 posts
                        </p>
                      </div>
                    </div>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[11px] font-medium shrink-0",
                        subscriptionsEligible
                          ? "bg-emerald-500/15 text-emerald-400"
                          : "bg-secondary text-muted-foreground"
                      )}
                    >
                      {subscriptionsEligible ? "Eligible" : "Ineligible"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Tools */}
              <div className="space-y-2 pb-5 border-b border-dotted border-border/60">
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  Tools
                </p>
                <div className="divide-y divide-border/50 rounded-2xl border border-border/60 bg-background/40 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => selectTab("analytics")}
                    className="flex w-full items-center justify-between gap-4 p-3.5 text-left hover:bg-secondary/40 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <BarChart2Icon className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs font-medium">Analytics</p>
                        <p className="text-[11px] text-muted-foreground">
                          Impressions, engagement rate, and top posts
                        </p>
                      </div>
                    </div>
                    <ChevronRightIcon className="h-4 w-4 text-muted-foreground" />
                  </button>

                  <button
                    type="button"
                    onClick={() => selectTab("inspiration")}
                    className="flex w-full items-center justify-between gap-4 p-3.5 text-left hover:bg-secondary/40 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <SparklesIcon className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs font-medium">Inspiration</p>
                        <p className="text-[11px] text-muted-foreground">
                          Top posts by engagement across X-lite
                        </p>
                      </div>
                    </div>
                    <ChevronRightIcon className="h-4 w-4 text-muted-foreground" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowAcademyTips((p) => !p)}
                    className="flex w-full items-center justify-between gap-4 p-3.5 text-left hover:bg-secondary/40 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <BookOpenIcon className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs font-medium">Creator Academy</p>
                        <p className="text-[11px] text-muted-foreground">
                          Tips and guides for creators
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-[10px] font-medium text-sky-400">
                        New
                      </span>
                      <ChevronRightIcon
                        className={cn(
                          "h-4 w-4 text-muted-foreground transition-transform",
                          showAcademyTips && "rotate-90"
                        )}
                      />
                    </div>
                  </button>

                  {showAcademyTips && (
                    <div className="p-3.5 bg-background/60 text-xs text-muted-foreground space-y-1.5">
                      <p className="font-medium text-foreground">
                        Quick growth tips:
                      </p>
                      <ul className="list-disc pl-4 space-y-1 text-[11px]">
                        <li>
                          Posts with high-contrast images receive higher dwell
                          time in the masonry feed.
                        </li>
                        <li>
                          Reply early to comments to boost conversation signals
                          and repeat visits.
                        </li>
                        <li>
                          Keep your bio and website updated so hover cards convert
                          readers into followers.
                        </li>
                      </ul>
                    </div>
                  )}
                </div>
              </div>

              {/* Support */}
              <div className="space-y-2">
                <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  Support
                </p>
                <div className="rounded-2xl border border-border/60 bg-background/40 p-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <HelpCircleIcon className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-xs font-medium">Creator Support</p>
                      <p className="text-[11px] text-muted-foreground">
                        Questions about monetization or analytics?
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/explore"
                    className="text-xs font-medium text-sky-400 hover:text-sky-300"
                  >
                    Explore feed
                  </Link>
                </div>
              </div>
            </div>
          )}

          {activeTab === "analytics" && (
            <div className="space-y-6">
              <div className="pb-4 border-b border-dotted border-border/60">
                <h2 className="text-base font-semibold">Analytics</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Real-time performance across your {data.user._count.posts}{" "}
                  posts.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  {
                    label: "Impressions",
                    value: formatCompactNumber(data.analytics.totalViews),
                    icon: EyeIcon,
                  },
                  {
                    label: "Engagements",
                    value: formatCompactNumber(data.analytics.totalEngagements),
                    icon: HeartIcon,
                  },
                  {
                    label: "Eng. Rate",
                    value: `${data.analytics.engagementRate}%`,
                    icon: BarChart2Icon,
                  },
                  {
                    label: "Followers",
                    value: formatCompactNumber(data.user._count.followers),
                    icon: UserCheckIcon,
                  },
                ].map((stat) => {
                  const Icon = stat.icon;
                  return (
                    <div
                      key={stat.label}
                      className="rounded-2xl border border-border/60 bg-background/40 p-3.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-muted-foreground">
                        <span className="text-[11px]">{stat.label}</span>
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                      <p className="text-lg font-semibold tabular-nums">
                        {stat.value}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-4 gap-2 rounded-2xl border border-border/60 bg-background/40 p-3.5 text-center">
                <div>
                  <p className="text-xs font-semibold tabular-nums">
                    {formatCompactNumber(data.analytics.totalLikes)}
                  </p>
                  <p className="text-[11px] text-muted-foreground">Likes</p>
                </div>
                <div>
                  <p className="text-xs font-semibold tabular-nums">
                    {formatCompactNumber(data.analytics.totalComments)}
                  </p>
                  <p className="text-[11px] text-muted-foreground">Replies</p>
                </div>
                <div>
                  <p className="text-xs font-semibold tabular-nums">
                    {formatCompactNumber(data.analytics.totalReposts)}
                  </p>
                  <p className="text-[11px] text-muted-foreground">Reposts</p>
                </div>
                <div>
                  <p className="text-xs font-semibold tabular-nums">
                    {formatCompactNumber(data.analytics.totalBookmarks)}
                  </p>
                  <p className="text-[11px] text-muted-foreground">Bookmarks</p>
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-medium">Your top posts</p>
                {data.analytics.topPosts.length > 0 ? (
                  <div className="divide-y divide-border/50 rounded-2xl border border-border/60 bg-background/40 overflow-hidden">
                    {data.analytics.topPosts.map((post) => (
                      <Link
                        key={post.id}
                        href={`/post/${post.id}`}
                        className="flex items-center justify-between gap-4 p-3.5 hover:bg-secondary/40 transition-colors"
                      >
                        <p className="text-xs truncate min-w-0 flex-1">
                          {post.content || "Image post"}
                        </p>
                        <div className="flex items-center gap-3 text-[11px] text-muted-foreground shrink-0 tabular-nums">
                          <span className="flex items-center gap-1">
                            <EyeIcon className="h-3 w-3" />
                            {formatCompactNumber(post.views)}
                          </span>
                          <span className="flex items-center gap-1">
                            <HeartIcon className="h-3 w-3" />
                            {formatCompactNumber(post._count.likes)}
                          </span>
                          <span className="flex items-center gap-1">
                            <MessageCircleIcon className="h-3 w-3" />
                            {formatCompactNumber(post._count.comments)}
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground rounded-2xl border border-border/60 bg-background/40 p-4 text-center">
                    Publish your first post to see analytics here.
                  </p>
                )}
              </div>
            </div>
          )}

          {activeTab === "inspiration" && (
            <div className="space-y-6">
              <div className="pb-4 border-b border-dotted border-border/60">
                <h2 className="text-base font-semibold">Inspiration</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Top posts by engagement across X-lite.
                </p>
              </div>

              <div className="divide-y divide-border/50 rounded-2xl border border-border/60 bg-background/40 overflow-hidden">
                {data.inspirationPosts.map((post) => (
                  <Link
                    key={post.id}
                    href={`/post/${post.id}`}
                    className="flex items-start justify-between gap-4 p-4 hover:bg-secondary/40 transition-colors"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <Avatar className="h-8 w-8 shrink-0">
                        <AvatarImage
                          src={post.author.image ?? "/avatar.png"}
                          alt={post.author.name ?? post.author.username}
                        />
                      </Avatar>
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-1.5 text-xs">
                          <span className="font-semibold truncate">
                            {post.author.name || post.author.username}
                          </span>
                          <span className="text-muted-foreground truncate">
                            @{post.author.username}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-2">
                          {post.content || "Image post"}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-muted-foreground shrink-0 tabular-nums pt-0.5">
                      <span className="flex items-center gap-1">
                        <EyeIcon className="h-3 w-3" />
                        {formatCompactNumber(post.views)}
                      </span>
                      <span className="flex items-center gap-1">
                        <HeartIcon className="h-3 w-3" />
                        {formatCompactNumber(post._count.likes)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Repeat2Icon className="h-3 w-3" />
                        {formatCompactNumber(post._count.reposts)}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
