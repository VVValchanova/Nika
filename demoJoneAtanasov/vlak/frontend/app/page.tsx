import Link from "next/link";
import { Bell, ChevronRight, Radar, Ticket } from "lucide-react";
import { HomePlanner } from "../components/home-planner";

export default function Home() {
  return <>
    <section className="rail-hero" aria-labelledby="welcome">
      <div><h1 id="welcome">Накъде пътувате?</h1>
        <p>Намерете влак и планирайте пътя си през България.</p></div>
    </section>
    <HomePlanner/>
    <section className="home-links" aria-label="Бързи връзки">
      <Link href="/tickets"><Ticket aria-hidden="true"/><div><strong>Моите билети</strong><span>Отворете билета си за проверка</span></div><ChevronRight aria-hidden="true"/></Link>
      <Link href="/radar"><Radar aria-hidden="true"/><div><strong>Радар на влаковете</strong><span>Вижте позиции, гари и закъснения</span></div><ChevronRight aria-hidden="true"/></Link>
    </section>
    <section className="announcement">
      <Bell size={22} aria-hidden="true"/>
      <div><h2>Съобщения за пътуването</h2>
        <p>Разписанията и позициите във Влак+ са демонстрационни.</p>
        <Link href="/news">Вижте съобщенията</Link>
      </div>
    </section>
  </>;
}
