import "./globals.css";
export const metadata = { title: "Влак+", description: "Билети, влакове на живо и помощник" };
export const viewport = { width: "device-width", initialScale: 1, themeColor: "#EEF0F6" };
export default function Root({ children }) {
  return (<html lang="bg"><head>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link href="https://fonts.googleapis.com/css2?family=Unbounded:wght@500;700&family=Manrope:wght@400;600;800&display=swap" rel="stylesheet" />
  </head><body>{children}</body></html>);
}
