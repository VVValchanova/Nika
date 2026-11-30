"use client";
/*
 * NetworkField — the „Нишка“ signature: Bulgaria's rail network as glowing threads (WebGL2).
 * How it works, in two sentences: every track segment is drawn as a thin strip, and the
 * fragment shader turns each pixel's distance to the track into light. A moving bright
 * spot along each thread's length is the "train pulse"; the selected route is lit with
 * the brand gradient, delays turn it amber and slow it.
 * Falls back to NetworkStatic (SVG) without WebGL2 or on low-end devices; ≤1× DPR;
 * pauses off-screen and in hidden tabs; one still frame under reduced motion.
 */
import { useEffect, useRef, useState } from "react";
import type { Line, Station } from "../../lib/types";
import { buildThreads, type Frame } from "./network-geometry";
import { NetworkStatic } from "./NetworkStatic";

export type NetworkState = "idle" | "route" | "delay";
type Props = {
  stations: Station[]; lines: Line[]; route?: string[]; state?: NetworkState;
  intensity?: number; focus?: Frame["focus"]; className?: string;
};

const vertex = `#version 300 es
in vec2 a_a; in vec2 a_b; in vec2 a_corner; in vec2 a_s; in vec4 a_meta;
uniform vec2 u_res;
out vec2 v_p; out vec2 v_a; out vec2 v_b; out vec2 v_s; out vec4 v_meta;
void main() {
  float kind = a_meta.y;
  float pad = kind > 2.5 ? (a_meta.w > .5 ? 26.0 : 12.0) : (kind > .5 && kind < 1.5 ? 30.0 : 16.0);
  vec2 d = a_b - a_a;
  vec2 dir = length(d) > .001 ? normalize(d) : vec2(1.0, 0.0);
  vec2 nrm = vec2(-dir.y, dir.x);
  vec2 p = mix(a_a, a_b, (a_corner.x + 1.0) * .5) + dir * a_corner.x * pad + nrm * a_corner.y * pad;
  v_p = p; v_a = a_a; v_b = a_b; v_s = a_s; v_meta = a_meta;
  vec2 clip = p / u_res * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}`;

const fragment = `#version 300 es
precision highp float;
in vec2 v_p; in vec2 v_a; in vec2 v_b; in vec2 v_s; in vec4 v_meta;
uniform float u_time; uniform float u_state; uniform float u_intensity; uniform float u_halo;
uniform vec3 u_line; uniform vec3 u_border; uniform vec3 u_t1; uniform vec3 u_t2; uniform vec3 u_t3; uniform vec3 u_delay;
out vec4 color;
vec3 thread(float x) { return x < .5 ? mix(u_t1, u_t2, x * 2.0) : mix(u_t2, u_t3, x * 2.0 - 1.0); }
float glow(float d, float core, float halo, float haloStrength) {
  return exp(-d * d / (2.0 * core * core)) + haloStrength * u_halo * exp(-d * d / (2.0 * halo * halo));
}
void main() {
  float total = max(v_meta.x, 1.0); float kind = v_meta.y; float seed = v_meta.z;
  bool focus = u_state > .5;
  vec3 c; float a;
  if (kind > 2.5) {                                   // station node
    float d = length(v_p - v_a);
    bool lit = v_meta.w > .5;
    a = glow(d, lit ? 2.6 : 1.4, lit ? 10.0 : 5.0, lit ? .55 : .25) * (focus && !lit ? .35 : 1.0);
    c = lit ? (u_state > 1.5 ? u_delay : u_t2) : u_line;
  } else {
    vec2 ab = v_b - v_a;
    float t = clamp(dot(v_p - v_a, ab) / max(dot(ab, ab), .0001), 0.0, 1.0);
    float d = length(v_p - (v_a + t * ab));
    float s = mix(v_s.x, v_s.y, t);
    if (kind > 1.5) {                                 // country border
      c = u_border; a = glow(d, .7, 3.0, .12) * .55;
    } else if (kind > .5) {                           // selected route
      float x = s / total;
      c = u_state > 1.5 ? u_delay : thread(x);
      float speed = u_state > 1.5 ? 22.0 : 70.0;
      float head = mod(u_time * speed, total + 160.0) - 80.0;
      float pulse = exp(-pow(s - head, 2.0) / (2.0 * 26.0 * 26.0));
      a = glow(d, 1.3, 9.0, .45) * (.85 + 1.6 * pulse);
      c = mix(c, vec3(1.0), pulse * .45);
    } else {                                          // network line, with two pulses
      c = u_line;
      float base = focus ? .22 : .5;
      float pulse = 0.0;
      for (int k = 0; k < 2; k++) {
        float head = fract(u_time * (16.0 + seed * 9.0) / total + seed + float(k) * .5) * total;
        pulse += exp(-pow(s - head, 2.0) / (2.0 * 18.0 * 18.0));
      }
      a = glow(d, .8, 6.0, .3) * (base + (focus ? .4 : 1.4) * pulse);
      c = mix(c, thread(fract(seed)), min(pulse, 1.0) * .8);
    }
  }
  a = clamp(a * u_intensity, 0.0, 1.0);
  color = vec4(c * a, a);
}`;

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? "shader");
  return shader;
}

/** Reads a CSS colour token and returns it as linear-ish 0..1 RGB. */
function token(name: string): [number, number, number] {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim() || "#888";
  const probe = document.createElement("canvas").getContext("2d")!;
  probe.fillStyle = raw;
  const value = probe.fillStyle;
  if (value.startsWith("#")) return [1, 3, 5].map(index => parseInt(value.slice(index, index + 2), 16) / 255) as [number, number, number];
  const parts = value.match(/[\d.]+/g)?.map(Number) ?? [136, 136, 136];
  return [parts[0] / 255, parts[1] / 255, parts[2] / 255];
}

