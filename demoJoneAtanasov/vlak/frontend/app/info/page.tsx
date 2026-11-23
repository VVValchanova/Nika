"use client";

import Link from "next/link";
import { MapPin } from "lucide-react";
import { Heading, Loading, Notice, useResource } from "../../components/shared";
import type { Station } from "../../lib/types";

export default function Page() {
  const stations = useResource<Station[]>("/stations");
  return <>
    <Heading title="Инфо център">Гари, тарифи, контакти и отговори на често задавани въпроси.</Heading>
    <section className="panel prose"><h2>Гари в разписанието</h2>
      {stations.error ? <Notice>{stations.error}</Notice> : !stations.value ? <Loading/> :
        <ul className="station-list">{stations.value.map(station => <li key={station.name}><MapPin size={16} aria-hidden="true"/>{station.name}</li>)}</ul>}
    </section>
    <section className="panel prose"><h2>Тарифи</h2>
      <p>Можете да изберете първа или втора класа. Цената зависи от курса и броя пътници. Вижте крайната цена в прегледа на поръчката.</p>
    </section>
    <section className="panel prose"><h2>Често задавани въпроси</h2>
      <details><summary>Къде е електронният ми билет?</summary><p>Влезте в профила си и отворете <Link href="/tickets">„Моите билети“</Link>.</p></details>
      <details><summary>Мога ли да използвам билета за реален влак?</summary><p>Билетите са демонстрационни. За реално пътуване купете билет от оператора.</p></details>
      <details><summary>Как да върна неизползван билет?</summary><p>Отворете билета и изберете „Върни билета“. За тестово плащане няма възстановяване на реални средства.</p></details>
      <details><summary>Може ли кондукторът да провери без интернет?</summary><p>Проверката изисква връзка със сървъра.</p></details>
    </section>
    <section className="panel prose"><h2>Контакти и съобщения</h2>
      <p>За проблем с Влак+ използвайте <Link href="/reports">формата за сигнал</Link>. За реални курсове и обслужване използвайте <a href="https://www.bdz.bg/">сайта на БДЖ</a>.</p>
      <Link href="/news">Съобщения във Влак+</Link>
    </section>
  </>;
}
