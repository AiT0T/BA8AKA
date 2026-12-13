import { readCollection } from "@/lib/storage";
import { cleanArticleSummary } from "@/lib/utils";
import { ArticlesClient } from "@/components/ArticlesClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "文章",
};

export default async function ArticlesPage() {
  const articles = (await readCollection("articles"))
    .filter((a) => a.status === "published" && !a.isAdminOnly)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((a) => ({
      id: a.id,
      title: a.title,
      summary: cleanArticleSummary(a.summary, a.content, 150),
      category: a.category,
      tags: a.tags,
      cover: a.cover,
      externalUrl: a.externalUrl,
      sourceType: a.sourceType,
      status: a.status,
      views: a.views,
      likes: a.likes,
      readTime: a.readTime,
      createdAt: a.createdAt,
      updatedAt: a.updatedAt,
      content: "", // Stripped on list page to keep RSC payload ultra-lean
    }));

  return <ArticlesClient articles={articles} />;
}
