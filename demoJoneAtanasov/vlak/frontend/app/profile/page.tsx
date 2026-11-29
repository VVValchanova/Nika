"use client";

import { useTranslations } from "../../components/locale";

import { useRouter } from "../../components/locale";
import { useState } from "react";
import { api, message } from "../../lib/api";
import { TicketList } from "../../components/sales";
import { Heading, Loading, Notice, SignIn, Status } from "../../components/shared";
import { roleLabels, useSession } from "../../components/shell";

export default function Page() {
  const t = useTranslations();
  const { user, pending, setUser } = useSession();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function logout() {
    setBusy(true);
    try {
      await api("/auth/logout", "POST");
      setUser(null);
      router.replace("/");
    } catch (error) {
      setError(message(error));
    } finally {
      setBusy(false);
    }
  }
  return <><Heading title={t("ui.profile")}/>{pending ? <Loading/> : !user ? <SignIn next="/profile"/> : <>
    <section className="panel profile">
      <div><h2>{user.name}</h2><p>{user.email}</p><Status>{t(roleLabels[user.role])}</Status></div>
      <button className="secondary" onClick={logout} disabled={busy}>{t("ui.sign-out")}</button>
      {error && <Notice>{error}</Notice>}
    </section>
    <TicketList profile/>
  </>}</>;
}
