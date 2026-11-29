"use client";

import { useTranslations } from "../../components/locale";

import Link from "../../components/locale";
import { BookOpen, ChevronRight, CircleHelp, Download, MessageSquarePlus, Newspaper, ScanLine, Shield, UserRound } from "lucide-react";
import { Heading } from "../../components/shared";
import { useSession } from "../../components/shell";

export default function Page() {
  const t = useTranslations();
  const { user } = useSession();
  const items = [
    [user ? "/profile" : "/login", user ? t("ui.profile") : t("ui.sign-in-and-register"), UserRound],
    ["/news", t("ui.news"), Newspaper], ["/info", t("ui.information-centre"), CircleHelp],
    ["/guide", t("ui.guide"), BookOpen], ["/reports", t("ui.reports"), MessageSquarePlus],
    ["/assistant", t("ui.assistant"), CircleHelp],
    ["/install", t("ui.install"), Download],
    ...(user?.role === "conductor" || user?.role === "admin" ? [["/scanner", t("ui.scan"), ScanLine] as const] : []),
    ...(user?.role === "admin" ? [["/admin", t("ui.administration"), Shield] as const] : []),
  ] as const;
  return <><Heading title={t("ui.more")}/><div className="panel link-list">{items.map(([href, label, Icon]) =>
    <Link key={href} href={href}><Icon aria-hidden="true" size={20}/><strong>{label}</strong><ChevronRight aria-hidden="true" size={18}/></Link>
  )}</div></>;
}
