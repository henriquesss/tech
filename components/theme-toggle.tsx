"use client";

import { useTheme } from "next-themes";

// Both icons are always rendered and CSS shows the right one, so the server
// doesn't need to know the theme and the icon is correct from the first paint.
const icon =
  "col-start-1 row-start-1 size-3.5 transition-[opacity,transform] duration-200 ease-out motion-reduce:transition-opacity";

export function ThemeToggle({ label }: { label: string }) {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <button
      type="button"
      aria-label={label}
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      className="grid size-8 cursor-pointer place-items-center rounded-full border border-border text-text transition-colors duration-200 ease-out hover:bg-surface focus-visible:bg-surface"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        data-icon="moon"
        className={`${icon} dark:opacity-0 motion-safe:dark:transform-[rotate(90deg)]`}
      >
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
      </svg>
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        data-icon="sun"
        className={`${icon} not-dark:opacity-0 motion-safe:not-dark:transform-[rotate(-90deg)]`}
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    </button>
  );
}
