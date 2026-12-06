import { readCollection } from "@/lib/storage";
import { CraftClient } from "@/components/CraftClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "作品与实验",
};

export default async function CraftPage() {
  const [projects, stacks] = await Promise.all([
    readCollection("projects"),
    readCollection("stacks"),
  ]);
  projects.sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return <CraftClient projects={projects} stacks={stacks} />;
}
