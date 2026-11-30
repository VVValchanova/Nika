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
import { themeScript } from "../lib/theme-script";
import { Shell } from "../components/shell";
import { Pwa } from "../components/pwa";

export const metadata: Metadata = {
  title: "Nika | Железопътни пътувания",
  description: "Разписания, електронни билети и полезна информация за пътуването с влак.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon-192.png", apple: "/icon-192.png" },
};

export const viewport: Viewport = {
  width: "device-width", initialScale: 1, themeColor: [{ media: "(prefers-color-scheme: dark)", color: "#06070B" }, { media: "(prefers-color-scheme: light)", color: "#F5F3EE" }], viewportFit: "cover",
};

export default function Root({ children }: { children: ReactNode }) {
  return <html lang="bg" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: themeScript }}/></head><body><Pwa><Shell>{children}</Shell></Pwa></body></html>;
}
