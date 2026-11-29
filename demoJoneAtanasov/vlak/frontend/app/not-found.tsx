"use client";

import { useTranslations } from "../components/locale";

import Link from "../components/locale";
import { Route } from "lucide-react";
import { Heading } from "../components/shared";

export default function NotFound() {
  const t = useTranslations();
  return <>
    <Heading title={t("ui.page-not-found")}>{t("ui.check-the-address-or-return")}</Heading>
    <Link href="/" className="button"><Route size={18} aria-hidden="true"/>{t("ui.back-to-home")}</Link>
  </>;
}
