import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/", name: "Nika", short_name: "Nika", lang: "bg",
    description: "Разписания, електронни билети и информация за пътниците.",
    start_url: "/", scope: "/", display: "standalone",
    theme_color: "#0a1114", background_color: "#f4f5ef",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
