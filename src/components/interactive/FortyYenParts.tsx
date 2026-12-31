"use client";

import { useLayoutEffect, useRef } from "react";
import type messagesJa from "../../../messages/ja.json";
import { YEN_PER_TOKEN, type EndingId, type Read } from "@/lib/forty-yen-answer";
import { useReducedMotion } from "../figure-motion";

/** What the six screens of 「四十円の答え」 share. */

export type Copy = typeof messagesJa.fortyYen;
export type ScreenProps = { read: Read; ending?: EndingId; onEnd: (ending: EndingId) => void; t: Copy };

export const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((s, [k, v]) => s.replace(`{${k}}`, v), text);
/** Money only ever moves by whole tokens. */
export const yen = (n: number, t: Copy) =>
  fill(t.yen, { n: (Math.round(n / YEN_PER_TOKEN) * YEN_PER_TOKEN).toLocaleString("en-US") });

/**
 * A figure that runs up to its value, starting at `from` when it first appears. It lands at once when the reader
 * prefers less motion.
 */
export function Count({ value, from = value, ms = 900, format }: {
  value: number; from?: number; ms?: number; format: (n: number) => string;
}) {
  const box = useRef<HTMLSpanElement>(null);
  const shown = useRef(from);
  const latest = useRef({ format, ms });
  const reduced = useReducedMotion();
  useLayoutEffect(() => {
    latest.current = { format, ms };
  });
  useLayoutEffect(() => {
    const el = box.current;
    const start = shown.current;
    if (!el || start === value) return;
    if (reduced) {
      shown.current = value;
      return;
    }
    let frame = 0;
    const began = performance.now();
    const draw = () => {
      const p = Math.min(1, (performance.now() - began) / latest.current.ms);
      shown.current = start + (value - start) * p ** 2;
      el.textContent = latest.current.format(shown.current);
      if (p < 1) frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [value, reduced]);
  return <span ref={box} className="tabular-nums">{format(value)}</span>;
}
