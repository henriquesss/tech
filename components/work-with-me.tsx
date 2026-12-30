import { getTranslations } from "next-intl/server";
import { Button } from "@/components/button";
import { InverseCard } from "@/components/card";
import { SectionHeader } from "@/components/section-header";
import { calendlyUrl } from "@/lib/links";

const rows = ["role", "location", "contract"] as const;

/** The copy is a default until D1, D3 and D4 are decided. Role and contract stay as TODO until D3. */
export async function WorkWithMe() {
  const t = await getTranslations("workWithMe");

  return (
    <section aria-labelledby="work-with-me">
      <SectionHeader id="work-with-me" title={t("title")} label="S" />
      <div className="mt-4">
        <InverseCard>
          <h3 className="type-section-title">{t("cardTitle")}</h3>
          <p className="mt-2 type-body text-inverse-muted">{t("text")}</p>
          <dl className="my-6">
            {rows.map((row) => (
              <div
                key={row}
                className="flex items-center justify-between gap-4 border-b border-inverse-border py-3 last:border-b-0"
              >
                <dt className="type-card-title">{t(`${row}.label`)}</dt>
                <dd className="type-body-small text-right text-inverse-muted">{t(`${row}.value`)}</dd>
              </div>
            ))}
          </dl>
          <Button href={calendlyUrl} target="_blank" rel="noopener" variant="inverse" arrow>
            {t("book")}
          </Button>
        </InverseCard>
      </div>
    </section>
  );
}
