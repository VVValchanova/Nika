"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Heading, Loading, Notice, SignIn } from "../../components/shared";
import { useSession } from "../../components/shell";
import { api, ApiError, message } from "../../lib/api";

type Payment = { status: "pending" | "paid" | "expired"; checkout_url: string | null };

function StatusContent() {
  const query = useSearchParams();
  const order = query.get("order") ?? "";
  const cancelled = query.get("cancelled") === "1";
  const { user, pending } = useSession();
  return <>
    <Heading title="Статус на плащането"/>
    {!order ? <Notice>Липсва номер на поръчката.</Notice> : pending ? <Loading/> :
      user ? <OrderPayment key={order} order={order} cancelled={cancelled}/> :
        <SignIn next={"/payment-status?" + query.toString()}/>}
  </>;
}

function OrderPayment({ order, cancelled }: { order: string; cancelled: boolean }) {
  const [payment, setPayment] = useState<Payment>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const path = "/payments/stripe/" + encodeURIComponent(order);
  const terminal = !!payment && payment.status !== "pending";
  useEffect(() => {
    if (terminal) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function read() {
      try {
        const result = await api<Payment>(path);
        if (!active) return;
        setPayment(previous => previous?.status === "paid" || previous?.status === "expired" ? previous : result);
        setError("");
        if (result.status === "pending") timer = setTimeout(read, 3000);
      } catch (error) {
        if (!active) return;
        setError(message(error));
        if (!(error instanceof ApiError) || error.status === 0 || error.status >= 500) {
          timer = setTimeout(read, 5000);
        }
      }
    }
    void read();
    return () => { active = false; clearTimeout(timer); };
  }, [path, terminal]);

  async function update(action: "refresh" | "cancel") {
    setBusy(true);
    setError("");
    try {
      setPayment(await api<Payment>(path + "/" + action, "POST"));
    } catch (error) {
      setError(message(error));
    } finally {
      setBusy(false);
    }
  }

  return <section className="panel form">
    {error && <Notice>{error}</Notice>}
    {!payment && !error && <Loading/>}
    {payment?.status === "paid" && <>
      <h2 role="status">Плащането е потвърдено</h2>
      <p>Билетите са издадени и са налични в профила ти.</p>
      <div className="actions"><Link href="/tickets" className="button button-primary">Моите билети</Link></div>
    </>}
    {payment?.status === "expired" && <>
      <h2 role="status">Плащането е прекратено</h2>
      <p>Местата са освободени.</p>
      <div className="actions"><Link href="/timetable" className="button button-primary">Към разписанието</Link></div>
    </>}
    {payment?.status === "pending" && <>
      <h2 role="status">{cancelled ? "Плащането още е отворено" : "Очакваме потвърждение от Stripe"}</h2>
      <p>Билетите ще бъдат издадени след получаване на плащането.</p>
      <div className="actions">
        {payment.checkout_url && <a className="button button-primary" href={payment.checkout_url}>Продължи към Stripe</a>}
        <button type="button" className="button button-secondary" disabled={busy} onClick={() => void update("refresh")}>Провери отново</button>
        <button type="button" className="button button-secondary" disabled={busy} onClick={() => void update("cancel")}>Прекрати плащането</button>
      </div>
    </>}
    {!payment && error && <div className="actions">
      <button type="button" className="button button-secondary" disabled={busy} onClick={() => void update("refresh")}>Провери отново</button>
    </div>}
  </section>;
}

export default function PaymentStatus() {
  return <Suspense fallback={<Loading/>}><StatusContent/></Suspense>;
}
