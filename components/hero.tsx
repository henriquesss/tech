import { getTranslations } from "next-intl/server";

export async function Hero() {
  const site = await getTranslations("site");
  const t = await getTranslations("hero");

  return (
    <section>
      <h1 className="type-hero-title">
        {t("greeting")} <br />
        {site("name")}
      </h1>
      <p className="mt-6 type-hero-lead text-muted">
        {/* Underlined in the layout. Plain here, as there is no address to link to yet. */}
        {t.rich("lead", { strong: (name) => <span className="text-text">{name}</span> })}
      </p>
      {/* The layout also names clients here. They stay out until D6 confirms they may be named. */}
      <p className="mt-4 type-body text-muted">{t("background")}</p>
      {/* Not in the layout. Last, so the text above stays as designed. */}
      <p className="mt-6 type-mono-label text-text">{t("availability")}</p>
    </section>
  );
}
