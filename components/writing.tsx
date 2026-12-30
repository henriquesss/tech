import { getLocale, getTranslations } from "next-intl/server";
import { PostRows } from "@/components/post-rows";
import { SectionHeader } from "@/components/section-header";
import { listPosts } from "@/lib/post-list";

/** The 3 newest posts. Hidden when there are none. */
export async function Writing() {
  const posts = listPosts(await getLocale()).slice(0, 3);
  if (posts.length === 0) return null;

  const t = await getTranslations("writing");

  return (
    <section aria-labelledby="writing">
      <SectionHeader id="writing" title={t("title")} label="B" />
      <PostRows posts={posts} />
    </section>
  );
}
