"use client";
/*
 * NetworkStatic — the SVG fallback for NetworkField: the same threads, no WebGL, no animation.
 * Used on low-end devices, without WebGL2, on phones for auth pages, and as a still illustration.
 */
import { useEffect, useRef, useState } from "react";
import type { Line, Station } from "../../lib/types";
import { buildThreads, type Frame } from "./network-geometry";

type Props = {
  stations: Station[]; lines: Line[]; route?: string[]; state?: "idle" | "route" | "delay";
  focus?: Frame["focus"]; className?: string;
};

export function NetworkStatic({ stations, lines, route = [], state = "idle", focus = "right", className = "" }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const ready = size.width > 0 && stations.length > 0;
  const { threads, nodes } = ready ? buildThreads(stations, lines, route, { ...size, focus }) : { threads: [], nodes: [] };
  const path = (points: number[][]) => points.map(([x, y], index) => `${index ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
  const id = `thread-${state}`;

  return <div ref={box} className={`network-static ${className}`} data-state={state} aria-hidden="true">
    {ready && <svg viewBox={`0 0 ${size.width} ${size.height}`} width={size.width} height={size.height}>
      <defs>
        <linearGradient id={id} x1="0" x2="1">
          <stop offset="0" stopColor="var(--thread-1)"/><stop offset=".5" stopColor="var(--thread-2)"/><stop offset="1" stopColor="var(--thread-3)"/>
        </linearGradient>
      </defs>
      {threads.map((thread, index) => <path key={index} d={path(thread.points)} fill="none"
        className={`ns-${thread.kind}`} stroke={thread.kind === "route" ? (state === "delay" ? "var(--delay-solid)" : `url(#${id})`) : undefined}/>)}
      {nodes.map(node => <circle key={node.name} cx={node.at[0]} cy={node.at[1]} r={node.lit && route.length > 1 ? 4 : 2}
        className={node.lit && route.length > 1 ? "ns-node-lit" : "ns-node"}/>)}
    </svg>}
  </div>;
}
