import Image from "next/image";
import { getLocale, getTranslations } from "next-intl/server";
import { Card, CardImage } from "@/components/card";
import { Pill } from "@/components/pill";
import { SectionHeader } from "@/components/section-header";
import type { Locale } from "@/i18n/routing";
import { works, type Work } from "@/lib/content";

/**
 * Whether each work takes the full width from 640 px. Compact works pair up with the
 * next one in the list; one that is left without a pair is as wide as the others.
 */
function fullWidths(items: Work[]) {
  const widths = items.map(() => true);
  for (let index = 0; index < items.length - 1; index++) {
    if (items[index].variant === "compact" && items[index + 1].variant === "compact") {
      widths[index] = widths[index + 1] = false;
      index++;
    }
  }
  return widths;
}

/** The works in content/works.json, in file order. Hidden when none is published. */
export async function SelectedWork() {
  if (works.length === 0) return null;

  const locale = await getLocale();
  const t = await getTranslations("selectedWork");
  const widths = fullWidths(works);

  return (
    <section aria-labelledby="selected-work">
      <SectionHeader id="selected-work" title={t("title")} label="W" />
      <ul className="mt-6 grid grid-cols-1 gap-cards sm:grid-cols-2">
        {works.map((work, index) => (
          // A grid too, so two cards in a row have the same height.
          <li key={work.id} className={`grid grid-cols-1 ${widths[index] ? "sm:col-span-2" : ""}`}>
            <WorkCard work={work} locale={locale} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function WorkCard({ work, locale }: { work: Work; locale: Locale }) {
  const title = <h3 className="type-card-title">{work.title[locale]}</h3>;
  const label = (
    <p className="type-mono-label shrink-0 text-muted uppercase">{work.label[locale]}</p>
  );
  const description = work.description[locale];
  const link = work.url && { href: work.url, target: "_blank", rel: "noopener" };

  if (work.variant === "compact") {
    return (
      <Card {...link}>
        {label}
        <div className="mt-1">{title}</div>
        <p className="mt-1 type-body-small text-muted">{description}</p>
      </Card>
    );
  }

  const heading = (
    <div className="flex items-baseline justify-between gap-4">
      {title}
      {label}
    </div>
  );

  if (work.variant === "image") {
    return (
      <Card {...link}>
        <CardImage>
          <Image
            src={work.image.src}
            alt={work.image.alt[locale]}
            fill
            sizes="(width >= 640px) 512px, calc(100vw - 40px)"
            className="object-cover"
          />
        </CardImage>
        {heading}
        <p className="mt-2 type-body text-muted">{description}</p>
      </Card>
    );
  }

  return (
    <Card filled {...link}>
      {heading}
      <p className="mt-3 type-body text-muted">{description}</p>
      {work.tags && work.tags.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {work.tags.map((tag, index) => (
            <li key={index} className="flex">
              <Pill>{tag}</Pill>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
