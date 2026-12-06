import { readCollection } from "@/lib/storage";
import { IndexClient } from "@/components/IndexClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "书签与友链",
};

export default async function BookmarksPage() {
  const [bookmarks, friendsAll] = await Promise.all([
    readCollection("bookmarks"),
    readCollection("friends"),
  ]);
  const friends = friendsAll.filter((f) => f.isApproved);

  return <IndexClient bookmarks={bookmarks} friends={friends} />;
}
