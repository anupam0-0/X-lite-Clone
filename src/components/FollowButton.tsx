"use client";

import { useState } from "react";
import { Button } from "./ui/button";
import { Loader2Icon } from "lucide-react";
import toast from "react-hot-toast";
import { toggleFollow } from "@/actions/user.action";

function FollowButton({ userId }: { userId: string }) {
  const [isLoading, setIsLoading] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);

  const handleFollow = async () => {
    setIsLoading(true);
    try {
      const res = await toggleFollow(userId);
      if (res && !res.success) {
        toast.error(res.error || "Could not update follow");
        return;
      }
      setIsFollowing((prev) => !prev);
    } catch {
      toast.error("Error updating follow status");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Button
      size="sm"
      variant={isFollowing ? "outline" : "default"}
      onClick={handleFollow}
      disabled={isLoading}
      className="h-8 rounded-full px-3.5 text-xs font-medium shrink-0"
    >
      {isLoading ? (
        <Loader2Icon className="h-3.5 w-3.5 animate-spin" />
      ) : isFollowing ? (
        "Following"
      ) : (
        "Follow"
      )}
    </Button>
  );
}

export default FollowButton;
