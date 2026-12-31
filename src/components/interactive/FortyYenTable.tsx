"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";
import { art, DateSeal, focus, paper, Seen, type Copy, type ScreenProps } from "./FortyYenParts";

/** The fortieth floor in 「四十円の答え」 has no screens: a table at a restaurant, and a desk with one sheet of paper on it. */

function Top({ title, tone, children }: { title: string; tone: string; children: ReactNode }) {
  return <div role="group" aria-label={title} className={`${tone} overflow-hidden rounded-xl text-[#f7ebcd] shadow-lg`}>{children}</div>;
}

function Thing({ name, label, onPick, chosen, dim, seen, t }: {
  name: string; label: string; onPick?: () => void; chosen: boolean; dim: boolean; seen: boolean; t: Copy;
}) {
  return (
    <button
      type="button" disabled={!onPick} onClick={onPick}
      className={`group relative cursor-pointer p-1.5 text-center text-sm transition-opacity disabled:cursor-default motion-reduce:transition-none sm:p-3 sm:text-base focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#ffd766] ${dim ? "opacity-35" : ""}`}
    >
      <span className="block overflow-hidden rounded-md">
        <Image
          src={`${art}/object-${name}.webp`} width={384} height={384} alt=""
          className={`w-full transition-transform duration-500 motion-reduce:transition-none ${chosen ? "scale-105" : "group-enabled:group-hover:scale-105 group-enabled:group-hover:-rotate-1"}`}
        />
      </span>
      <span className="block pt-2 pb-1 leading-snug text-balance group-enabled:underline group-enabled:decoration-dotted group-enabled:underline-offset-4">{label}</span>
      <Seen when={seen} t={t} />
    </button>
  );
}

/** A folded sheet the reader may open under the table. */
function Folded({ label, children }: { label: string; children: ReactNode }) {
  return (
    <details className={`${paper} self-start shadow-md`}>
      <summary className="min-h-12 cursor-pointer px-4 py-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffd766]">{label}</summary>
      <div className="animate-fade-in-up border-t border-[#0b2c3b]/25 px-4 pt-3 pb-4">{children}</div>
    </details>
  );
}

export function PartnerDesk({ read, ending, onEnd, t }: ScreenProps) {
  const c = t.partner;
  const { memo, bill } = c;
  const things = [["slip", c.slip, "aloud"], ["cup", c.cup, "silence"], ["cards", c.cards, "cards"]] as const;
  return (
    <Top title={c.title} tone="bg-[#062a3b]">
      <div className="grid grid-cols-3 items-start px-1 pt-3 sm:px-3">
        {things.map(([name, label, id]) => (
          <Thing key={name} name={name} label={label} onPick={ending ? undefined : () => onEnd(id)} chosen={ending === id} dim={!!ending && ending !== id} seen={read.has(id) && !ending} t={t} />
        ))}
      </div>
      <div className="grid gap-4 px-4 pt-3 pb-6 sm:grid-cols-2 sm:px-6">
        <Folded label={memo.open}>
          <p className="flex items-baseline justify-between gap-3 pb-2"><span className="font-serif text-lg">{memo.title}</span><span className="text-xs text-[#4c5f66]">{memo.from}</span></p>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 text-sm leading-snug">
            {memo.rows.map(([name, value]) => (
              <div key={name} className="contents [&>*]:border-t [&>*]:border-dotted [&>*]:border-[#0b2c3b]/35 [&>*]:py-1.5 last:font-semibold">
                <dt className="text-[#4c5f66]">{name}</dt><dd>{value}</dd>
              </div>
            ))}
          </dl>
        </Folded>
        <Folded label={bill.open}>
          <div className="font-serif">
            <p className="text-center tracking-[0.3em]">{bill.title}</p>
            <p className="mt-1 w-fit border-b border-[#0b2c3b]/60 pr-6 text-lg">{bill.to}</p>
            <p className="my-2 border-y-2 border-double border-[#0b2c3b]/60 bg-[#0b2c3b]/5 py-1.5 text-center text-2xl">{bill.total}</p>
            <p className="text-sm">{bill.reason}</p>
            <div className="mt-3 flex gap-3">
              <dl className="min-w-0 flex-1 text-sm">
                {bill.items.map(([item, price]) => (
                  <div key={item} className="flex justify-between gap-2 border-b border-dotted border-[#0b2c3b]/40 py-0.5"><dt>{item}</dt><dd>{price}</dd></div>
                ))}
              </dl>
              {/* Receipts over fifty thousand yen carry a revenue stamp, cancelled with a small seal. */}
              <p className="relative grid h-20 w-15 shrink-0 place-content-center gap-1 self-start border border-dashed border-[#1f5061] bg-[#d5e4e0] text-center text-[0.65rem] leading-tight text-[#1f5061]">
                <span>{bill.stamp[0]}</span><span className="text-sm">{bill.stamp[1]}</span>
                <span aria-hidden className="absolute -right-2.5 bottom-1.5 size-6 rounded-full border-2 border-[#c4310f]/80" />
              </p>
            </div>
            <p className="mt-3 text-right text-xs text-[#4c5f66]">{bill.house}</p>
          </div>
        </Folded>
      </div>
    </Top>
  );
}

