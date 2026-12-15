import type { Metadata } from "next";
import { readCollection } from "@/lib/storage";
import { ResourcesClient } from "@/components/ResourcesClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "资料归档 · BA8AKA",
  description: "个人整理分享的各类公开文档、学习资料、使用手册与实用工具（仅作学习交流，非对外售卖）",
};

export default async function ResourcesPage() {
  const items = await readCollection("resources");
  const sorted = [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return <ResourcesClient items={sorted} />;
}
