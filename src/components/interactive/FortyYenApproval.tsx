"use client";

import { Fragment, useEffect, useState } from "react";
import {
  BOW_MAX, bowAt, CUSTOMARY_BOW, MINUTES_LEFT, SEAL_MINUTES, sealEnding,
} from "@/lib/forty-yen-answer";
import { useReducedMotion } from "../figure-motion";
import { DateSeal, fill, focus, primary, Seen, slider, soft, type ScreenProps } from "./FortyYenParts";

/**
 * The section chief's screen in 「四十円の答え」: the electronic approval system of a company that abolished seals and
 * kept the bow. The clock really runs, and the seals climb to the president while the reader watches.
 */

const two = (n: number) => String(n).padStart(2, "0");
/** Minutes past nine in the evening, as the clock on the wall shows them. */
const oclock = (minutes: number) => `${21 + Math.floor(minutes / 60)}:${two(minutes % 60)}`;

export function ChiefDesk({ read, ending, onEnd, t }: ScreenProps) {
  const c = t.chief;
  const reduced = useReducedMotion();
  const [bow, setBow] = useState<number>(CUSTOMARY_BOW[0]);
  const [seconds, setSeconds] = useState(0);
  const [climbed, setClimbed] = useState(0);
  const how = sealEnding(bow);
  const top = c.line.length - 1;
  /** How many seals are on the form. */
  const seals = ending ? (reduced ? top + 1 : climbed) : 0;
  const decided = seals > top;

  useEffect(() => {
    if (ending) return;
    const timer = setInterval(() => setSeconds((n) => n + 1), 1000);
    return () => clearInterval(timer);
  }, [ending]);
  useEffect(() => {
    if (!ending || climbed > top) return;
    const timer = setTimeout(() => setClimbed((n) => n + 1), climbed ? 560 : 120);
    return () => clearTimeout(timer);
  }, [ending, climbed, top]);

  const left = Math.max(0, MINUTES_LEFT * 60 - (ending ? SEAL_MINUTES[how][Math.max(0, seals - 1)] * 60 : seconds));
  const tilt = (n: number) => setBow(Math.min(BOW_MAX, Math.max(0, Math.round(n) || 0)));
  return (
    <div role="group" aria-label={c.title} className="overflow-hidden rounded-lg border border-[#0b3648]/50 bg-[#f4f6f5] text-[#16303b] shadow-xl">
      <div aria-hidden className="flex items-center gap-2.5 bg-[#cdd6d8] px-3 py-1.5 text-[0.7rem] text-[#3f545c]">
        <span className="tracking-[0.3em]">←→</span>
        <span className="min-w-0 flex-1 truncate rounded-full bg-white px-3 py-0.5 font-mono">{c.url}</span>
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 bg-[#0b3648] px-3 py-2 text-[#f7ebcd] sm:px-4">
        <span className="font-semibold">{c.title}</span><span className="text-xs">{c.user}</span>
      </div>
      <p className="flex flex-wrap items-baseline justify-between gap-x-4 bg-[#ffe08a] px-3 py-1.5 text-[0.8125rem] sm:px-4">
        <span>{c.deadline}</span>
        <span className="whitespace-nowrap">{c.left} <span className="font-mono text-base font-semibold text-[#a13212] tabular-nums">{two(Math.floor(left / 3600))}:{two(Math.floor(left / 60) % 60)}:{two(left % 60)}</span></span>
      </p>

      <div className="space-y-4 px-3 py-4 sm:px-4">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-lg font-semibold">{c.form}</p><p className="text-xs text-[#4c5f66]">{c.number}</p>
        </div>
        <dl className="grid grid-cols-[5.75em_minmax(0,1fr)] border border-[#9db1b6] bg-white text-[0.8125rem] leading-snug sm:grid-cols-[8em_minmax(0,1fr)] sm:text-sm">
          {c.rows.map(([name, value], i) => (
            <Fragment key={name}>
              <dt className={`bg-[#e4ecee] px-2 py-2 sm:px-3 ${i ? "border-t border-[#c6d2d5]" : ""}`}>{name}</dt>
              <dd className={`px-2 py-2 wrap-anywhere sm:px-3 ${i ? "border-t border-[#c6d2d5]" : ""}`}>{soft(value)}</dd>
            </Fragment>
          ))}
        </dl>

        <ol className="grid grid-cols-6 border border-[#9db1b6] bg-white text-center text-[0.65rem] sm:text-xs">
          {c.line.map(([role, name], i) => {
            const step = top - i;
            const on = step < seals;
            return (
              <li key={role} className="not-first:border-l not-first:border-[#9db1b6]">
                <p className="border-b border-[#c6d2d5] bg-[#e4ecee] py-1">{role}</p>
                <div className="grid h-14 place-items-center sm:h-20">
                  {(on || step === 0) && (
                    <span className={on && step ? "animate-fade-in-up" : on ? "" : "opacity-45"}>
                      <DateSeal role={c.carved[i]} date={c.date} name={name} bow={bowAt(step, bow)} />
                    </span>
                  )}
                </div>
                <p className="flex min-h-6 items-center justify-center gap-1 border-t border-[#e4ecee] px-0.5 py-1 leading-tight">
                  {on ? <span className="font-mono">{oclock(SEAL_MINUTES[how][step])}</span>
                    : step ? <><span aria-hidden className="size-1.5 shrink-0 rounded-full bg-[#3f9a57]" />{c.waiting}</>
                    : c.preview}
                </p>
              </li>
            );
          })}
        </ol>
        <p aria-live="polite" className="empty:hidden">
          {decided && (
            <span className={`animate-fade-in-up block rounded-md px-3 py-2.5 text-sm font-semibold text-white ${how === "deep" ? "bg-[#b3260c]" : "bg-[#2c7a45]"}`}>
              {how === "deep" ? c.failed : fill(c.passed, { time: oclock(SEAL_MINUTES[how][top]) })}
            </span>
          )}
        </p>

        {!ending && (
          <div className="space-y-1 rounded-md border border-[#9db1b6] bg-white px-3 pt-3 pb-3.5">
            <div className="flex items-center justify-between gap-3 text-sm">
              <label htmlFor="seal-angle">{c.tilt}</label>
              <span className="flex items-center gap-1 font-mono">
                <input
                  id="seal-angle" type="number" inputMode="numeric" min={0} max={BOW_MAX} value={bow}
                  onChange={(event) => tilt(Number(event.target.value))}
                  className={`w-16 rounded-sm border border-[#9db1b6] bg-[#fbfcfb] px-2 py-1 text-right text-base ${focus}`}
                />°
              </span>
            </div>
            {/* Right to left, so that pulling the knob to the left leans the seal to the left. */}
            <input
              type="range" dir="rtl" min={0} max={BOW_MAX} step={1} value={bow} className={slider} aria-label={c.tilt}
              aria-valuetext={`${bow}°`} onChange={(event) => tilt(Number(event.target.value))}
            />
            <p className="pb-2 text-xs text-[#4c5f66]">{c.custom}</p>
            <button type="button" className={`${primary} bg-[#0b3648] hover:bg-[#14506a]`} onClick={() => onEnd(how)}>
              {c.stamp}<Seen when={read.has(how)} t={t} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
