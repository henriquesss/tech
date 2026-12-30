import type { Locale } from "@/i18n/routing";
import type en from "@/messages/en.json";

// Makes a key that isn't in messages/en.json a type error, which fails the build.
declare module "next-intl" {
  interface AppConfig {
    Locale: Locale;
    Messages: typeof en;
  }
}
