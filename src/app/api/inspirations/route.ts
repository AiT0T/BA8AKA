import { createArrayCrudHandlers } from "@/lib/crud-route";

export const dynamic = "force-dynamic";

export const { GET, POST, PUT, DELETE } = createArrayCrudHandlers(
  "inspirations",
  "ins",
  {
    sortFn: (a, b) => b.createdAt.localeCompare(a.createdAt),
    beforeCreate: (raw) => ({
      title: String(raw.title || "").trim(),
      content: String(raw.content || "").trim(),
      tags: Array.isArray(raw.tags) ? raw.tags : [],
      images: Array.isArray(raw.images) ? raw.images : [],
      links: Array.isArray(raw.links) ? raw.links : [],
      bilibili: raw.bilibili || undefined,
      likes: 0,
      views: 0,
      status: raw.status === "draft" ? "draft" : "published",
      updatedAt: new Date().toISOString(),
    }),
  }
);
