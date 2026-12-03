/*
 * tokens.spec.ts — reads app/styles/tokens.css and checks that every text/surface pair and
 * every status text on its status background passes WCAG AA (4.5:1), in both themes.
 * Runs without a browser page: it is pure colour maths on the token file.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

type RGBA = [number, number, number, number];
const css = readFileSync(join(__dirname, "../app/styles/tokens.css"), "utf8");

function block(selector: string) {
  const start = css.indexOf(selector);
  const body = css.slice(css.indexOf("{", start) + 1, css.indexOf("\n}", start));
  const values = new Map<string, string>();
  for (const match of body.matchAll(/--([\w-]+):\s*([^;]+);/g)) values.set(match[1], match[2].trim());
  return values;
}

function parse(value: string): RGBA {
  if (value.startsWith("#")) {
    const hex = value.slice(1);
    return [0, 2, 4].map(index => parseInt(hex.slice(index, index + 2), 16)).concat(1) as RGBA;
  }
  const match = value.match(/rgb\((\d+)\s+(\d+)\s+(\d+)(?:\s*\/\s*([\d.]+))?\)/);
  if (!match) throw new Error("Unparsed colour " + value);
  return [Number(match[1]), Number(match[2]), Number(match[3]), match[4] ? Number(match[4]) : 1];
}

const over = (top: RGBA, bottom: RGBA): RGBA => [0, 1, 2].map(index =>
  top[index] * top[3] + bottom[index] * (1 - top[3])).concat(1) as RGBA;

function luminance([r, g, b]: RGBA) {
  const channel = (value: number) => { const c = value / 255; return c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; };
  return .2126 * channel(r) + .7152 * channel(g) + .0722 * channel(b);
}
const contrast = (a: RGBA, b: RGBA) => {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + .05) / (y + .05);
};

for (const [theme, selector] of [["dark", ':root, [data-theme="dark"]'], ["light", ':root[data-theme="light"]']] as const) {
  test(`„Нишка“ ${theme} tokens pass WCAG AA`, () => {
    const t = block(selector);
    const color = (name: string) => parse(t.get(name)!);
    const bg = color("bg");
    const surfaces = { bg, elevated: over(color("bg-elevated"), bg), "glass-1": over(color("glass-1"), color("bg-elevated")),
      "glass-2": over(color("glass-2"), color("bg-elevated")), "glass-3": over(color("glass-3"), color("bg-elevated")) };
    const failures: string[] = [];
    for (const text of ["text", "text-muted", "text-subtle"]) for (const [name, surface] of Object.entries(surfaces)) {
      const ratio = contrast(color(text), surface);
      if (ratio < 4.5) failures.push(`${text} on ${name}: ${ratio.toFixed(2)}`);
    }
    if (contrast(color("on-primary"), color("primary")) < 4.5) failures.push("on-primary on primary");
    for (const status of ["ok", "delay", "bad", "info"]) {
      for (const [name, surface] of Object.entries(surfaces)) {
        const tinted = over(color(`${status}-bg`), surface);
        const ratio = contrast(color(`${status}-fg`), tinted);
        if (ratio < 4.5) failures.push(`${status}-fg on ${status}-bg over ${name}: ${ratio.toFixed(2)}`);
      }
      const solid = contrast(color(`${status}-on`), color(`${status}-solid`));
      if (solid < 4.5) failures.push(`${status}-on on ${status}-solid: ${solid.toFixed(2)}`);
    }
    const pass = contrast(parse(t.get("pass-ink-2") ?? block(':root, [data-theme="dark"]').get("pass-ink-2")!),
      parse(t.get("pass-paper") ?? block(':root, [data-theme="dark"]').get("pass-paper")!));
    if (pass < 4.5) failures.push("pass-ink-2 on pass-paper");
    expect(failures).toEqual([]);
  });
}
