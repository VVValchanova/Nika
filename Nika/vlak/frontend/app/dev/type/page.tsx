/*
 * /dev/type — typeface specimen used to choose the „Нишка“ UI font (development builds only).
 * Each candidate renders the same Bulgarian lines at 16 px and 96 px with Bulgarian forms on.
 */
import { notFound } from "next/navigation";
import "@fontsource-variable/onest/wght.css";
import "@fontsource-variable/golos-text/wght.css";
import "@fontsource-variable/inter-tight/wght.css";
import "@fontsource-variable/unbounded/wght.css";

const families = ["Geologica Variable", "Onest Variable", "Golos Text Variable", "Inter Tight Variable", "Unbounded Variable"];
const line = "Следваща спирка: Пловдив, перон 3, коловоз 5 — 08:10";
const pangram = "Жълта линия ѝ дължи: д, л, ж, ф, й, ц, щ";

export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return <div style={{ display: "grid", gap: 48, padding: "96px 16px" }} lang="bg">
    {families.map(family => <section key={family} style={{ fontFamily: `"${family}"`, display: "grid", gap: 10 }}>
      <p style={{ fontFamily: "var(--font-mono)", fontSize: 13, color: "var(--text-muted)" }}>{family}</p>
      <p style={{ fontSize: 16, fontFeatureSettings: '"locl" 1' }}>{line}</p>
      <p style={{ fontSize: 16, fontFeatureSettings: '"locl" 1' }}>{pangram}</p>
      <p style={{ fontSize: 96, fontWeight: 300, lineHeight: .95, letterSpacing: "-.035em", fontFeatureSettings: '"locl" 1' }}>
        Следваща спирка: <b style={{ fontWeight: 700 }}>навсякъде.</b></p>
      <p style={{ fontSize: 16, fontFeatureSettings: '"locl" 0', color: "var(--text-muted)" }}>без locl: {pangram}</p>
    </section>)}
  </div>;
}
