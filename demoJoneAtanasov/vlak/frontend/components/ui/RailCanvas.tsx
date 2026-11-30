"use client";

import { useEffect, useRef } from "react";
import { bulgaria } from "../../lib/rail-map";
import type { Line, Station } from "../../lib/types";

type Point = [number, number];
type Props = { stations: Station[]; lines: Line[]; route?: string[]; className?: string; align?: "right" | "center" };

/** Stops between `from` and `to` on the first line that serves both, else the raw list. */
export function routeStops(route: string[], lines: Line[]) {
  if (route.length !== 2) return route;
  const [from, to] = route;
  for (const line of lines) {
    const a = line.stops.indexOf(from), b = line.stops.indexOf(to);
    if (a >= 0 && b >= 0) return a < b ? line.stops.slice(a, b + 1) : line.stops.slice(b, a + 1).reverse();
  }
  return route;
}

function read() {
  const style = getComputedStyle(document.documentElement);
  const get = (name: string) => style.getPropertyValue(name).trim();
  return { line: get("--text-3"), accent: get("--accent"), text: get("--text"), dark: document.documentElement.dataset.theme !== "light" };
}

/**
 * The live rail network of Bulgaria, drawn from our own station coordinates:
 * thin lines, glowing dots travelling along them, the chosen route lit in signal blue.
 * Pauses off-screen and in hidden tabs; draws one static frame under reduced motion.
 */
