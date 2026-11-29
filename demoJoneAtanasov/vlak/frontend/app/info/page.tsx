"use client";

import { useRailCopy, useTranslations } from "../../components/locale";

import Link from "../../components/locale";
import { MapPin } from "lucide-react";
import { Heading, Loading, Notice, useResource } from "../../components/shared";
import type { Station } from "../../lib/types";

export default function Page() {
  const t = useTranslations();
  const display = useRailCopy();
  const stations = useResource<Station[]>("/stations");
  return <>
    <Heading title={t("ui.information-centre")}>{t("ui.stations-fares-contact-details-and")}</Heading>
    <section className="panel prose"><h2>{t("ui.stations-in-the-timetable")}</h2>
      {stations.error ? <Notice>{stations.error}</Notice> : !stations.value ? <Loading/> :
        <ul className="station-list">{stations.value.map(station => <li key={station.name}><MapPin size={16} aria-hidden="true"/>{display(station.name)}</li>)}</ul>}
    </section>
    <section className="panel prose"><h2>{t("ui.fares")}</h2>
      <p>{t("ui.choose-first-or-second-class")}</p>
    </section>
    <section className="panel prose"><h2>{t("ui.frequently-asked-questions")}</h2>
      <details><summary>{t("ui.where-is-my-digital-ticket")}</summary><p>{t("ui.sign-in-and-open")} <Link href="/tickets">{t("ui.my-tickets")}</Link>.</p></details>
      <details><summary>{t("ui.can-i-use-my-ticket")}</summary><p>{t("ui.these-are-demonstration-tickets-buy")}</p></details>
      <details><summary>{t("ui.how-do-i-return-an")}</summary><p>{t("ui.open-the-ticket-and-choose")}</p></details>
      <details><summary>{t("ui.can-a-conductor-check-a")}</summary><p>{t("ui.ticket-checks-require-a-connection")}</p></details>
    </section>
    <section className="panel prose"><h2>{t("ui.contacts-and-notices")}</h2>
      <p>{t("ui.to-report-a-problem-with")} <Link href="/reports">{t("ui.the-report-form")}</Link>{t("ui.for-actual-services-and-journeys")} <a href="https://www.bdz.bg/">{t("ui.the-bdz-website")}</a>.</p>
      <Link href="/news">{t("ui.notices-in-nika")}</Link>
    </section>
  </>;
}
