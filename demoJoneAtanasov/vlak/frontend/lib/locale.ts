export const locales = ["bg", "en"] as const;
export type Locale = typeof locales[number];
export const localeCookie = "nika-language";

export function isLocale(value: unknown): value is Locale {
  return value === "en" || value === "bg";
}

export function pathLocale(path: string): Locale | undefined {
  const segment = path.split("/")[1];
  return isLocale(segment) ? segment : undefined;
}

export function stripLocale(path: string) {
  return pathLocale(path) ? path.slice(3) || "/" : path;
}

export function localizePath(path: string, locale: Locale) {
  if (!path.startsWith("/") || path.startsWith("//")) return path;
  const bare = stripLocale(path);
  return "/" + locale + (bare === "/" ? "" : bare);
}

export function preferredLocale(saved?: string, accepted?: string | null): Locale {
  if (isLocale(saved)) return saved;
  const language = accepted?.split(",")[0]?.split(";")[0]?.trim().toLowerCase();
  return !language || language === "*" || language === "bg" || language.startsWith("bg-") ? "bg" : "en";
}

export const siteCopy = {
  bg: { title: "Nika | Железопътни пътувания", description: "Разписания, електронни билети и полезна информация за пътуването с влак." },
  en: { title: "Nika | Rail travel", description: "Timetables, digital tickets and helpful information for travelling by train." },
};
