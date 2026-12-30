import { getTranslations } from "next-intl/server";
import { Card } from "@/components/card";
import { CopyBrief } from "@/components/copy-brief";
import { agentBrief } from "@/lib/leads";

/** A brief that recruiters paste into their AI agent, PRD §6.8. /AGENTS.md serves the same text. */
export async function HireWithAgent() {
  const t = await getTranslations("hireWithAgent");

  return (
    <Card>
      <h3 className="type-card-title">{t("title")}</h3>
      <p className="mt-2 type-body text-muted">{t("text")}</p>
      <CopyBrief
        brief={agentBrief}
        labels={{
          brief: t("brief"),
          copy: t("copy"),
          copied: t("copied"),
          failed: t("failed"),
        }}
      />
    </Card>
  );
}
