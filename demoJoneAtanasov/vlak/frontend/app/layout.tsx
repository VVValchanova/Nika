import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/onest/wght.css";
import "@fontsource-variable/jetbrains-mono/wght.css";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/ui.css";
import "./styles/shell.css";
import "./styles/map.css";
import "./styles/home.css";
import "./styles/screens.css";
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
  width: "device-width", initialScale: 1, themeColor: "#07080A", viewportFit: "cover",
};

export default function Root({ children }: { children: ReactNode }) {
  return <html lang="bg" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: themeScript }}/></head><body><Pwa><Shell>{children}</Shell></Pwa></body></html>;
}