export function lowEndDevice() {
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  return (navigator.hardwareConcurrency || 8) <= 4 || (memory !== undefined && memory <= 4);
}

export function NetworkField({ stations, lines, route = [], state, intensity = 1, focus = "right", className = "" }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);
  const routeKey = route.join("|");
  const mode: NetworkState = state ?? (route.length > 1 ? "route" : "idle");

  useEffect(() => {
    const element = canvas.current;
    if (!element || !stations.length || fallback) return;
    if (lowEndDevice()) { queueMicrotask(() => setFallback(true)); return; }
    const gl = element.getContext("webgl2", { premultipliedAlpha: true, antialias: true, alpha: true });
    if (!gl) { queueMicrotask(() => setFallback(true)); return; }

    let program: WebGLProgram;
    try {
      program = gl.createProgram()!;
      gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, vertex));
      gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fragment));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("link");
    } catch {
      queueMicrotask(() => setFallback(true));
      return;
    }
    gl.useProgram(program);
    const uniform = (name: string) => gl.getUniformLocation(program, name);
    const buffer = gl.createBuffer();
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    const stride = 12 * 4; // a_a 2 + a_b 2 + corner 2 + s 2 + meta 4
    ([["a_a", 2, 0], ["a_b", 2, 2], ["a_corner", 2, 4], ["a_s", 2, 6], ["a_meta", 4, 8]] as const).forEach(([name, size, offset]) => {
      const location = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride, offset * 4);
    });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let count = 0, width = 0, height = 0, frame = 0, visible = true;
    const start = performance.now();

    function upload() {
      const box = element!.getBoundingClientRect();
      width = Math.max(1, box.width); height = Math.max(1, box.height);
      element!.width = Math.round(width); element!.height = Math.round(height); // ≤ 1× DPR by design
      gl!.viewport(0, 0, element!.width, element!.height);
      const { threads, nodes } = buildThreads(stations, lines, route, { width, height, focus });
      const data: number[] = [];
      const quad = (a: number[], b: number[], s: number[], meta: number[]) => {
        for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) data.push(...a, ...b, x, y, ...s, ...meta);
      };
      threads.forEach((thread, index) => {
        const kind = thread.kind === "line" ? 0 : thread.kind === "route" ? 1 : 2;
        const seed = (index * .618) % 1;
        for (let i = 1; i < thread.points.length; i++) {
          quad(thread.points[i - 1], thread.points[i], [thread.lengths[i - 1], thread.lengths[i]], [thread.total, kind, seed, 0]);
        }
      });
      for (const node of nodes) quad(node.at, node.at, [0, 0], [1, 3, 0, node.lit && route.length > 1 ? 1 : 0]);
      gl!.bufferData(gl!.ARRAY_BUFFER, new Float32Array(data), gl!.STATIC_DRAW);
      count = data.length / 12;
    }

    function paint() {
      gl!.uniform3fv(uniform("u_line"), token("--net-line"));
      gl!.uniform3fv(uniform("u_border"), token("--net-border"));
      gl!.uniform3fv(uniform("u_t1"), token("--thread-1"));
      gl!.uniform3fv(uniform("u_t2"), token("--thread-2"));
      gl!.uniform3fv(uniform("u_t3"), token("--thread-3"));
      gl!.uniform3fv(uniform("u_delay"), token("--delay-solid"));
    }

    function draw(now: number) {
      gl!.uniform2f(uniform("u_res"), width, height);
      gl!.uniform1f(uniform("u_time"), reduce ? 7.5 : (now - start) / 1000);
      gl!.uniform1f(uniform("u_state"), mode === "idle" ? 0 : mode === "route" ? 1 : 2);
      // Light theme: halos read as smudges on paper, so keep mostly the crisp core.
      const light = document.documentElement.dataset.theme === "light";
      gl!.uniform1f(uniform("u_halo"), light ? .18 : 1);
      gl!.uniform1f(uniform("u_intensity"), intensity * (width < 720 ? .7 : 1));
      gl!.clearColor(0, 0, 0, 0);
      gl!.clear(gl!.COLOR_BUFFER_BIT);
      gl!.drawArrays(gl!.TRIANGLES, 0, count);
    }

    function loop(now: number) {
      draw(now);
      if (!reduce && visible && !document.hidden) frame = requestAnimationFrame(loop);
    }
    function resume() {
      cancelAnimationFrame(frame);
      if (!reduce && visible && !document.hidden) frame = requestAnimationFrame(loop);
      else draw(performance.now());
    }

    upload(); paint(); resume();
    const resize = new ResizeObserver(() => { upload(); resume(); });
    resize.observe(element);
    const seen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; resume(); });
    seen.observe(element);
    const theme = new MutationObserver(() => { paint(); resume(); });
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    document.addEventListener("visibilitychange", resume);
    const lost = () => setFallback(true);
    element.addEventListener("webglcontextlost", lost);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect(); seen.disconnect(); theme.disconnect();
      document.removeEventListener("visibilitychange", resume);
      element.removeEventListener("webglcontextlost", lost);
      gl.deleteBuffer(buffer); gl.deleteVertexArray(vao); gl.deleteProgram(program);
    };
  // route is represented by routeKey
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stations, lines, routeKey, mode, intensity, focus, fallback]);

  if (fallback) return <NetworkStatic stations={stations} lines={lines} route={route} state={mode} focus={focus} className={className}/>;
  return <canvas ref={canvas} className={`network-field ${className}`} data-state={mode} aria-hidden="true"/>;
}
