import { vi } from "vitest";

// next/font/google only works inside the Next.js compiler. Each fake loader
// returns the class names a test can look for, and records its options.
vi.mock("next/font/google", () => {
  const load = (name: string) =>
    vi.fn(() => ({ className: name, variable: `${name}-variable`, style: { fontFamily: name } }));
  return { Mona_Sans: load("mona-sans"), Geist_Mono: load("geist-mono") };
});
