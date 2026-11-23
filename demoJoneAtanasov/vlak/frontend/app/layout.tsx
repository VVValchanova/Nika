import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/manrope";
import "./globals.css";
import { Shell } from "../components/shell";
import { Pwa } from "../components/pwa";

export const metadata: Metadata = {
  title: "Влак+ | Железопътни пътувания",
  description: "Разписания, електронни билети и полезна информация за пътуването с влак.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon-192.png", apple: "/icon-192.png" },
};

export const viewport: Viewport = {
  width: "device-width", initialScale: 1, themeColor: "#0d2136", viewportFit: "cover",
};

export default function Root({ children }: { children: ReactNode }) {
  return <html lang="bg"><body><Shell>{children}</Shell><Pwa/></body></html>;
}
