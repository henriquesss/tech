import { Fragment } from "react";
import type { Locale } from "@/i18n/routing";
import { localePath } from "@/lib/alternates";
import { locales } from "@/lib/locales";

// Each language is named in itself, so these aren't translated.
const languages: Record<Locale, { code: string; name: string }> = {
  en: { code: "EN", name: "English" },
  "pt-br": { code: "PT", name: "Português" },
};

type LanguageSwitchProps = { locale: Locale; pathname: `/${string}`; label: string };

/** Links to the same page in the other language. Works without JavaScript. */
export function LanguageSwitch({ locale: current, pathname, label }: LanguageSwitchProps) {
  return (
    <nav aria-label={label} className="flex items-center type-mono-label text-muted">
      {locales.map((locale, index) => {
        const { code, name } = languages[locale];
        return (
          <Fragment key={locale}>
            {index > 0 && <span aria-hidden="true">/</span>}
            {locale === current ? (
              <span aria-current="true" className="px-1.5 py-1 text-text">
                {code}
              </span>
            ) : (
              // A plain link on purpose: a full page load runs the theme script
              // again, so the new page starts with the right theme and `lang`.
              <a
                href={localePath(locale, pathname)}
                hrefLang={locale}
                lang={locale}
                aria-label={`${code}, ${name}`}
                className="px-1.5 py-1 transition-colors duration-200 ease-out hover:text-text focus-visible:text-text"
              >
                {code}
              </a>
            )}
          </Fragment>
        );
      })}
    </nav>
  );
}
