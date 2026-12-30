import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { messages } from "@/lib/messages";
import { routing } from "./routing";

export default getRequestConfig(async ({ locale: requested }) => {
  const locale = requested ?? (await rootLocale());
  if (!hasLocale(routing.locales, locale)) notFound();

  return {
    locale,
    messages: messages[locale],
    // By default next-intl logs the error and shows the key on the page.
    // Pages are generated at build time, so throwing fails the build.
    onError(error) {
      throw error;
    },
  };
});
