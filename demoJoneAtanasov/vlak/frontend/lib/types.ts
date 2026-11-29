export type Profile = { name: string; email: string; role: "passenger" | "conductor" | "admin" };
export type Station = { name: string; lat: number; lon: number };
export type Line = { id: string; stops: string[] };
export type Leg = {
  id: string; course: string; line: string; dir: string; dep: string; from: string; to: string;
  leave: string; arrive: string; departure_at: string; arrival_at: string; minutes: number;
  delay: number; via: string[];
};
export type Trip = Leg & { legs: Leg[]; transfers: number; price1: number; price2: number };
export type Ticket = Trip & {
  code: string; name: string; date: string; klass: number; price: number; seat: string;
  order_id: string; status: "valid" | "used" | "refunded"; valid_until: string;
};
export type Article = { slug: string; title: string; category: string; summary: string; body: string; published: string };
export type ReportStatus = "received" | "reviewing" | "resolved";
export const reportStatuses = { received: "report.received", reviewing: "report.reviewing", resolved: "report.resolved" } as const;
export type Report = {
  reference: string; description: string; category: string; train?: string; station?: string;
  created_at: string; status: ReportStatus;
};
export type Schedule = {
  id: string; stops: [string, number][]; departures: string[]; delay: number; enabled: boolean;
};
