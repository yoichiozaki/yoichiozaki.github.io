"use client";

import { useState, type ReactNode } from "react";
import {
  answerPage, BUDGET_YEN, COURTESY_MAX, pagesFor, reportEnding, REPORT_YEN,
} from "@/lib/forty-yen-answer";
import { Count, figure, fill, primary, Seen, slider, yen, type Copy, type ScreenProps } from "./FortyYenParts";

/**
 * The manager's screen in 「四十円の答え」: a slide editor. Turning up the courtesy buries the same four tokens deeper and
 * deeper in the report, and moves the same three hundred million yen from the client's budget into his own.
 */

type Script = Copy["manager"];

/** The slide is drawn like a picture, so its type grows with it, but never below what can be read on a phone. */
const heading = "text-[max(0.95rem,4.2cqw)] leading-tight font-semibold text-[#12324a]";
const text = "text-[max(0.75rem,3cqw)] leading-snug";

/** Marks the answer the way a search does, so that the reader can follow where it goes. */
function Marked({ children, answer }: { children: string; answer: string }) {
  const at = children.toLowerCase().indexOf(answer.toLowerCase());
  if (at < 0) return children;
  return <>{children.slice(0, at)}<mark className="bg-[#ffd766] px-[0.1em] whitespace-nowrap text-inherit">{children.slice(at, at + answer.length)}</mark>{children.slice(at + answer.length)}</>;
}

/** Left and bottom of each dot, in percent of the chart. */
const spots = [[6, 28], [58, 22], [4, 74], [64, 68]];

function Slide({ courtesy, c, answer }: { courtesy: number; c: Script; answer: string }) {
  if (courtesy < 2) {
    return <p className="grid h-full place-items-center text-center text-[max(1.05rem,4.8cqw)] font-semibold text-balance text-[#12324a]"><span><Marked answer={answer}>{c.lines[courtesy]}</Marked></span></p>;
  }
  if (courtesy === 2) {
    return (
      <>
        <p className={heading}>{c.summary.title}</p>
        <ol className={`mt-[3cqw] space-y-[2.2cqw] sm:mt-[5cqw] sm:space-y-[3.4cqw] ${text}`}>
          {c.summary.points.map((point, i) => (
            <li key={point} className="grid grid-cols-[1.7em_minmax(0,1fr)] items-start gap-[0.6em]">
              <span className="grid size-[1.7em] place-items-center rounded-full bg-[#1d4a86] text-[0.8em] text-white">{i + 1}</span>
              <span className="pt-[0.1em]"><Marked answer={answer}>{point}</Marked></span>
            </li>
          ))}
        </ol>
      </>
    );
  }
  if (courtesy === 3) {
    const dot = "absolute flex -translate-y-1/2 items-center gap-[0.35em] whitespace-nowrap";
    return (
      <>
        <p className={heading}>{c.chart.title}</p>
        <div className={`absolute top-[25%] bottom-[24%] left-[9%] w-[58%] border-b-2 border-l-2 border-[#12324a] ${text}`}>
          <span aria-hidden className="absolute inset-y-0 left-1/2 border-l border-dashed border-[#12324a]/45" />
          <span aria-hidden className="absolute inset-x-0 top-1/2 border-t border-dashed border-[#12324a]/45" />
          <span className="absolute top-0 right-full mr-[0.4em] h-full text-center text-[0.85em] whitespace-nowrap [writing-mode:vertical-rl]">{c.chart.up}</span>
          <span className="absolute top-full left-1/2 mt-[0.3em] -translate-x-1/2 text-[0.85em] whitespace-nowrap">{c.chart.right}</span>
          {c.chart.dots.map((name, i) => (
            <span key={name} className={dot} style={{ left: `${spots[i][0]}%`, top: `${100 - spots[i][1]}%` }}>
              <span aria-hidden className="size-[0.7em] rounded-full bg-[#5f9aa3]" /><span className="bg-white">{name}</span>
            </span>
          ))}
        </div>
        {/* Off the chart, in both senses. */}
        <span className={`absolute top-[12%] right-0 flex items-center gap-[0.35em] whitespace-nowrap ${text}`}>
          <span aria-hidden className="size-[0.7em] rounded-full bg-[#c4310f]" /><Marked answer={answer}>{answer}</Marked><sup>{c.chart.note[0]}</sup>
        </span>
        <p className="absolute inset-x-0 bottom-0 text-[max(0.7rem,2.4cqw)] leading-tight text-[#3f545c]">{c.chart.note}</p>
      </>
    );
  }
  if (courtesy === 4) {
    return (
      <>
        <p className={heading}>{c.contents.title}</p>
        <ol className={`mt-[3cqw] space-y-[1.5cqw] ${text}`}>
          {c.contents.rows.map(([chapter, page]) => (
            <li key={chapter} className="flex items-baseline gap-[0.6em]">
              <span>{Number(page) === answerPage(4) ? <mark className="bg-[#ffd766] px-[0.1em] text-inherit">{chapter}</mark> : chapter}</span>
              <span aria-hidden className="min-w-0 flex-1 border-b border-dotted border-[#12324a]/60" />
              <span className="font-mono">{page}</span>
            </li>
          ))}
        </ol>
      </>
    );
  }
  if (courtesy === 5) {
    return (
      <>
        <p className={heading}>{c.volumes}</p>
        <div aria-hidden className="mt-[4cqw] space-y-[3cqw]">
          {[0, 1].map((shelf) => (
            <div key={shelf} className="flex items-end gap-[0.5cqw] border-b-[0.8cqw] border-[#7a5a2a] px-[1cqw]">
              {Array.from({ length: 12 }, (_, i) => {
                const volume = shelf * 12 + i + 1;
                return (
                  <span key={volume} className="relative flex h-[13.5cqw] flex-1 items-end justify-center rounded-t-[0.4cqw] bg-[#1d4a86] pb-[1cqw] text-[max(0.5rem,2cqw)] text-white/90">
                    {volume === 12 && <span className="absolute -top-[2.4cqw] h-[4.4cqw] w-[1.5cqw] bg-[#ffc936]" />}
                    {volume}
                  </span>
                );
              })}
            </div>
          ))}
        </div>
      </>
    );
  }
  return (
    <div className="grid h-full place-content-center gap-[2cqw] text-center text-[#12324a]">
      <p className={text}>{c.cover.volume}</p>
      <p className="text-[max(1.1rem,5.4cqw)] font-semibold">{c.cover.title}</p>
      <p className="text-[max(0.7rem,2.3cqw)] text-[#3f545c]">{c.cover.all}</p>
    </div>
  );
}

