import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/geologica/wght.css";
import "@fontsource-variable/jetbrains-mono/wght.css";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/primitives.css";
import "./styles/motion.css";
import "./styles/shell.css";
import "./styles/content.css";
import "./styles/map.css";
import "./styles/home.css";
import "./styles/home-sections.css";
import { themeScript } from "../lib/theme-script";
import { Shell } from "../components/shell";
import { Pwa } from "../components/pwa";

export const metadata: Metadata = {
  title: "Nika | Железопътни пътувания",
  description: "Разписания, електронни билети и полезна информация за пътуването с влак.",
  manifest: "/manifest.webmanifest",
  icons: { icon: [{ url: "/favicon.png", sizes: "48x48" }, { url: "/icon-192.png", sizes: "192x192" }], apple: "/apple-touch-icon.png" },
  openGraph: { title: "Nika · Следваща спирка: навсякъде.", description: "Разписания, електронни билети и проверка с QR код.",
    images: [{ url: "/og.png", width: 1200, height: 630 }], locale: "bg_BG", type: "website" },
};

export const viewport: Viewport = {
  width: "device-width", initialScale: 1, themeColor: [{ media: "(prefers-color-scheme: dark)", color: "#0B0D2B" }, { media: "(prefers-color-scheme: light)", color: "#EAF6F5" }], viewportFit: "cover",
};

export default function Root({ children }: { children: ReactNode }) {
  return <html lang="bg" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: themeScript }}/></head><body><Pwa><Shell>{children}</Shell></Pwa></body></html>;
}
