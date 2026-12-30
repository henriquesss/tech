import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { JsonLd } from "@/components/json-ld";
import { Main } from "@/components/main";
import { Pill } from "@/components/pill";
import { PostDate } from "@/components/post-date";
import { pageAlternates } from "@/lib/alternates";
import { renderMarkdown } from "@/lib/markdown";
import { pageOpenGraph } from "@/lib/open-graph";
import { loadPosts } from "@/lib/posts";
import { blogPostingData } from "@/lib/structured-data";

type Props = { params: Promise<{ slug: string }> };

// Only the posts below exist, each in the languages it's written in. Anything else is a 404.
export const dynamicParams = false;

/**
 * Every post of both languages. Next.js calls this once per language, but must
 * get the whole list each time: an empty one, from a language without posts,
 * would make it silently skip the posts of the other language too.
 */
export function generateStaticParams() {
  return loadPosts().map(({ locale, slug }) => ({ locale, slug }));
}

/** The post in the page's language, and every language it's written in. */
async function findPost({ params }: Props) {
  const { slug } = await params;
  const locale = await getLocale();
  const versions = loadPosts().filter((post) => post.slug === slug);
  const post = versions.find((version) => version.locale === locale) ?? notFound();
  return { post, available: versions.map((version) => version.locale) };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { post, available } = await findPost(props);
  const site = await getTranslations("site");
  const { locale, title, description, cover } = post;
  const pathname = `/blog/${post.slug}` as const;
  const alternates = pageAlternates(locale, pathname, available);
  const url = alternates.canonical;
  return {
    title: `${title} — ${site("name")}`,
    description,
    alternates,
    openGraph: pageOpenGraph({ locale, pathname, title, description, url, cover }),
  };
}

export default async function PostPage(props: Props) {
  const { post } = await findPost(props);
  const t = await getTranslations("post");
  const html = await renderMarkdown(post.body, post.locale);

  return (
    <>
      <Header pathname={`/blog/${post.slug}`} />
      <Main>
        <article>
          <h1 className="type-hero-title wrap-break-word">{post.title}</h1>
          <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 type-mono-label text-muted">
            <PostDate date={post.date} />
            {post.updated && (
              <span>
                {t("updated")} <PostDate date={post.updated} />
              </span>
            )}
          </p>
          {post.tags && post.tags.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2">
              {post.tags.map((tag, index) => (
                <li key={index} className="flex">
                  <Pill>{tag}</Pill>
                </li>
              ))}
            </ul>
          )}
          {post.cover && (
            <div className="relative mt-8 aspect-video overflow-hidden rounded-card border border-border">
              {/* Decorative: front matter has no text that describes it. */}
              <Image
                src={post.cover}
                alt=""
                fill
                preload
                sizes="(width >= 640px) 512px, calc(100vw - 40px)"
                className="object-cover"
              />
            </div>
          )}
          {/* Safe: renderMarkdown leaves out raw HTML. */}
          <div className="post-body mt-8" dangerouslySetInnerHTML={{ __html: html }} />
        </article>
      </Main>
      <Footer />
      <JsonLd data={blogPostingData(post)} />
    </>
  );
}