/** The pages on either side of the one in the editor. */
function Thumbnails({ page, pages }: { page: number; pages: number }) {
  const first = Math.max(1, Math.min(page - 1, pages - 2));
  return (
    <ol aria-hidden className="hidden w-24 shrink-0 space-y-2.5 border-r border-[#c9c0ab] bg-[#e3ddcf] px-2 py-3 sm:block">
      {Array.from({ length: Math.min(3, pages) }, (_, i) => first + i).map((n) => (
        <li key={n}>
          <span className="block text-[0.6rem] text-[#5b6b70]">{figure(n)}</span>
          <span className={`block aspect-video space-y-1 border-2 bg-white p-1.5 ${n === page ? "border-[#c4310f]" : "border-transparent"}`}>
            <span className="block h-1 w-1/2 bg-[#1d4a86]/60" /><span className="block h-0.5 bg-[#b8c4c8]" /><span className="block h-0.5 w-4/5 bg-[#b8c4c8]" /><span className="block h-0.5 bg-[#b8c4c8]" />
          </span>
        </li>
      ))}
    </ol>
  );
}

export function ManagerDesk({ read, ending, onEnd, t }: ScreenProps) {
  const c = t.manager;
  const [courtesy, setCourtesy] = useState(0);
  const fee = REPORT_YEN[courtesy];
  const pages = pagesFor(fee);
  const page = answerPage(courtesy);
  /** The long reports are shown from the front, where the contents are. */
  const here = courtesy < 4 && page ? page : 1;
  const [who, remark, reply] = c.comments[courtesy];
  const answer = t.answer.join("");
  const side = (label: string, money: ReactNode, end = "") => (
    <p className={`min-w-0 text-xs leading-snug sm:text-sm ${end}`}><span className="block text-[#3f545c]">{label}</span><span className="font-mono">{money}</span></p>
  );
  return (
    <div role="group" aria-label={c.title} className="overflow-hidden rounded-lg border border-[#7a2a12]/50 bg-[#efeadf] text-[#1f2d33] shadow-xl">
      <div className="flex items-center gap-3 bg-[#9c3316] px-3 py-2 text-xs text-white">
        <span className="min-w-0 flex-1 truncate">{c.file}</span>
        <span className="hidden opacity-85 sm:inline">{c.saved}</span>
        <span aria-hidden className="flex items-center gap-2.5"><span className="w-2.5 border-b border-current" /><span className="size-2.5 border border-current" /><span className="text-sm leading-none">×</span></span>
      </div>
      <div aria-hidden className="flex gap-4 overflow-hidden border-b border-[#c9c0ab] bg-[#faf7f0] px-3 text-xs whitespace-nowrap">
        {c.tabs.map((tab, i) => <span key={tab} className={`py-1.5 ${i === c.tabs.length - 1 ? "border-b-2 border-[#c4310f] font-semibold text-[#a13212]" : ""}`}>{tab}</span>)}
      </div>

      <div className="flex bg-[#d9d2c1]">
        <Thumbnails page={here} pages={pages} />
        <div className="min-w-0 flex-1 p-1.5 sm:p-5">
          <div className="@container relative aspect-[4/3] w-full overflow-hidden bg-white shadow-[0_2px_10px_rgba(0,0,0,.28)] sm:aspect-video">
            {/* The blue is changed after the partner's remark. */}
            <span aria-hidden className={`absolute inset-x-0 top-0 h-[1.4cqw] ${courtesy ? "bg-[#1d4a86]" : "bg-[#7fb2d6]"}`} />
            <div key={courtesy} className="animate-fade-in-up absolute inset-x-[5cqw] top-[6cqw] bottom-[9cqw]">
              <Slide courtesy={courtesy} c={c} answer={answer} />
            </div>
            <p className="absolute inset-x-[5cqw] bottom-[2cqw] flex justify-between text-[max(0.5rem,1.7cqw)] text-[#6d7c82]">
              <span>{c.footer[0]}</span><span>{c.footer[1]}</span><span>{figure(here)}</span>
            </p>
          </div>
        </div>
      </div>

      <div key={courtesy} className="animate-fade-in-up flex gap-2.5 border-t border-[#c9c0ab] bg-[#faf7f0] px-3 py-2.5 text-[0.8125rem] leading-snug sm:px-4">
        <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-[#2f6f7e] text-xs text-white">{who[0]}</span>
        {/* Room for the longest remark, so that the knob below stays under the reader's finger. */}
        <div className="min-h-14 sm:min-h-10">
          <p><span className="font-semibold">{who}</span>　{remark}</p>
          {reply && <p className="mt-0.5 text-[#3f545c]">↳ <span className="font-semibold">{c.me}</span>　{reply}</p>}
        </div>
      </div>

      <div className="space-y-3 border-t border-[#c9c0ab] px-3 py-3.5 sm:px-4">
        {!ending && (
          <label className="block text-sm">
            <span className="flex justify-between"><span>{c.low}</span><span className="font-semibold text-[#a13212]">{c.knob}</span><span>{c.high}</span></span>
            <input
              type="range" min={0} max={COURTESY_MAX} step={1} value={courtesy} className={slider}
              aria-valuetext={fill(c.knobAt, { n: String(courtesy + 1), yen: yen(fee, t) })}
              onChange={(event) => setCourtesy(Number(event.target.value))}
            />
          </label>
        )}
        {/* One budget, seen from both sides of the street. The bar follows the knob, not the money: the small fees would not show. */}
        <div>
          <div className="flex justify-between gap-4">
            {side(c.earn, <Count value={fee} format={(n) => yen(n, t)} />)}
            {side(c.spend, <Count value={BUDGET_YEN - fee} format={(n) => fill(c.left, { yen: yen(n, t) })} />, "text-right")}
          </div>
          <div aria-hidden className="mt-1.5 flex h-3 overflow-hidden rounded-full bg-[#5f9aa3]">
            <span className="bg-[#e5b02f] transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${Math.max(1, (courtesy / COURTESY_MAX) * 100)}%` }} />
          </div>
          <p className="mt-1 text-right text-[0.65rem] text-[#4c5f66]">{c.bar}</p>
        </div>
        {!ending && (
          <button type="button" className={`${primary} bg-[#a13212] hover:bg-[#86290e]`} onClick={() => onEnd(reportEnding(courtesy))}>
            {c.send}<Seen when={read.has(reportEnding(courtesy))} t={t} />
          </button>
        )}
      </div>

      <p aria-live="polite" className="flex flex-wrap justify-between gap-x-4 bg-[#9c3316] px-3 py-1 text-xs text-white">
        <span>{fill(c.slide, { n: figure(here), all: figure(pages) })}</span>
        <span>{page ? fill(c.where, { n: figure(page) }) : c.nowhere}</span>
      </p>
    </div>
  );
}
