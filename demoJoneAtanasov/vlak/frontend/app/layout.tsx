import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import type { ReactNode } from "react";
import "@fontsource-variable/manrope";
import "@fontsource-variable/montserrat/wght-italic.css";
import "./globals.css";
import "./identity.css";
import "./planner.css";
import "./express.css";
import { isLocale, localizePath, siteCopy } from "../lib/locale";
import { Shell } from "../components/shell";
import { LocaleProvider } from "../components/locale";
import { Pwa } from "../components/pwa";

async function requestLocale() {
  const request = await headers();
  const value = request.get("x-nika-locale");
  return { locale: isLocale(value) ? value : "bg" as const, path: request.get("x-nika-path") ?? "/" };
}

export async function generateMetadata(): Promise<Metadata> {
  const { locale, path } = await requestLocale();
  return {
    ...siteCopy[locale],
    alternates: { languages: { bg: localizePath(path, "bg"), en: localizePath(path, "en") } },
    manifest: locale === "bg" ? "/manifest.webmanifest" : "/manifest.webmanifest?lang=en",
    icons: { icon: "/icon-192.png", apple: "/icon-192.png" },
  };
}

export const viewport: Viewport = {
  width: "device-width", initialScale: 1, themeColor: "#8e93a5", viewportFit: "cover",
};

export default async function Root({ children }: { children: ReactNode }) {
  const { locale } = await requestLocale();
  return <html lang={locale}><body><LocaleProvider initial={locale}><Shell>{children}</Shell><Pwa/></LocaleProvider></body></html>;
}
