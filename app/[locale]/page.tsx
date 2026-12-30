import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { pageAlternates } from "@/lib/alternates";

export async function generateMetadata(): Promise<Metadata> {
  return { alternates: pageAlternates(await getLocale(), "/") };
}

export default async function HomePage() {
  const t = await getTranslations("site");

  return (
    <>
      <Header pathname="/" />
      <main className="flex flex-col gap-section py-section">
        <h1 className="type-hero-title">{t("name")}</h1>
      </main>
      <Footer />
    </>
  );
}
