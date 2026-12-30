import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { ThemeToggle } from "@/components/theme-toggle";
import { pageAlternates } from "@/lib/alternates";

export async function generateMetadata(): Promise<Metadata> {
  return { alternates: pageAlternates(await getLocale(), "/") };
}

export default async function HomePage() {
  const t = await getTranslations("site");

  return (
    <>
      {/* HEN-26 replaces this with the full header. */}
      <header className="flex justify-end pt-section">
        <ThemeToggle label={t("toggleTheme")} />
      </header>
      <main className="flex flex-col gap-section py-section">
        <h1 className="type-hero-title">{t("name")}</h1>
      </main>
    </>
  );
}
