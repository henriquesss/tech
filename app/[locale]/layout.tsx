import type { Metadata } from "next";
import { mono, sans } from "@/lib/fonts";
import { locales } from "@/lib/locales";
import "../globals.css";

export const metadata: Metadata = {
  title: "Lucas Henriques",
};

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
