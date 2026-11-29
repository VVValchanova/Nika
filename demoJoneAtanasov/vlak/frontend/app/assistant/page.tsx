"use client";

import { useTranslations } from "../../components/locale";

import { PassengerChat } from "../../components/passenger-chat";
import { Heading } from "../../components/shared";

export default function Page() {
  const t = useTranslations();
  return <>
    <Heading title={t("ui.nika-assistant")}>{t("ui.demo-timetables-tickets-and-train")}</Heading>
    <section className="chat-page panel" aria-label={t("ui.nika-assistant")}><PassengerChat/></section>
  </>;
}
