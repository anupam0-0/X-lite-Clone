import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSettingsPageData } from "@/actions/settings.action";
import { SettingsClient, type SettingsTab } from "@/components/SettingsClient";

export const dynamic = "force-dynamic";

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const [data, params] = await Promise.all([
    getSettingsPageData(),
    searchParams,
  ]);

  if (!data) {
    redirect("/");
  }

  return (
    <Suspense>
      <SettingsClient
        data={data}
        initialTab={(params.tab as SettingsTab | undefined) ?? "profile"}
      />
    </Suspense>
  );
}
