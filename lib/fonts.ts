import { Geist_Mono, Mona_Sans } from "next/font/google";

/*
 * Fonts, PRD §5.3. Next.js downloads them at build time and serves them from
 * the site itself.
 *
 * `display: "optional"` is what prevents layout shift: a font that isn't ready
 * for the first paint is used from the next page view on, so text never
 * changes font, and never re-wraps, after it is visible.
 */
export const sans = Mona_Sans({
  subsets: ["latin"],
  display: "optional",
  variable: "--font-mona-sans",
  // Used after the resized Arial that Next.js adds, on devices without Arial.
  fallback: ["system-ui", "sans-serif"],
});

// The closest match to the layout, whose exact mono font is unconfirmed. To
// swap it, change this font and the variable name here and in globals.css.
export const mono = Geist_Mono({
  subsets: ["latin"],
  display: "optional",
  variable: "--font-geist-mono",
  // Next.js would fall back to a resized Arial, which isn't monospaced.
  adjustFontFallback: false,
  fallback: ["ui-monospace", "Menlo", "Consolas", "monospace"],
});
