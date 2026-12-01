import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowLeftIcon } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-[70vh] grid place-items-center px-4">
      <div className="w-full max-w-sm rounded-2xl bg-card/70 p-8 text-center space-y-5">
        <p className="text-6xl font-semibold tracking-tight font-mono tabular-nums text-muted-foreground">
          404
        </p>

        <div className="space-y-1.5">
          <h1 className="text-lg font-semibold tracking-tight">
            User not found
          </h1>
          <p className="text-sm text-muted-foreground">
            This account doesn&apos;t exist or may have changed handles.
          </p>
        </div>

        <Button className="rounded-full px-5" size="sm" asChild>
          <Link href="/">
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            Back to Home
          </Link>
        </Button>
      </div>
    </div>
  );
}
