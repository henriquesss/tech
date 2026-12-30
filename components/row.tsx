import type { ComponentProps, ReactNode } from "react";
import { Arrow } from "@/components/arrow";

type RowProps = {
  icon?: ReactNode;
  title: ReactNode;
  /** Small mono text on the right, such as a date. */
  label?: ReactNode;
} & Pick<ComponentProps<"a">, "href" | "hrefLang" | "target" | "rel">;

const row = "flex items-center gap-3 py-3";

/** One line of a list, inside a <ul>. Only a row with an `href` has an arrow and a hover effect. */
export function Row({ icon, title, label, href, hrefLang, target, rel }: RowProps) {
  const content = (
    <>
      {icon && (
        <span aria-hidden="true" className="shrink-0 text-muted">
          {icon}
        </span>
      )}
      <span className="type-body min-w-0 flex-1 text-text transition-[transform] duration-200 ease-out motion-safe:group-hover/link:transform-[translateX(4px)] motion-safe:group-focus-visible/link:transform-[translateX(4px)]">
        {title}
      </span>
      <span className="type-mono-label flex shrink-0 items-center gap-2 text-muted">
        {label}
        {href && <Arrow />}
      </span>
    </>
  );

  return (
    <li className="border-b border-border last:border-b-0">
      {href ? (
        <a
          href={href}
          hrefLang={hrefLang}
          target={target}
          rel={rel}
          className={`group/link ${row}`}
        >
          {content}
        </a>
      ) : (
        <div className={row}>{content}</div>
      )}
    </li>
  );
}
