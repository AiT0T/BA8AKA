import type { Metadata } from "next";
import { ResourcesClient } from "@/components/ResourcesClient";

export const metadata: Metadata = {
  title: "资料与手册 · BA8AKA",
  description: "业余无线电能力验证 A/B/C 类题库与正点原子 DM40 使用手册在线预览及免费下载（仅作个人学习交流整理）",
};

export default function ResourcesPage() {
  return <ResourcesClient />;
}
