import { createArrayCrudHandlers } from "@/lib/crud-route";

export const dynamic = "force-dynamic";

export const { GET, POST, PUT, DELETE } = createArrayCrudHandlers("requirements", "req", {
  sortFn: (a, b) => b.createdAt.localeCompare(a.createdAt),
});
