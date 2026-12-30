import { getTranslations } from "next-intl/server";
import { Button } from "@/components/button";
import { HireWithAgent } from "@/components/hire-with-agent";
import { Row } from "@/components/row";
import { SectionHeader } from "@/components/section-header";
import { calendlyUrl, email, githubUrl, linkedinUrl } from "@/lib/links";

/** The header's "Say hello" button leads here. Its order is set in PRD §6.7. */
export async function Contact() {
  const t = await getTranslations("contact");
  // The same button as in "Work with me", so its text can't differ.
  const workWithMe = await getTranslations("workWithMe");

  return (
    <section id="contact" aria-labelledby="contact-title" className="scroll-mt-6">
      <SectionHeader id="contact-title" title={t("title")} label="C" />
      <div className="mt-6">
        <Button href={calendlyUrl} target="_blank" rel="noopener" arrow>
          {workWithMe("book")}
        </Button>
      </div>
      {/* The contact form (HEN-43) goes here. */}
      <div className="mt-6">
        <HireWithAgent />
      </div>
      <ul className="mt-4">
        <Row title="LinkedIn" href={linkedinUrl} target="_blank" rel="noopener" />
        <Row title="GitHub" href={githubUrl} target="_blank" rel="noopener" />
        <Row title={email} href={`mailto:${email}`} />
      </ul>
    </section>
  );
}
