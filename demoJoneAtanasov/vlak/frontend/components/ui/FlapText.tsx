"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

const glyphs = "АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЮЯ0123456789";

/**
 * Split-flap text: when `text` changes, each character riffles through a few
 * board glyphs before it settles, left to right, like a station departure board.
 */
export function FlapText({ text, className = "", speed = 38 }: { text: string; className?: string; speed?: number }) {
  const reduce = useReducedMotion();
  const [board, setBoard] = useState({ shown: text, generation: 0 });
  const previous = useRef(text);
  const generation = useRef(0);

  useEffect(() => {
    if (previous.current === text) return;
    const from = previous.current;
    previous.current = text;
    if (reduce) return;
    generation.current += 1;
    const run = generation.current;
    const length = Math.max(from.length, text.length);
    let tick = 0;
    const timer = window.setInterval(() => {
      tick += 1;
      let done = true;
      const next = Array.from({ length }, (_, index) => {
        if (tick >= index * 1.2 + 4) return text[index] ?? "";
        done = false;
        return (text[index] ?? " ") === " " ? " " : glyphs[(index * 7 + tick * 5) % glyphs.length];
      }).join("");
      setBoard({ shown: done ? text : next, generation: run });
      if (done) window.clearInterval(timer);
    }, speed);
    return () => window.clearInterval(timer);
  }, [text, reduce, speed]);

  const shown = reduce ? text : board.shown;
  return <span className={`flap ${className}`}>
    <span className="sr-only">{text}</span>
    {Array.from(shown).map((character, index) =>
      <span aria-hidden="true" className="flap-cell" key={`${board.generation}-${index}`}
        data-space={character === " " || undefined}>{character === " " ? " " : character}</span>)}
  </span>;
}
