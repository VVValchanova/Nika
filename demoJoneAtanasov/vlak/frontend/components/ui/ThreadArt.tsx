/*
 * ThreadArt — our own generated illustration: a few threads and station dots laid out
 * deterministically from a seed (an article slug), so every news card gets a unique,
 * on-brand picture with no stock images.
 */
function hash(text: string) {
  let value = 2166136261;
  for (const character of text) value = Math.imul(value ^ character.charCodeAt(0), 16777619);
  return () => ((value = Math.imul(value ^ (value >>> 15), 2246822507) ^ Math.imul(value ^ (value >>> 13), 3266489909)) >>> 0) / 4294967296;
}

export function ThreadArt({ seed, className = "" }: { seed: string; className?: string }) {
  const random = hash(seed);
  const id = `ta-${seed.replace(/[^a-z0-9]/gi, "").slice(0, 12) || "x"}`;
  const threads = Array.from({ length: 4 }, (_, index) => {
    const y = 30 + index * 38 + random() * 20;
    const points = Array.from({ length: 5 }, (_, step) => [step * 85 - 10, y + (random() - .5) * 70] as const);
    const d = points.map(([x, py], step) => step === 0 ? `M${x} ${py}` :
      `C${points[step - 1][0] + 40} ${points[step - 1][1]} ${x - 40} ${py} ${x} ${py}`).join(" ");
    return { d, lit: index === Math.floor(random() * 4), stops: points.slice(1, 4) };
  });
  return <svg className={`thread-art ${className}`} viewBox="0 0 330 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id={id} x1="0" x2="1"><stop offset="0" stopColor="var(--thread-1)"/>
      <stop offset=".55" stopColor="var(--thread-2)"/><stop offset="1" stopColor="var(--thread-3)"/></linearGradient></defs>
    {threads.map((thread, index) => <g key={index}>
      <path d={thread.d} fill="none" stroke={thread.lit ? `url(#${id})` : "var(--net-line)"} strokeOpacity={thread.lit ? 1 : .28}
        strokeWidth={thread.lit ? 3 : 1.4} strokeLinecap="round"/>
      {thread.stops.map(([x, y], stop) => <circle key={stop} cx={x} cy={y} r={thread.lit ? 4 : 2.4}
        fill={thread.lit ? "var(--text)" : "var(--net-line)"} opacity={thread.lit ? 1 : .5}/>)}
    </g>)}
  </svg>;
}
