import { createArrayCrudHandlers } from "@/lib/crud-route";

export const dynamic = "force-dynamic";

export const { GET, POST, PUT, DELETE } = createArrayCrudHandlers("travels", "trv", {
  sortFn: (a, b) => b.date.localeCompare(a.date),
});
