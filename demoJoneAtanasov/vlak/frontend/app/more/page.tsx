"use client";

import Link from "next/link";
import { BookOpen, ChevronRight, CircleHelp, Download, MessageSquarePlus, Newspaper, ScanLine, Shield, UserRound } from "lucide-react";
import { Heading } from "../../components/shared";
import { useSession } from "../../components/shell";

export default function Page() {
  const { user } = useSession();
  const items = [
    [user ? "/profile" : "/login", user ? "Профил" : "Вход и регистрация", UserRound],
    ["/news", "Новини", Newspaper], ["/info", "Инфо център", CircleHelp],
    ["/guide", "Ръководство", BookOpen], ["/reports", "Сигнали", MessageSquarePlus],
    ["/assistant", "Помощник", CircleHelp],
    ["/install", "Инсталиране", Download],
    ...(user?.role === "conductor" || user?.role === "admin" ? [["/scanner", "Сканиране", ScanLine] as const] : []),
    ...(user?.role === "admin" ? [["/admin", "Управление", Shield] as const] : []),
  ] as const;
  return <><Heading title="Още"/><div className="panel link-list">{items.map(([href, label, Icon]) =>
    <Link key={href} href={href}><Icon aria-hidden="true" size={20}/><strong>{label}</strong><ChevronRight aria-hidden="true" size={18}/></Link>
  )}</div></>;
}
