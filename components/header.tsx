import { getLocale, getTranslations } from "next-intl/server";
import { Button } from "@/components/button";
import { LanguageSwitch } from "@/components/language-switch";
import { ThemeToggle } from "@/components/theme-toggle";
import { localePath } from "@/lib/alternates";

/** `pathname` is the current page without its language prefix, such as "/blog". */
export async function Header({ pathname }: { pathname: `/${string}` }) {
  const locale = await getLocale();
  const t = await getTranslations("site");

  return (
    <header className="flex items-start justify-between pt-24">
      {/* Placeholder until HEN-48 adds the final photo. */}
      <div
        aria-hidden="true"
        data-avatar
        className="grid size-20 shrink-0 place-items-center rounded-avatar border border-border bg-surface type-section-title text-muted"
      >
        LH
      </div>
      <div className="flex items-center gap-2">
        <LanguageSwitch locale={locale} pathname={pathname} label={t("language")} />
        <ThemeToggle label={t("toggleTheme")} />
        {/* Contact is on the home page, so other pages go there first. */}
        <Button size="small" href={`${pathname === "/" ? "" : localePath(locale, "/")}#contact`}>
          {t("sayHello")}
        </Button>
      </div>
    </header>
  );
}
