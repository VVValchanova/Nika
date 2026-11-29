"use client";

import NextLink from "next/link";
import { usePathname, useRouter as useNextRouter } from "next/navigation";
import { createContext, useCallback, useContext, useMemo, useState, type ComponentProps, type ReactNode } from "react";
import { localeCookie, locales, localizePath, pathLocale, siteCopy, stripLocale, type Locale } from "../lib/locale";
import { translate, type CopyKey } from "../lib/copy";
import { railCopy } from "../lib/rail-copy";

const LocaleContext = createContext<{ locale: Locale; setLocale: (next: Locale) => void }>({
  locale: "bg", setLocale: () => {},
});

export function LocaleProvider({ initial, children }: { initial: Locale; children: ReactNode }) {
  const pathname = usePathname();
  const [choice, setChoice] = useState(initial);
  const locale = pathLocale(pathname) ?? choice;
  function setLocale(next: Locale) {
    document.cookie = `${localeCookie}=${next}; Path=/; Max-Age=31536000; SameSite=Lax`;
    setChoice(next);
    const { pathname, search, hash } = window.location;
    window.history.replaceState(null, "", localizePath(pathname, next) + search + hash);
    document.documentElement.lang = next;
    document.title = siteCopy[next].title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", siteCopy[next].description);
    document.querySelector('link[rel="manifest"]')?.setAttribute("href", "/manifest.webmanifest?lang=" + next);
    for (const language of locales) {
      document.querySelector(`link[hreflang="${language}"]`)?.setAttribute("href", localizePath(stripLocale(pathname), language));
    }
  }
  return <LocaleContext.Provider value={{ locale, setLocale }}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  return useContext(LocaleContext).locale;
}

export function useTranslations() {
  const locale = useLocale();
  return useCallback((key: CopyKey, ...values: (string | number)[]) => translate(locale, key, ...values), [locale]);
}

export function useRailCopy() {
  const locale = useLocale();
  return useCallback((text: string) => railCopy(locale, text), [locale]);
}

export function LanguageControl() {
  const { locale, setLocale } = useContext(LocaleContext);
  return <div className="language-control" role="group" aria-label="Language / Език">
    {locales.map(language => <button type="button" key={language} lang={language}
      aria-pressed={language === locale} onClick={() => setLocale(language)}>{language.toUpperCase()}</button>)}
  </div>;
}

export default function Link({ href, ...props }: ComponentProps<typeof NextLink>) {
  const locale = useLocale();
  const pathname = usePathname();
  const target = typeof href === "string" && (locale === "en" || pathLocale(pathname)) ? localizePath(href, locale) : href;
  return <NextLink {...props} href={target}/>;
}

export function useRouter() {
  const router = useNextRouter();
  const locale = useLocale();
  const pathname = usePathname();
  return useMemo(() => {
    const destination = (href: string) => locale === "en" || pathLocale(pathname) ? localizePath(href, locale) : href;
    return {
      ...router,
      push: (...[href, options]: Parameters<typeof router.push>) => router.push(destination(href), options),
      replace: (...[href, options]: Parameters<typeof router.replace>) => router.replace(destination(href), options),
    };
  }, [router, locale, pathname]);
}
