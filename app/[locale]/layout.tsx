import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { mono, sans } from "@/lib/fonts";
import { locales } from "@/lib/locales";
import "../globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("site");
  return { title: t("name") };
}

// Only the known locales exist. Anything else is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale } = await params;

  return (
    <html lang={locale} className={`${sans.variable} ${mono.variable}`}>
      <body>
        <div className="column">{children}</div>
      </body>
    </html>
  );
}
