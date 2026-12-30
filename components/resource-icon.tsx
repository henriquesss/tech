import type { Resource } from "@/lib/content";

const paths: Record<Resource["icon"], string> = {
  // An open book with lines of text on the right page.
  book: "M12 6v15M12 6C10 4.5 7 4 2 4v15c5 0 8 .5 10 2 2-1.5 5-2 10-2V4c-5 0-8 .5-10 2ZM15.5 9.5h3M15.5 13.5h3",
  // A drawing compass.
  compass: "M12 3v3M10.5 6h3L18 21M10.5 6 6 21",
  // The letter A inside a frame with corner handles.
  type: "M2 2h4v4H2ZM18 2h4v4h-4ZM2 18h4v4H2ZM18 18h4v4h-4ZM6 4h12M6 20h12M4 6v12M20 6v12M8.5 16 12 8l3.5 8M9.8 13.5h4.4",
  flask: "M8 3h8M10 3v6L4 19a1.5 1.5 0 0 0 1.3 2h13.4a1.5 1.5 0 0 0 1.3-2L14 9V3M7 15h10",
};

/** The small drawing at the start of a resource row. Decorative: the row hides it from screen readers. */
export function ResourceIcon({ name }: { name: Resource["icon"] }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      data-icon={name}
      className="size-3.5"
    >
      <path d={paths[name]} />
    </svg>
  );
}
