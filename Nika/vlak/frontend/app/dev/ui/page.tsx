/* /dev/ui — the „Нишка“ living style guide (development builds only, not in the navigation). */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DevGallery } from "../../../components/dev-gallery";
import "./gallery.css";

export const metadata: Metadata = { title: "Нишка · компоненти", robots: { index: false, follow: false } };

export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return <DevGallery/>;
}
