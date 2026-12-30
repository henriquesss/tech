import { getLocale, getTranslations } from "next-intl/server";
import { ResourceIcon } from "@/components/resource-icon";
import { Row } from "@/components/row";
import { SectionHeader } from "@/components/section-header";
import { resources } from "@/lib/content";

/** The list in content/resources.json, in file order. Hidden when nothing is published. */
export async function Resources() {
  if (resources.length === 0) return null;

  const locale = await getLocale();
  const t = await getTranslations("resources");

  return (
    <section aria-labelledby="resources">
      <SectionHeader id="resources" title={t("title")} label="R" />
      <ul className="mt-4">
        {resources.map(({ title, icon, label, url }, index) => (
          <Row
            key={index}
            icon={<ResourceIcon name={icon} />}
            title={title[locale]}
            label={label[locale]}
            {...(url && { href: url, target: "_blank", rel: "noopener" })}
          />
        ))}
      </ul>
    </section>
  );
}
