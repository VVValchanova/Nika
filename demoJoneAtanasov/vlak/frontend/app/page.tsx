import Link from "next/link";
import { Bell, ChevronRight, Radar, Ticket } from "lucide-react";
import { SearchForm } from "../components/timetable";

export default function Home() {
  return <>
    <section className="hero" aria-labelledby="welcome">
      <div><h1 id="welcome">Накъде пътувате?</h1>
        <p>Проверете разписанието и вземете билета си за следващия влак.</p></div>
    </section>
    <section className="home-search" aria-labelledby="search-heading">
      <h2 id="search-heading">Търсене на пътуване</h2>
      <SearchForm/>
    </section>
    <section className="home-links" aria-label="Бързи връзки">
      <Link href="/tickets"><Ticket aria-hidden="true"/><div><strong>Моите билети</strong><span>Покажете електронния си билет</span></div><ChevronRight aria-hidden="true"/></Link>
      <Link href="/radar"><Radar aria-hidden="true"/><div><strong>Радар на влаковете</strong><span>Позиции и следващи гари</span></div><ChevronRight aria-hidden="true"/></Link>
    </section>
    <section className="announcement">
      <Bell size={22} aria-hidden="true"/>
      <div><h2>Съобщения за пътуването</h2>
        <p>Влак+ показва демонстрационни разписания и позиции.</p>
        <Link href="/news">Вижте съобщенията</Link>
      </div>
    </section>
  </>;
}
