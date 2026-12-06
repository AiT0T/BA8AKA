import { notFound } from "next/navigation";
import { readCollection } from "@/lib/storage";
import { ArticleDetailClient } from "@/components/ArticleDetailClient";

export const dynamic = "force-dynamic";

export default async function ArticleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const articles = await readCollection("articles");
  const article = articles.find((a) => a.id === id && a.status === "published");

  if (!article) {
    notFound();
  }

  return <ArticleDetailClient article={article} />;
}
