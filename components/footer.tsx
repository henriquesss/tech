import { getLocale, getTranslations } from "next-intl/server";
import { CurrentYear } from "@/components/current-year";
import { localePath } from "@/lib/alternates";
import { email, githubUrl, linkedinUrl } from "@/lib/links";

const mutedLink =
  "py-0.5 text-muted transition-colors duration-200 ease-out hover:text-text focus-visible:text-text";

export async function Footer() {
  const locale = await getLocale();
  const t = await getTranslations("site");

  return (
    <footer className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-6 pb-16 type-body-small">
      {/* Underlined on hover, as it already has the darkest color. */}
      <a
        href={`mailto:${email}`}
        className="py-0.5 font-medium text-text underline decoration-transparent underline-offset-4 transition-colors duration-200 ease-out hover:decoration-text focus-visible:decoration-text"
      >
        {email}
      </a>
      <a href={githubUrl} className={mutedLink}>
        GitHub
      </a>
      <a href={linkedinUrl} className={mutedLink}>
        LinkedIn
      </a>
      <p className="type-mono-label text-muted">
        © <CurrentYear builtIn={new Date().getFullYear()} /> {t("name")}
      </p>
      {/* Not in the layout. Last, so the first line stays as designed. */}
      <a href={localePath(locale, "/privacy")} className={mutedLink}>
        {t("privacy")}
      </a>
    </footer>
  );
}
