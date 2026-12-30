import { vi } from "vitest";

// next/font/google only works inside the Next.js compiler. Each fake loader
// returns the class names a test can look for, and records its options.
vi.mock("next/font/google", () => {
  const load = (name: string) =>
    vi.fn(() => ({ className: name, variable: `${name}-variable`, style: { fontFamily: name } }));
  return { Mona_Sans: load("mona-sans"), Geist_Mono: load("geist-mono") };
});

// next-intl/server only works inside Next.js too. English here; tests that need
// another language replace this with their own mock.
vi.mock("next-intl/server", async () => {
  const { createTranslator } = await import("next-intl");
  const { messages } = await import("@/lib/messages");
  return {
    // i18n/request.ts, loaded through next.config.ts or directly, only wraps its function.
    getRequestConfig: (create: unknown) => create,
    getLocale: async () => "en",
    getTranslations: async (namespace: "site") =>
      createTranslator({ locale: "en", messages: messages.en, namespace }),
  };
});
