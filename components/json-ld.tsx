/** Structured data for search engines and AI, embedded in the page. Shows nothing. */
export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      // Without the replacement, a "</script>" in a text would end the element early.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
