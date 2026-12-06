import { Suspense } from "react";
import { readCollection } from "@/lib/storage";
import { LifeClient } from "@/components/LifeClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "生活空间",
};

export default async function LifePage() {
  const [photos, travels, fitness, workspace, timeline] = await Promise.all([
    readCollection("photos"),
    readCollection("travels"),
    readCollection("fitness"),
    readCollection("workspace"),
    readCollection("timeline"),
  ]);

  photos.sort((a, b) => b.date.localeCompare(a.date));
  travels.sort((a, b) => b.date.localeCompare(a.date));
  fitness.sort((a, b) => b.date.localeCompare(a.date));
  timeline.sort((a, b) =>
    b.year !== a.year
      ? b.year - a.year
      : b.month !== a.month
      ? b.month - a.month
      : (b.day || 0) - (a.day || 0)
  );

  return (
    <Suspense fallback={<div className="text-xs text-[var(--muted)]">加载生活空间...</div>}>
      <LifeClient
        photos={photos}
        travels={travels}
        fitness={fitness}
        workspace={workspace}
        timeline={timeline}
      />
    </Suspense>
  );
}
