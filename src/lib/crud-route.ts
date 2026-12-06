import { NextResponse } from "next/server";
import { generateId, mutateCollection, readCollection } from "@/lib/storage";
import type { CollectionMap } from "@/types/content";

type ArrayCollectionKey = Exclude<keyof CollectionMap, "site">;

export function createArrayCrudHandlers<K extends ArrayCollectionKey>(
  collectionName: K,
  idPrefix: string,
  options?: {
    sortFn?: (a: CollectionMap[K][number], b: CollectionMap[K][number]) => number;
    beforeCreate?: (body: Record<string, unknown>) => Record<string, unknown>;
  }
) {
  type Item = CollectionMap[K][number] & { id: string };

  async function GET() {
    try {
      const items = (await readCollection(collectionName)) as Item[];
      if (options?.sortFn) {
        items.sort(options.sortFn);
      }
      return NextResponse.json({ success: true, items });
    } catch (error) {
      console.error(`GET /api/${collectionName} error:`, error);
      return NextResponse.json({ success: false, error: "读取数据失败" }, { status: 500 });
    }
  }

  async function POST(request: Request) {
    try {
      const raw = (await request.json()) as Record<string, unknown>;
      const prepared = options?.beforeCreate ? options.beforeCreate(raw) : raw;
      const now = new Date().toISOString();
      const newItem = {
        ...prepared,
        id: typeof prepared.id === "string" && prepared.id ? prepared.id : generateId(idPrefix),
        createdAt: (prepared.createdAt as string) || now,
      } as unknown as Item;

      await mutateCollection(collectionName, (list) => [newItem, ...(list as Item[])] as CollectionMap[K]);
      return NextResponse.json({ success: true, item: newItem }, { status: 201 });
    } catch (error) {
      console.error(`POST /api/${collectionName} error:`, error);
      return NextResponse.json({ success: false, error: "创建失败" }, { status: 400 });
    }
  }

  async function PUT(request: Request) {
    try {
      const body = (await request.json()) as Partial<Item> & { id?: string };
      if (!body.id) {
        return NextResponse.json({ success: false, error: "缺少 id" }, { status: 400 });
      }
      let updatedItem: Item | null = null;
      await mutateCollection(collectionName, (list) => {
        const arr = list as Item[];
        return arr.map((item) => {
          if (item.id === body.id) {
            updatedItem = {
              ...item,
              ...body,
              id: item.id,
              updatedAt: new Date().toISOString(),
            };
            return updatedItem;
          }
          return item;
        }) as CollectionMap[K];
      });

      if (!updatedItem) {
        return NextResponse.json({ success: false, error: "记录不存在" }, { status: 404 });
      }
      return NextResponse.json({ success: true, item: updatedItem });
    } catch (error) {
      console.error(`PUT /api/${collectionName} error:`, error);
      return NextResponse.json({ success: false, error: "更新失败" }, { status: 400 });
    }
  }

  async function DELETE(request: Request) {
    try {
      const { searchParams } = new URL(request.url);
      const id = searchParams.get("id");
      if (!id) {
        return NextResponse.json({ success: false, error: "缺少 id 参数" }, { status: 400 });
      }
      let existed = false;
      await mutateCollection(collectionName, (list) => {
        const arr = list as Item[];
        const next = arr.filter((item) => {
          if (item.id === id) {
            existed = true;
            return false;
          }
          return true;
        });
        return next as CollectionMap[K];
      });

      if (!existed) {
        return NextResponse.json({ success: false, error: "记录不存在" }, { status: 404 });
      }
      return NextResponse.json({ success: true });
    } catch (error) {
      console.error(`DELETE /api/${collectionName} error:`, error);
      return NextResponse.json({ success: false, error: "删除失败" }, { status: 500 });
    }
  }

  return { GET, POST, PUT, DELETE };
}
