import { readCollection } from "@/lib/storage";
import { InspirationsClient } from "@/components/InspirationsClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "灵感短波",
};

export default async function InspirationsPage() {
  const items = (await readCollection("inspirations"))
    .filter((i) => i.status === "published")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return <InspirationsClient initialItems={items} />;
}
