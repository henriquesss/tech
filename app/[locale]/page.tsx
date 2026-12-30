import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { Contact } from "@/components/contact";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { Hero } from "@/components/hero";
import { Main } from "@/components/main";
import { Resources } from "@/components/resources";
import { SelectedWork } from "@/components/selected-work";
import { WorkWithMe } from "@/components/work-with-me";
import { Writing } from "@/components/writing";
import { pageAlternates } from "@/lib/alternates";

export async function generateMetadata(): Promise<Metadata> {
  return { alternates: pageAlternates(await getLocale(), "/") };
}

export default function HomePage() {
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
    </>
  );
}
