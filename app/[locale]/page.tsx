import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { Contact } from "@/components/contact";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { Hero } from "@/components/hero";
import { JsonLd } from "@/components/json-ld";
import { Main } from "@/components/main";
import { Resources } from "@/components/resources";
import { SelectedWork } from "@/components/selected-work";
import { WorkWithMe } from "@/components/work-with-me";
import { Writing } from "@/components/writing";
import { pageAlternates } from "@/lib/alternates";
import { pageOpenGraph, pageTexts } from "@/lib/open-graph";
import { personData } from "@/lib/structured-data";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const texts = pageTexts(locale)["/"];
  const alternates = pageAlternates(locale, "/");
  return {
    ...texts,
    alternates,
    openGraph: pageOpenGraph({ ...texts, locale, pathname: "/", url: alternates.canonical }),
  };
}

export default async function HomePage() {
  const locale = await getLocale();
  return (
    <>
      <Header pathname="/" />
      <Main>
        <Hero />
        <SelectedWork />
        <Writing />
        <WorkWithMe />
        <Resources />
        <Contact />
      </Main>
      <Footer />
      <JsonLd data={personData(locale)} />
    </>
  );
}
