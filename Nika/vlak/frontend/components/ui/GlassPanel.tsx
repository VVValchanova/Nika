"use client";
/*
 * GlassPanel — a raised surface lit from above (inner top highlight + long soft shadow).
 * `spotlight` adds a cursor-following light on desktop pointers only.
 */
import type { HTMLAttributes, PointerEvent } from "react";

export function GlassPanel({ spotlight, className = "", as: Tag = "div", ...rest }:
  HTMLAttributes<HTMLElement> & { spotlight?: boolean; as?: "div" | "section" | "article" | "aside" }) {
  const move = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--spot-x", `${event.clientX - box.left}px`);
    event.currentTarget.style.setProperty("--spot-y", `${event.clientY - box.top}px`);
  };
  return <Tag className={`glass ${spotlight ? "glass-spot" : ""} ${className}`} onPointerMove={spotlight ? move : undefined} {...rest}/>;
}
