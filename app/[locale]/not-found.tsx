import { getLocale, getTranslations } from "next-intl/server";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { Main } from "@/components/main";
import { TextLink } from "@/components/text-link";
import { localePath } from "@/lib/alternates";

export default async function NotFound() {
  const locale = await getLocale();
  const t = await getTranslations("notFound");

  return (
    <>
      <Header pathname="/404" />
      <Main>
        <div className="flex flex-col items-start gap-4">
          <h1 className="type-hero-title">{t("title")}</h1>
          <p className="type-hero-lead text-muted">{t("text")}</p>
          <p className="type-body">
            <TextLink href={localePath(locale, "/")}>{t("home")}</TextLink>
          </p>
        </div>
      </Main>
      <Footer />
    </>
  );
}
