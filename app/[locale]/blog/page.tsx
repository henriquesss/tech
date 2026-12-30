import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { Main } from "@/components/main";
import { PostRows } from "@/components/post-rows";
import { SectionHeader } from "@/components/section-header";
import { pageAlternates } from "@/lib/alternates";
import { pageOpenGraph, pageTexts } from "@/lib/open-graph";
import { listPosts } from "@/lib/post-list";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getTranslations("site");
  const locale = await getLocale();
  const texts = pageTexts(locale)["/blog"];
  const alternates = pageAlternates(locale, "/blog");
  return {
    title: `${texts.title} — ${site("name")}`,
    description: texts.description,
    alternates,
    openGraph: pageOpenGraph({ ...texts, locale, pathname: "/blog", url: alternates.canonical }),
  };
}

export default async function BlogPage() {
  const t = await getTranslations("writing");
  const posts = listPosts(await getLocale());

  return (
    <>
      <Header pathname="/blog" />
      <Main>
        <div>
          <SectionHeader level={1} title={t("title")} label="B" />
          {posts.length > 0 ? (
            <PostRows posts={posts} />
          ) : (
            <p className="mt-6 type-body text-muted">{t("empty")}</p>
          )}
        </div>
      </Main>
      <Footer />
    </>
  );
}
