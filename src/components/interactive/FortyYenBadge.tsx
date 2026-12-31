"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import type { Person } from "@/lib/forty-yen-answer";
import { useReducedMotion } from "../figure-motion";
import { art, type Copy } from "./FortyYenParts";

/** How many of the three lift banks a pass opens. The upper floors may come down; they just never do. */
const reach = { low: 1, middle: 2, top: 3 } as const;

/** The pass around each person's neck. The narrator never says their names; the pass does. */
export function Badge({ person, t }: { person: Person; t: Copy }) {
  const who = t.people[person.id];
  const c = t.badge;
  const card = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) return;
    const swing = card.current?.animate(
      [{ rotate: "-7deg" }, { rotate: "4deg" }, { rotate: "-2deg" }, { rotate: "1deg" }, { rotate: "0deg" }],
      { duration: 1900, easing: "ease-in-out" },
    );
    return () => swing?.cancel();
  }, [reduced]);
  const firm = person.side === "firm";
  return (
    <div className="flex w-full max-w-84 flex-col items-center">
      <span aria-hidden className={`h-5 w-4 ${firm ? "bg-[#2f6f7e]" : "bg-[#c4310f]"} [clip-path:polygon(0_0,100%_0,72%_100%,28%_100%)]`} />
      <div
        ref={card} role="group" aria-label={c.title}
        className="w-full origin-top overflow-hidden rounded-xl bg-[#fbf7ec] text-[#0b2c3b] shadow-[0_6px_18px_rgba(0,0,0,.28)] ring-1 ring-black/15"
      >
        <div className={`flex items-center justify-between gap-2 px-3 py-1.5 text-[0.65rem] tracking-[0.12em] ${firm ? "bg-[#1f5061] text-[#f7ebcd]" : "bg-[#e5b02f]"}`}>
          <span className="min-w-0 truncate font-semibold">{t[person.side]}</span>
          <span aria-hidden className="h-1.5 w-9 shrink-0 rounded-full bg-black/45" />
          <span className="shrink-0">{c.title}</span>
        </div>
        <div className="flex gap-3 p-3">
          <Image src={`${art}/badge-${person.id}.webp`} width={210} height={280} alt={who.photo} className="w-20 shrink-0 self-start border border-[#0b2c3b]/25 sm:w-22" />
          <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
            <div>
              <p className="text-[0.7rem] leading-snug text-[#3f545c]">{who.post}</p>
              <p className="font-serif text-xl leading-tight sm:text-2xl">{who.name}</p>
              <p lang={/^[A-Z]/.test(who.reading) ? "en" : "ja"} className="text-[0.7rem] text-[#3f545c]">{who.reading}</p>
            </div>
            <dl className="flex flex-wrap gap-x-3 font-mono text-[0.65rem] text-[#3f545c]">
              <div><dt className="sr-only">{c.number}</dt><dd>{who.number}</dd></div>
              <div className="flex gap-1"><dt>{who.dated[0]}</dt><dd>{who.dated[1]}</dd></div>
            </dl>
          </div>
        </div>
        <ul aria-label={c.floors} className="grid grid-cols-3 border-t border-[#0b2c3b]/20 text-center text-[0.65rem]">
          {c.banks.map(([name, range], i) => (
            <li key={name} className={`py-1 not-first:border-l not-first:border-[#0b2c3b]/20 ${i < reach[person.floor] ? "bg-[#0b3648] text-[#f7ebcd]" : "text-[#5d7076]"}`}>
              {name} <span className="font-mono">{range}</span><span className="sr-only"> {i < reach[person.floor] ? c.open : c.shut}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
