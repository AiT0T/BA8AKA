import { readCollection } from "@/lib/storage";
import { getGithubContributions } from "@/lib/github";
import { OverviewClient } from "@/components/OverviewClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [site, articlesAll, projects, photos, inspirationsAll, travels, fitness, workspace] =
    await Promise.all([
      readCollection("site"),
      readCollection("articles"),
      readCollection("projects"),
      readCollection("photos"),
      readCollection("inspirations"),
      readCollection("travels"),
      readCollection("fitness"),
      readCollection("workspace"),
    ]);

  const articles = articlesAll
    .filter((a) => a.status === "published")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const inspirations = inspirationsAll
    .filter((i) => i.status === "published")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const github = await getGithubContributions(site.githubUsername || "AiT0T");
  const fitnessKm = Math.round(
    fitness.reduce((sum, item) => sum + (item.distanceKm || 0), 0)
  );

  return (
    <OverviewClient
      articles={articles}
      projects={projects}
      photos={photos}
      inspirations={inspirations}
      github={github}
      counts={{
        articles: articles.length,
        photos: photos.length,
        travels: travels.length,
        fitnessCount: fitness.length,
        fitnessKm,
        workspace: workspace.length,
      }}
    />
  );
}
