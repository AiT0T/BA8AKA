import { readCollection } from "@/lib/storage";
import { ArticlesClient } from "@/components/ArticlesClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "技术文章",
};

export default async function ArticlesPage() {
  const articles = (await readCollection("articles"))
    .filter((a) => a.status === "published")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return <ArticlesClient articles={articles} />;
}
