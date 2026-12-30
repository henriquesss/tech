import type { ReactNode } from "react";

/** Has a capital letter, so no heading in a post can get the same id: theirs are lowercase. */
export const mainId = "mainContent";

/**
 * The main content of a page. Every page needs one, as the skip link goes here.
 * It takes focus only from that link, so it has no focus ring of its own.
 */
export function Main({ children }: { children: ReactNode }) {
  return (
    <main id={mainId} tabIndex={-1} className="flex flex-col gap-section py-section outline-none">
      {children}
    </main>
  );
}
