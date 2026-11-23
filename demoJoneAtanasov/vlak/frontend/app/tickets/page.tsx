"use client";

import { TicketList } from "../../components/sales";
import { Heading, Loading, SignIn } from "../../components/shared";
import { useSession } from "../../components/shell";

export default function Page() {
  const { user, pending } = useSession();
  return <><Heading title="Моите билети">Отворете електронния билет и покажете QR кода при проверка.</Heading>
    {pending ? <Loading/> : user ? <TicketList/> : <SignIn next="/tickets"/>}
  </>;
}
