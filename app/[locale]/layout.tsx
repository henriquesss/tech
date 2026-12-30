import { Analytics } from "@vercel/analytics/next";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { SkipLink } from "@/components/skip-link";
import { ThemeProvider } from "@/components/theme-provider";
import "@/lib/content"; // Checks the content files, so invalid data fails the build.
import { mono, sans } from "@/lib/fonts";
import { locales } from "@/lib/locales";
import "@/lib/posts"; // Checks the front matter of every post, for the same reason.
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
  const t = await getTranslations("site");

  return (
    // The theme script changes <html> before React loads, hence the suppressed warning.
    <html lang={locale} className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <SkipLink label={t("skipToContent")} />
          <div className="column">{children}</div>
        </ThemeProvider>
        <Analytics />
      </body>
    </html>
  );
}
