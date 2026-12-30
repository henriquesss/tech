import type { ReactNode } from "react";

export function Pill({ children }: { children: ReactNode }) {
  return (
    <span className="type-mono-label inline-block rounded-full border border-border bg-bg px-3 py-1 text-text">
      {children}
    </span>
  );
}
