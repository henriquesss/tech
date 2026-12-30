export const locales = ["en", "pt-br"] as const;

/** Short names, as shown in the language switch and on untranslated posts. */
export const localeCodes = { en: "EN", "pt-br": "PT" } as const satisfies Record<
  (typeof locales)[number],
  string
>;
