import Link from "next/link";
import { ArrowDown, ArrowUpRight, MessageCircle, Radar, Ticket } from "lucide-react";
import { HomePlanner } from "../components/home-planner";

export default function Home() {
  return <div className="nika-home">
    <HomePlanner>
      <section className="rail-hero" aria-labelledby="welcome">
        <div className="rail-hero-copy"><h1 id="welcome">Следваща спирка<span>България.</span></h1>
          <p>От първия влак до последната гара. Планирай своето пътуване с Nika.</p>
          <a className="rail-hero-action" href="#trip-planner">Към разписанието <ArrowDown size={18} aria-hidden="true"/></a>
        </div>
      </section>
    </HomePlanner>
    <section className="travel-board" aria-labelledby="travel-board-heading">
      <h2 id="travel-board-heading" className="scroll-heading">По пътя</h2>
      <div className="travel-links">
        <Link href="/radar"><Radar aria-hidden="true"/><div><strong>Радар</strong><span>Виж влаковете на картата</span></div><ArrowUpRight aria-hidden="true"/></Link>
        <Link href="/tickets"><Ticket aria-hidden="true"/><div><strong>Моите билети</strong><span>Отвори електронен билет и QR код</span></div><ArrowUpRight aria-hidden="true"/></Link>
        <Link href="/assistant"><MessageCircle aria-hidden="true"/><div><strong>Помощник Nika</strong><span>Попитай за пътуване или билет</span></div><ArrowUpRight aria-hidden="true"/></Link>
      </div>
    </section>
    <section className="travel-notice" aria-labelledby="travel-notice-heading">
      <div><h2 id="travel-notice-heading" className="scroll-heading">Съобщения за пътуването</h2>
        <p>Планирането и покупката на билети в Nika са демонстрационни.</p></div>
      <Link href="/news">Към съобщенията <ArrowUpRight size={18} aria-hidden="true"/></Link>
    </section>
  </div>;
}
