import type { ComponentProps } from "react";

type TextLinkProps = { href: string } & Omit<ComponentProps<"a">, "href" | "className">;

export function TextLink(props: TextLinkProps) {
  return (
    <a
      {...props}
      className="text-text underline decoration-border underline-offset-4 transition-colors duration-200 ease-out hover:decoration-text focus-visible:decoration-text"
    />
  );
}