export function DirectorDesk({ read, ending, onEnd, t }: ScreenProps) {
  const c = t.director;
  const { sheet } = c;
  const [glasses, setGlasses] = useState(false);
  const [hush, setHush] = useState(false);
  const done = !!ending;
  const refocus = "transition-[filter] duration-700 motion-reduce:transition-none";
  const notes = <>{sheet.notes.map((note) => <span key={note} className="block">{note}</span>)}</>;
  return (
    <Top title={c.title} tone="bg-[#8f2410]">
      <div className="overflow-hidden border-b-4 border-[#04202e]">
        <Image
          src={`${art}/view-40.webp`} width={940} height={470} alt={t.views.top}
          className={`w-full -scale-x-100 ${refocus} ${glasses ? "blur-[7px]" : ""}`}
        />
      </div>
      <div className="px-5 pt-6 pb-2">
        {/* A4, and nearly all of it blank. */}
        <div className={`${paper} relative mx-auto flex aspect-[210/297] w-full max-w-90 -rotate-[0.6deg] flex-col px-[7%] pt-[6%] pb-[5%] shadow-[0_10px_24px_rgba(0,0,0,.4)]`}>
          <div className="flex items-start justify-between text-[0.7rem] text-[#3f545c]">
            <span className="py-0.5">{sheet.date}</span>
            <span className="flex gap-1.5 whitespace-nowrap text-[#b3260c] *:border *:border-[#c4310f] *:px-1.5 *:py-0.5"><span>{sheet.checked}</span><span>{sheet.secret}</span></span>
          </div>
          <p className="pt-[7%] text-center text-sm">{sheet.title}</p>
          <p className="pt-[24%] text-center font-serif text-[1.7rem] leading-tight font-bold whitespace-nowrap sm:text-[2.1rem]">{t.answer.join("")}</p>
          <div className="mt-auto">
            <button
              type="button" disabled={glasses || done} onClick={() => setHush(true)} aria-label={glasses ? sheet.notes.join(" ") : c.hush}
              className={`block w-full text-left text-[0.7rem] leading-relaxed ${refocus} ${glasses ? "" : "cursor-help blur-[2.5px] select-none"} ${focus}`}
            >
              {notes}
            </button>
            <p className="pt-2 text-center text-[0.65rem] text-[#4c5f66]">1 / 1</p>
          </div>
          {ending === "approve" && (
            <span className="animate-fade-in-up absolute right-[7%] bottom-[26%]"><DateSeal role={t.chief.carved[3]} date={sheet.sealed} name={t.chief.line[3][1]} className="size-16" /></span>
          )}
        </div>
        <p aria-live="polite" className="min-h-8 pt-4 text-center text-sm">{hush && !glasses && !done ? c.hush : ""}</p>
      </div>
      <div className="grid grid-cols-3 items-start border-t border-white/15 px-1 py-1 sm:px-3">
        <Thing
          name="glasses" label={glasses ? c.off : c.wear} chosen={glasses || ending === "glasses"} dim={done && ending !== "glasses"}
          onPick={done ? undefined : () => { setGlasses(!glasses); if (glasses) onEnd("glasses"); }} seen={!done && read.has("glasses")} t={t}
        />
        <Thing name="phone" label={c.phone} onPick={done || glasses ? undefined : () => onEnd("elsewhere")} chosen={ending === "elsewhere"} dim={glasses || (done && ending !== "elsewhere")} seen={!done && !glasses && read.has("elsewhere")} t={t} />
        <Thing name="stamp" label={c.stamp} onPick={done || glasses ? undefined : () => onEnd("approve")} chosen={ending === "approve"} dim={glasses || (done && ending !== "approve")} seen={!done && !glasses && read.has("approve")} t={t} />
      </div>
    </Top>
  );
}
