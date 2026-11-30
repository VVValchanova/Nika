"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { spotlight } from "./spotlight";

export function Bento({ children, label }: { children: ReactNode; label?: string }) {
  return <div className="bento" aria-label={label}>{children}</div>;
}

/** A linked tile with a cursor-following light. `art` is the decorative illustration. */
export function BentoCard({ href, title, children, art, size = "sm", eyebrow }: {
  href: string; title: string; children?: ReactNode; art?: ReactNode; size?: "sm" | "lg" | "wide"; eyebrow?: ReactNode;
}) {
  return <Link href={href} className={`bento-card bento-${size}`} onPointerMove={spotlight}>
    <div className="bento-art" aria-hidden="true">{art}</div>
    <div className="bento-copy">
      {eyebrow && <span className="eyebrow">{eyebrow}</span>}
      <h3>{title}</h3>
      {children && <p>{children}</p>}
    </div>
    <ArrowUpRight className="bento-arrow" size={20} aria-hidden="true"/>
  </Link>;
}
