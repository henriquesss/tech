import type { ComponentProps, ReactNode } from "react";

type CardProps = {
  /** Grey background, for featured items. */
  filled?: boolean;
  children: ReactNode;
} & Pick<ComponentProps<"a">, "href" | "target" | "rel">;

/** With an `href` the whole card is a link. Without one it has no hover effect. */
export function Card({ filled = false, children, href, target, rel }: CardProps) {
  const card = `block overflow-hidden rounded-card border border-border p-card ${filled ? "bg-surface" : "bg-bg"}`;

  if (!href) return <div className={card}>{children}</div>;

  return (
    <a
      href={href}
      target={target}
      rel={rel}
      className={`${card} group/link transition-[transform,border-color] duration-200 ease-out hover:border-muted focus-visible:border-muted motion-safe:hover:transform-[translateY(-2px)] motion-safe:focus-visible:transform-[translateY(-2px)]`}
    >
      {children}
    </a>
  );
}

/** The 16:9 picture at the top of a card. It scales inside its frame when the card is a link. */
export function CardImage({ children }: { children: ReactNode }) {
  return (
    <div className="relative -mx-card -mt-card mb-card aspect-video overflow-hidden border-b border-border">
      <div className="size-full transition-[transform] duration-200 ease-out motion-safe:group-hover/link:transform-[scale(1.02)] motion-safe:group-focus-visible/link:transform-[scale(1.02)]">
        {children}
      </div>
    </div>
  );
}

export function InverseCard({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-card-inverse bg-inverse-bg p-card-inverse text-inverse-text [--focus:var(--inverse-text)]">
      {children}
    </div>
  );
}
