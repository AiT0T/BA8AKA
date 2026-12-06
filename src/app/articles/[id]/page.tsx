import { notFound, redirect } from "next/navigation";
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

  // External articles (Feishu / WeChat / other platforms) jump directly to source
  if (article.externalUrl?.trim()) {
    redirect(article.externalUrl.trim());
  }

  return <ArticleDetailClient article={article} />;
}
