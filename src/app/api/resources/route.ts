import { createArrayCrudHandlers } from "@/lib/crud-route";

export const dynamic = "force-dynamic";

function inferExt(url: string, fallbackName = ""): string {
  const source = (fallbackName || url).split("?")[0];
  const ext = source.split(".").pop()?.toLowerCase() || "";
  return ext.replace(/[^a-z0-9]/g, "") || "file";
}

export const { GET, POST, PUT, DELETE } = createArrayCrudHandlers(
  "resources",
  "res",
  {
    sortFn: (a, b) => b.createdAt.localeCompare(a.createdAt),
    beforeCreate: (raw) => {
      const url = String(raw.url || "").trim();
      const downloadName =
        String(raw.downloadName || "").trim() ||
        url.split("?")[0].split("/").pop() ||
        "resource";
      const fileExt = String(raw.fileExt || "").trim().toLowerCase() || inferExt(url, downloadName);
      return {
        title: String(raw.title || "").trim(),
        category: String(raw.category || "未分类").trim() || "未分类",
        description: String(raw.description || "").trim(),
        tags: Array.isArray(raw.tags) ? raw.tags : [],
        url,
        downloadName,
        fileExt,
        sizeLabel: raw.sizeLabel ? String(raw.sizeLabel).trim() : undefined,
        version: raw.version ? String(raw.version).trim() : undefined,
        source: raw.source ? String(raw.source).trim() : undefined,
        updatedAt: new Date().toISOString(),
      };
    },
  }
);
