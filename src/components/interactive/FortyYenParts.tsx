"use client";

import { useLayoutEffect, useRef } from "react";
import type messagesJa from "../../../messages/ja.json";
import { YEN_PER_TOKEN, type EndingId, type Read } from "@/lib/forty-yen-answer";
import { useReducedMotion } from "../figure-motion";

/** What the six screens of 「四十円の答え」 share. */

export type Copy = typeof messagesJa.fortyYen;
export type ScreenProps = { read: Read; ending?: EndingId; onEnd: (ending: EndingId) => void; t: Copy };

export const art = "/images/forty-yen-answer";
export const paper = "bg-[#fdf6e2] text-[#0b2c3b]";
export const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c4310f]";
export const slider = `h-11 w-full cursor-pointer accent-[#c4310f] disabled:cursor-default ${focus}`;
/** The one button of an application that ends the scene. */
export const primary = `relative min-h-12 w-full cursor-pointer rounded-md px-4 py-2.5 font-semibold text-white transition-colors disabled:cursor-default disabled:opacity-50 motion-reduce:transition-none ${focus}`;

export const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((s, [k, v]) => s.replace(`{${k}}`, v), text);
/** Lets a long file name break after its underscores. */
export const soft = (name: string) => name.replace(/_/g, "_\u200b");
export const figure = (n: number) => n.toLocaleString("en-US");
/** Money only ever moves by whole tokens. */
export const yen = (n: number, t: Copy) => fill(t.yen, { n: figure(Math.round(n / YEN_PER_TOKEN) * YEN_PER_TOKEN) });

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

/** Marks a choice whose ending the reader has already seen. */
export function Seen({ when, t }: { when: boolean; t: Copy }) {
  if (!when) return null;
  return (
    <span className="absolute -top-2 -right-1.5 grid size-5 place-items-center rounded-full bg-[#e5b02f] text-xs font-bold text-[#0b2c3b]">
      <span aria-hidden>✓</span><span className="sr-only">{t.read}</span>
    </span>
  );
}

/** An answer on its strip of paper, torn into the tokens it is charged by. */
export function Tokens({ words, t }: { words: string[]; t: Copy }) {
  return (
    <span className={`${paper} inline-flex flex-wrap items-stretch justify-center font-serif shadow-[0_2px_6px_rgba(0,0,0,.35)]`}>
      <span className="sr-only">{words.join("")}</span>
      {words.map((word, i) => (
        <span
          key={i} aria-hidden
          style={{ animationDelay: `${i * 170}ms` }}
          className={`animate-fade-in-up flex flex-col items-center border-dashed border-[#0b2c3b]/40 px-3 pt-2 pb-1 ${i ? "border-l" : ""}`}
        >
          <span className="text-xl sm:text-2xl">{word.trim()}</span>
          <span className="font-mono text-[0.7rem] text-[#a13212]">{yen(YEN_PER_TOKEN, t)}</span>
        </span>
      ))}
    </span>
  );
}

/** A seal with the date in the middle, as offices use them. The name stays in the characters it is carved in. */
export function DateSeal({ role, date, name, bow = 0, className = "size-11 sm:size-16" }: {
  role: string; date: string; name: string; bow?: number; className?: string;
}) {
  return (
    <svg viewBox="0 0 60 60" aria-hidden lang="ja" className={`${className} font-serif [text-rendering:geometricPrecision]`}>
      <g transform={`rotate(${-bow} 30 30)`} fill="#c4310f" textAnchor="middle">
        <circle cx="30" cy="30" r="27.5" fill="none" stroke="#c4310f" strokeWidth="2.6" />
        <path d="M4.5 21.5H55.5M4.5 38.5H55.5" stroke="#c4310f" strokeWidth="1.5" />
        <text x="30" y="17.5" fontSize={role.length > 3 ? 9 : 11}>{role}</text>
        <text x="30" y="34.6" fontSize="12.5">{date}</text>
        <text x="30" y="51" fontSize="12">{name}</text>
      </g>
    </svg>
  );
}
