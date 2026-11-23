"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api, message } from "../lib/api";
import type { Profile } from "../lib/types";
import { Heading, Notice } from "./shared";
import { useSession } from "./shell";

export function Auth({ register = false }: { register?: boolean }) {
  const router = useRouter();
  const query = useSearchParams();
  const { setUser } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const target = query.get("next") || "/profile";
  const next = target.startsWith("/") && !target.startsWith("//") && !/[\\\u0000-\u0020]/.test(target)
    ? target : "/profile";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      if (register) await api("/auth/register", "POST", fields);
      const profile = await api<Profile>("/auth/login", "POST", { email: fields.email, password: fields.password });
      setUser(profile);
      router.replace(next);
    } catch (error) {
      setError(message(error));
    } finally {
      setBusy(false);
    }
  }

  return <>
    <Heading title={register ? "Регистрация" : "Вход"}>{register ? "Създайте акаунт във Влак+." : "Отворете профила и билетите си."}</Heading>
    <form className="panel form narrow" onSubmit={submit}>
      {register && <label>Име<input name="name" required maxLength={100} autoComplete="name"/></label>}
      <label>Имейл<input type="email" name="email" required maxLength={254} autoComplete="email"/></label>
      <label>Парола<input type="password" name="password" required minLength={register ? 12 : undefined} maxLength={128}
        autoComplete={register ? "new-password" : "current-password"}/></label>
      {register && <small>Използвайте поне 12 знака.</small>}
      {error && <Notice>{error}</Notice>}
      <button disabled={busy}>{busy ? "Изчакайте…" : register ? "Създай акаунт" : "Влез"}</button>
      <Link href={(register ? "/login" : "/register") + "?next=" + encodeURIComponent(next)}>
        {register ? "Вече имате акаунт? Влезте" : "Нов пътник? Регистрация"}
      </Link>
    </form>
  </>;
}
