import { createArrayCrudHandlers } from "@/lib/crud-route";

export const dynamic = "force-dynamic";

export const { GET, POST, PUT, DELETE } = createArrayCrudHandlers("fitness", "fit", {
  sortFn: (a, b) => b.date.localeCompare(a.date),
});
