import { createArrayCrudHandlers } from "@/lib/crud-route";

export const dynamic = "force-dynamic";

export const { GET, POST, PUT, DELETE } = createArrayCrudHandlers("projects", "prj", {
  sortFn: (a, b) => b.createdAt.localeCompare(a.createdAt),
});
