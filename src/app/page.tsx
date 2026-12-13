import { readCollection } from "@/lib/storage";
import { cleanArticleSummary } from "@/lib/utils";
import { getGithubContributions } from "@/lib/github";
import { OverviewClient } from "@/components/OverviewClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [
    site,
    articlesAll,
    projects,
    stacks,
    photos,
    inspirationsAll,
    travels,
    fitness,
    workspace,
  ] = await Promise.all([
    readCollection("site"),
    readCollection("articles"),
    readCollection("projects"),
    readCollection("stacks"),
    readCollection("photos"),
    readCollection("inspirations"),
    readCollection("travels"),
    readCollection("fitness"),
    readCollection("workspace"),
  ]);

  const publishedArticles = articlesAll
    .filter((a) => a.status === "published" && !a.isAdminOnly)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  // Slim payload: strip full Markdown content from homepage RSC props
  const latestArticles = publishedArticles.slice(0, 6).map((a) => ({
    id: a.id,
    title: a.title,
    summary: cleanArticleSummary(a.summary, a.content, 110),
    category: a.category,
    tags: a.tags,
    views: a.views,
    likes: a.likes,
    readTime: a.readTime,
    externalUrl: a.externalUrl,
    sourceType: a.sourceType,
    createdAt: a.createdAt,
  }));

  const publishedInspirations = inspirationsAll
    .filter((i) => i.status === "published")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const sortedProjects = [...projects].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
  const sortedPhotos = photos
    .filter((p) => p.mediaType !== "video")
    .sort((a, b) => b.date.localeCompare(a.date));
  const github = await getGithubContributions(site.githubUsername || "AiT0T");
  const fitnessKm = Math.round(
    fitness.reduce((sum, item) => sum + (item.distanceKm || 0), 0)
  );

  return (
    <OverviewClient
      articles={latestArticles}
      projects={sortedProjects.slice(0, 3)}
      stacks={stacks.slice(0, 6)}
      featuredGear={workspace.slice(0, 3)}
      featuredPhoto={sortedPhotos[0] || null}
      inspirations={publishedInspirations.slice(0, 2)}
      github={github}
      counts={{
        articles: publishedArticles.length,
        photos: sortedPhotos.length,
        travels: travels.filter((t) => !t.isAdminOnly).length,
        fitnessCount: fitness.filter((f) => !f.isAdminOnly).length,
        fitnessKm,
        workspace: workspace.length,
      }}
    />
  );
}
