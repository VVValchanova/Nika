import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { isLocale, siteCopy } from "../lib/locale";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const value = (await headers()).get("x-nika-locale");
  const locale = isLocale(value) ? value : "bg";
  return {
    id: "/", name: "Nika", short_name: "Nika", lang: locale,
    description: siteCopy[locale].description,
    start_url: "/" + locale, scope: "/", display: "standalone",
    theme_color: "#8e93a5", background_color: "#868ca3",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
