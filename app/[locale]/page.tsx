import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { Hero } from "@/components/hero";
import { Main } from "@/components/main";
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
      </Main>
      <Footer />
    </>
  );
}
