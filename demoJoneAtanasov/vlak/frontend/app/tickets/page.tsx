"use client";

import { useTranslations } from "../../components/locale";

import { TicketList } from "../../components/sales";
import { Heading, Loading, SignIn } from "../../components/shared";
import { useSession } from "../../components/shell";

export default function Page() {
  const t = useTranslations();
  const { user, pending } = useSession();
  return <><Heading title={t("ui.my-tickets-163")}>{t("ui.open-the-digital-ticket-and")}</Heading>
    {pending ? <Loading/> : user ? <TicketList/> : <SignIn next="/tickets"/>}
  </>;
}
