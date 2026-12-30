import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { pageOpenGraph, pageTexts } from "@/lib/open-graph";
import NotFound from "../not-found";

// No `pageAlternates`: a missing page has no canonical URL or translations.
export async function generateMetadata(): Promise<Metadata> {
  const site = await getTranslations("site");
  const locale = await getLocale();
  const texts = pageTexts(locale)["/404"];
  return {
    title: `${texts.title} — ${site("name")}`,
    description: texts.description,
    openGraph: pageOpenGraph({ ...texts, locale, pathname: "/404" }),
  };
}

function Status404(): null {
  notFound();
}

/**
 * What unknown URLs show, through the rewrites in next.config.ts.
 *
 * Calling `notFound()` for the whole page would set the 404 status, but leave
 * the HTML empty until JavaScript runs. Inside <Suspense> it sets the status
 * and the content stays in the HTML.
 */
export default function NotFoundPage() {
  return (
    <>
      <NotFound />
      <Suspense>
        <Status404 />
      </Suspense>
    </>
  );
}
