/*
 * BoardingPass — the hero object of the product: a printed pass in warm paper and ink
 * (same in both themes, so it reads in sunlight and scans reliably). Perforated stub on
 * the right (below on phones), route thread between the times. Used/refunded/expired
 * passes are visibly "punched". Keeps `.ticket-details` for the browser tests.
 */
import type { ReactNode } from "react";

export type PassData = {
  from: string; to: string; leave: string; arrive: string; date: string; trains: string;
  klass: number; seat?: string; price: string; name: string; transfer?: string;
};

export function BoardingPass({ pass, status, punched, stub, footer }: {
  pass: PassData; status: ReactNode; punched?: string; stub?: ReactNode; footer?: ReactNode;
}) {
  return <div className="boarding-pass" data-punched={punched ? true : undefined}>
    <div className="bp-body ticket-details">
      <div className="bp-head"><span className="bp-brand">Nika · електронен билет</span>{status}</div>
      <div className="bp-route">
        <div><time>{pass.leave}</time><strong>{pass.from}</strong></div>
        <span className="bp-thread" aria-hidden="true"><i/><b/><i/></span>
        <div className="bp-end"><time>{pass.arrive}</time><strong>{pass.to}</strong></div>
      </div>
      <dl className="bp-facts">
        <div><dt>Дата</dt><dd>{pass.date}</dd></div>
        <div><dt>Влак</dt><dd><code>{pass.trains}</code></dd></div>
        <div><dt>Клас</dt><dd>{pass.klass}</dd></div>
        <div><dt>Място</dt><dd>{pass.seat || "Свободно"}</dd></div>
        <div><dt>Пътник</dt><dd><strong>{pass.name}</strong></dd></div>
        <div><dt>Цена</dt><dd>{pass.price}</dd></div>
      </dl>
      {pass.transfer && <p className="bp-note">{pass.transfer}</p>}
      {footer}
    </div>
    <div className="bp-stub">
      {punched && <span className="bp-punch">{punched}</span>}
      {stub}
    </div>
  </div>;
}
