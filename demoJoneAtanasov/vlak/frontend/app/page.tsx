import Link from "next/link";
import { ArrowUpRight, Info, MessageCircle, Radar, Ticket } from "lucide-react";
import { HomePlanner } from "../components/home-planner";

export default function Home() {
  return <div className="nika-home">
    <HomePlanner>
      <header className="route-intro">
        <h1>С влак през<span>България.</span></h1>
        <p>Избери две гари, виж спирките на картата и намери влак.</p>
      </header>
    </HomePlanner>
    <section className="travel-board" aria-labelledby="travel-board-heading">
      <h2 id="travel-board-heading">По пътя</h2>
      <div className="travel-links">
        <Link href="/radar"><Radar aria-hidden="true"/><div><strong>Радар</strong><span>Виж влаковете на картата</span></div><ArrowUpRight aria-hidden="true"/></Link>
        <Link href="/tickets"><Ticket aria-hidden="true"/><div><strong>Моите билети</strong><span>Отвори електронен билет и QR код</span></div><ArrowUpRight aria-hidden="true"/></Link>
        <Link href="/assistant"><MessageCircle aria-hidden="true"/><div><strong>Помощник Nika</strong><span>Попитай за пътуване или билет</span></div><ArrowUpRight aria-hidden="true"/></Link>
      </div>
    </section>
    <aside className="travel-notice" aria-label="Информация за услугата">
      <Info size={20} aria-hidden="true"/>
      <p>Разписанията и покупката на билети са демонстрационни.</p>
      <Link href="/news">Съобщения <ArrowUpRight size={18} aria-hidden="true"/></Link>
    </aside>
  </div>;
}
