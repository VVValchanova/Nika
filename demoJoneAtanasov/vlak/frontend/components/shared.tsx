"use client";

import { useRailCopy, useTranslations } from "./locale";

import Link from "./locale";
import { AlertCircle, LogIn } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { api, message } from "../lib/api";

export function useResource<T>(path?: string, revision = 0) {
  const key = path ? `${revision}:${path}` : "";
  const [result, setResult] = useState<{ key: string; value?: T; error?: string }>({ key: "" });
  useEffect(() => {
    if (!path) return;
    let active = true;
    api<T>(path).then(value => {
      if (active) setResult({key, value});
    }).catch(error => {
      if (active) setResult({key, error: message(error)});
    });
    return () => { active = false; };
  }, [key, path]);
  return result.key === key ? result : { key };
}

export function Heading({ title, children }: { title: string; children?: ReactNode }) {
  return <header className="heading"><h1>{title}</h1>{children && <p>{children}</p>}</header>;
}

export function Notice({ children }: { children: ReactNode }) {
  const display = useRailCopy();
  return <p className="notice" role="alert"><AlertCircle size={20} aria-hidden="true" /><span>{typeof children === "string" ? display(children) : children}</span></p>;
}

export function Loading() {
  const t = useTranslations();
  return <div className="skeletons" role="status" aria-label={t("ui.loading-292")}><i/><i/><i/></div>;
}

export function SignIn({ next }: { next: string }) {
  const t = useTranslations();
  return <section className="panel empty">
    <LogIn aria-hidden="true" size={28}/>
    <h2>{t("ui.sign-in-to-your-account")}</h2>
    <p>{t("ui.you-will-return-to-this")}</p>
    <Link className="button" href={`/login?next=${encodeURIComponent(next)}`}>{t("ui.sign-in")}</Link>
  </section>;
}

export function Status({ children, tone = "" }: { children: ReactNode; tone?: string }) {
  return <span className={`status ${tone}`}>{children}</span>;
}
