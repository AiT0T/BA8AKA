import { createArrayCrudHandlers } from "@/lib/crud-route";

export const dynamic = "force-dynamic";

export const { GET, POST, PUT, DELETE } = createArrayCrudHandlers("timeline", "tl", {
  sortFn: (a, b) => (b.year !== a.year ? b.year - a.year : b.month - a.month),
});
