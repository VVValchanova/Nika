"use client";

import { useTranslations } from "./locale";

import Link from "./locale";
import { useRouter } from "./locale";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api, message } from "../lib/api";
import type { Profile } from "../lib/types";
import { Heading, Notice } from "./shared";
import { useSession } from "./shell";

export function Auth({ register = false }: { register?: boolean }) {
  const t = useTranslations();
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
    <Heading title={register ? t("ui.register") : t("ui.sign-in")}>{register ? t("ui.create-a-nika-account") : t("ui.open-your-profile-and-tickets")}</Heading>
    <form className="panel form narrow" onSubmit={submit}>
      {register && <label>{t("ui.name")}<input name="name" required maxLength={100} autoComplete="name"/></label>}
      <label>{t("ui.email")}<input type="email" name="email" required maxLength={254} autoComplete="email"/></label>
      <label>{t("ui.password")}<input type="password" name="password" required minLength={register ? 12 : undefined} maxLength={128}
        autoComplete={register ? "new-password" : "current-password"}/></label>
      {register && <small>{t("ui.use-at-least-12-characters")}</small>}
      {error && <Notice>{error}</Notice>}
      <button disabled={busy}>{busy ? t("ui.please-wait") : register ? t("ui.create-account") : t("ui.sign-in-175")}</button>
      <Link href={(register ? "/login" : "/register") + "?next=" + encodeURIComponent(next)}>
        {register ? t("ui.already-have-an-account-sign") : t("ui.new-passenger-register")}
      </Link>
    </form>
  </>;
}
