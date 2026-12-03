import { Clock3, Ellipsis, House, Radar, Ticket, type LucideIcon } from "lucide-react";

export type NavItem = readonly [href: string, label: string, Icon: LucideIcon];

export const mainNav: readonly NavItem[] = [
  ["/", "Начало", House], ["/timetable", "Разписание", Clock3],
  ["/tickets", "Билети", Ticket], ["/radar", "Радар", Radar], ["/more", "Още", Ellipsis],
];

export const isCurrent = (pathname: string) => (href: string) =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
