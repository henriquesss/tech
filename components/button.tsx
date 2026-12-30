import type { ComponentProps } from "react";
import { Arrow } from "@/components/arrow";

const variants = {
  primary:
    "bg-inverse-bg text-inverse-text hover:bg-inverse-bg/85 focus-visible:bg-inverse-bg/85",
  /** For use on an inverse card. */
  inverse:
    "bg-inverse-text text-inverse-bg hover:bg-inverse-text/85 focus-visible:bg-inverse-text/85",
};

const sizes = {
  medium: "type-body py-1.5",
  small: "type-body-small py-[3px]",
};

type ButtonStyle = {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  arrow?: boolean;
};

type ButtonProps = ButtonStyle &
  (
    | ({ href: string } & Omit<ComponentProps<"a">, "href" | "className">)
    | ({ href?: undefined } & Omit<ComponentProps<"button">, "className">)
  );

/** A link when it has an `href`, otherwise a button. */
export function Button({
  variant = "primary",
  size = "medium",
  arrow = false,
  children,
  ...props
}: ButtonProps) {
  const className = `group/link inline-flex cursor-pointer items-center justify-center gap-2 rounded-full px-4 font-medium transition-colors duration-200 ease-out ${sizes[size]} ${variants[variant]}`;
  const content = (
    <>
      {children}
      {arrow && <Arrow />}
    </>
  );

  if (props.href !== undefined) {
    return (
      <a {...props} className={className}>
        {content}
      </a>
    );
  }

  return (
    <button type="button" {...props} className={className}>
      {content}
    </button>
  );
}
