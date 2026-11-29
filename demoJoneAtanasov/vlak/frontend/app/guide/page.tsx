"use client";

import { useTranslations } from "../../components/locale";

import Link from "../../components/locale";
import { Heading } from "../../components/shared";

export default function Page() {
  const t = useTranslations();
  return <><Heading title={t("ui.guide")}>{t("ui.steps-for-passengers-and-conductors")}</Heading>
    <article className="panel prose"><ol className="guide">
      <li><h2>{t("ui.find-a-train")}</h2><p>{t("ui.open")} <Link href="/timetable">{t("ui.timetable")}</Link>{t("ui.choose-two-stations-and-a")}</p></li>
      <li><h2>{t("ui.buy-and-show-a-ticket")}</h2><p>{t("ui.choose-a-train-sign-in")} <Link href="/tickets">{t("ui.my-tickets")}</Link>.</p></li>
      <li><h2>{t("ui.check-a-qr-code")}</h2><p>{t("ui.sign-in-as-a-conductor")} <Link href="/scanner">{t("ui.scan-screen")}</Link> {t("ui.enter-the-date-and-service")}</p></li>
      <li><h2>{t("ui.submit-a-report")}</h2><p>{t("ui.choose-a-category-and-describe")} <Link href="/reports">{t("ui.reports-47")}</Link>{t("ui.the-status-and-tracking-number")}</p></li>
    </ol></article></>;
}
