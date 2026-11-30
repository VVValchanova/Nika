import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/manrope";
import "./globals.css";
import "./identity.css";
import "./planner.css";
import "./express.css";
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
  width: "device-width", initialScale: 1, themeColor: "#191429", viewportFit: "cover",
};

export default function Root({ children }: { children: ReactNode }) {
  return <html lang="bg" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: themeScript }}/></head><body><Pwa><Shell>{children}</Shell></Pwa></body></html>;
}