export function RailCanvas({ stations, lines, route = [], className = "", align = "right" }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const routeKey = route.join("|");

  useEffect(() => {
    const element = canvas.current;
    if (!element || !stations.length) return;
    const context = element.getContext("2d");
    if (!context) return;
    const byName = new Map(stations.map(station => [station.name, station]));
    const paths = lines.map(line => line.stops.flatMap(name => byName.get(name) ? [byName.get(name)!] : []));
    const lit = routeStops(route, lines).flatMap(name => byName.get(name) ? [byName.get(name)!] : []);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let colors = read();
    let width = 0, height = 0, frame = 0, visible = true, start = performance.now();
    let project: (station: Station) => Point = () => [0, 0];
    let country = new Path2D();
    let matrix: HTMLCanvasElement | undefined;
    const rings = bulgaria.geometry.type === "Polygon" ? [bulgaria.geometry.coordinates] : bulgaria.geometry.coordinates;

    function layout() {
      const box = element!.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = box.width; height = box.height;
      element!.width = Math.round(width * ratio);
      element!.height = Math.round(height * ratio);
      context!.setTransform(ratio, 0, 0, ratio, 0, 0);
      const [west, east, south, north] = [22.3, 28.65, 41.2, 44.25];
      const squash = Math.cos(42.7 * Math.PI / 180);
      const narrow = width < 720;
      const areaW = narrow ? width * 1.05 : align === "right" ? width * .56 : width * .8;
      const areaH = narrow ? height * .3 : height * .72;
      const scale = Math.min(areaW / ((east - west) * squash), areaH / (north - south));
      const mapW = (east - west) * squash * scale, mapH = (north - south) * scale;
      const left = narrow ? (width - mapW) / 2 : align === "right" ? width - mapW - width * .05 : (width - mapW) / 2;
      const top = narrow ? height * .34 : (height - mapH) / 2 - height * .04;
      project = station => [left + (station.lon - west) * squash * scale, top + (north - station.lat) * scale];
      country = new Path2D();
      for (const polygon of rings) for (const ring of polygon) ring.forEach(([lon, lat], index) => {
        const [x, y] = project({ lon, lat, name: "" });
        if (index) country.lineTo(x, y); else country.moveTo(x, y);
      });
      paintMatrix();
    }

    /** LED dot-matrix inside the border, rendered once per layout/theme. */
    function paintMatrix() {
      matrix = document.createElement("canvas");
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      matrix.width = Math.round(width * ratio);
      matrix.height = Math.round(height * ratio);
      const ink = matrix.getContext("2d");
      if (!ink) return;
      ink.setTransform(ratio, 0, 0, ratio, 0, 0);
      ink.save();
      ink.clip(country);
      ink.fillStyle = colors.line;
      const step = width < 720 ? 9 : 11;
      for (let y = step / 2; y < height; y += step) for (let x = step / 2; x < width; x += step) {
        ink.globalAlpha = colors.dark ? .16 : .22;
        ink.fillRect(x, y, 1.2, 1.2);
      }
      ink.restore();
      ink.globalAlpha = colors.dark ? .5 : .45;
      ink.strokeStyle = colors.line;
      ink.lineWidth = 1;
      ink.stroke(country);
    }

    function along(points: Point[], progress: number): Point {
      const lengths = points.slice(1).map((point, index) => Math.hypot(point[0] - points[index][0], point[1] - points[index][1]));
      let distance = lengths.reduce((sum, value) => sum + value, 0) * progress;
      for (let index = 0; index < lengths.length; index++) {
        if (distance <= lengths[index]) {
          const t = lengths[index] ? distance / lengths[index] : 0;
          const a = points[index], b = points[index + 1];
          return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        }
        distance -= lengths[index];
      }
      return points[points.length - 1];
    }

    function glow(point: Point, radius: number, color: string, alpha: number) {
      const gradient = context!.createRadialGradient(point[0], point[1], 0, point[0], point[1], radius);
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, "transparent");
      context!.globalAlpha = alpha;
      context!.fillStyle = gradient;
      context!.beginPath();
      context!.arc(point[0], point[1], radius, 0, Math.PI * 2);
      context!.fill();
      context!.globalAlpha = 1;
    }

    function stroke(points: Point[], color: string, widthPx: number, alpha: number) {
      if (points.length < 2) return;
      context!.globalAlpha = alpha;
      context!.strokeStyle = color;
      context!.lineWidth = widthPx;
      context!.lineJoin = "round";
      context!.lineCap = "round";
      context!.beginPath();
      points.forEach((point, index) => index ? context!.lineTo(...point) : context!.moveTo(...point));
      context!.stroke();
      context!.globalAlpha = 1;
    }

    function draw(now: number) {
      const time = (now - start) / 1000;
      const focus = lit.length >= 2;
      context!.clearRect(0, 0, width, height);
      if (matrix) context!.drawImage(matrix, 0, 0, width, height);
      const projected = paths.map(path => path.map(project));
      for (const points of projected) stroke(points, colors.line, 1, focus ? .22 : .55);
      for (const station of stations) {
        const point = project(station);
        context!.globalAlpha = focus ? .3 : .7;
        context!.fillStyle = colors.line;
        context!.beginPath();
        context!.arc(point[0], point[1], 1.6, 0, Math.PI * 2);
        context!.fill();
      }
      context!.globalAlpha = 1;
      projected.forEach((points, index) => {
        if (points.length < 2) return;
        for (const offset of [0, .5]) {
          const speed = 26 + (index % 5) * 6;
          const progress = ((time / speed) + index * .137 + offset) % 1;
          const direction = index % 2 ? 1 - progress : progress;
          const point = along(points, direction);
          glow(point, 14, colors.accent, focus ? .18 : .55);
          context!.fillStyle = colors.text;
          context!.globalAlpha = focus ? .35 : .95;
          context!.beginPath();
          context!.arc(point[0], point[1], 1.7, 0, Math.PI * 2);
          context!.fill();
          context!.globalAlpha = 1;
        }
      });
      if (focus) {
        const points = lit.map(project);
        stroke(points, colors.accent, 9, colors.dark ? .16 : .12);
        stroke(points, colors.accent, 2.5, 1);
        for (const [index, point] of points.entries()) {
          const end = index === 0 || index === points.length - 1;
          if (end) glow(point, 26, colors.accent, .6);
          context!.fillStyle = end ? colors.text : colors.accent;
          context!.beginPath();
          context!.arc(point[0], point[1], end ? 4 : 2.4, 0, Math.PI * 2);
          context!.fill();
        }
        const train = along(points, reduce ? .5 : (time / 9) % 1);
        glow(train, 22, colors.accent, .9);
        context!.fillStyle = colors.text;
        context!.beginPath();
        context!.arc(train[0], train[1], 3, 0, Math.PI * 2);
        context!.fill();
      }
    }

    function loop(now: number) {
      draw(now);
      if (!reduce && visible && !document.hidden) frame = requestAnimationFrame(loop);
    }
    function resume() {
      cancelAnimationFrame(frame);
      if (reduce) draw(start + 4000);
      else if (visible && !document.hidden) frame = requestAnimationFrame(loop);
      else draw(performance.now());
    }

    layout();
    resume();
    const resize = new ResizeObserver(() => { layout(); if (reduce) draw(start + 4000); });
    resize.observe(element);
    const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; resume(); });
    intersection.observe(element);
    const theme = new MutationObserver(() => { colors = read(); paintMatrix(); if (reduce) draw(start + 4000); });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    document.addEventListener("visibilitychange", resume);
    if (reduce) start = performance.now();
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      intersection.disconnect();
      theme.disconnect();
      document.removeEventListener("visibilitychange", resume);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stations, lines, routeKey, align]);

  return <canvas ref={canvas} className={`rail-canvas ${className}`} aria-hidden="true"/>;
}
