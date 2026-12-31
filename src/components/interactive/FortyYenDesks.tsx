"use client";

import Image from "next/image";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type messagesJa from "../../../messages/ja.json";
import {
  ANSWER_YEN, BOW_MAX, BUDGET_YEN, COURTESY_MAX, DOUBTS, doubtYen, LETTER_YEN, letterEnding, pagesFor, sealEnding, YEN_PER_TOKEN,
  type EndingId, type Person, type Read,
} from "@/lib/forty-yen-answer";
import { useReducedMotion } from "../figure-motion";

/**
 * The six screens of 「四十円の答え」. The higher the floor, the fewer the words: a chat and a mail program on the third,
 * a graph and a form on the twentieth, a table and a single sheet of paper on the fortieth.
 */

export type Copy = typeof messagesJa.fortyYen;
export type DeskProps = { person: Person; read: Read; ending?: EndingId; onEnd: (ending: EndingId) => void; t: Copy };
type Props = Omit<DeskProps, "person">;

const art = "/images/forty-yen-answer";
const paper = "bg-[#fdf6e2] text-[#0b2c3b]";
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c4310f]";
const key = `relative min-h-12 cursor-pointer rounded-md border border-[#0b3648]/40 bg-[#fffaf0] px-3 py-2.5 text-sm font-semibold text-[#0b2c3b] shadow-[0_3px_0_#0b3648] transition hover:bg-white active:translate-y-0.5 active:shadow-none disabled:cursor-default disabled:opacity-45 disabled:shadow-none motion-reduce:transition-none sm:text-base ${focus}`;
const slider = `h-11 w-full cursor-pointer accent-[#c4310f] disabled:cursor-default ${focus}`;

const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((s, [k, v]) => s.replace(`{${k}}`, v), text);
const yen = (n: number, t: Copy) => fill(t.yen, { n: n.toLocaleString("en-US") });

/** Marks a choice whose ending the reader has already seen. */
function Seen({ when, t }: { when: boolean; t: Copy }) {
  if (!when) return null;
  return (
    <span className="absolute -top-2 -right-1.5 grid size-5 place-items-center rounded-full bg-[#e5b02f] text-xs font-bold text-[#0b2c3b]">
      <span aria-hidden>✓</span><span className="sr-only">{t.read}</span>
    </span>
  );
}

/** A figure on the meter runs up to its new value; it lands at once when the reader prefers less motion. */
function Yen({ value, t }: { value: number; t: Copy }) {
  const box = useRef<HTMLSpanElement>(null);
  const shown = useRef(value);
  const reduced = useReducedMotion();
  const label = yen(value, t);
  useLayoutEffect(() => {
    const el = box.current;
    const from = shown.current;
    shown.current = value;
    if (!el || reduced || from === value) return;
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / 900);
      const at = Math.round((from + (value - from) * p ** 2) / YEN_PER_TOKEN) * YEN_PER_TOKEN;
      el.textContent = p === 1 ? label : yen(at, t);
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      el.textContent = label;
    };
  }, [value, label, reduced, t]);
  return <span ref={box} className="tabular-nums">{label}</span>;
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

function Frame({ title, aside, tone = "bg-[#0b3648]", children }: { title: string; aside?: ReactNode; tone?: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={title} className={`${tone} overflow-hidden rounded-xl text-[#f7ebcd] shadow-lg`}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-white/15 px-4 py-2.5 text-xs tracking-wide sm:text-sm">
        <span className="flex items-center gap-2"><span aria-hidden className="size-2 rounded-full bg-[#e5b02f]" />{title}</span>
        {aside}
      </div>
      {children}
    </div>
  );
}

/* ── Third floor, the firm: a chat with the machine, and a meter ───────────────────────── */

function RookieDesk({ read, ending, onEnd, t }: Props) {
  const c = t.rookie;
  const [doubts, setDoubts] = useState(0);
  // Once the machine has been doubted there is no handing in before the budget is gone.
  const midway = doubts > 0 && doubts < DOUBTS;
  const spent = ending === "others" ? BUDGET_YEN : doubtYen(doubts);
  // The talk scrolls inside its window, so that the buttons stay under the reader's finger.
  const talk = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    talk.current?.scrollTo({ top: talk.current.scrollHeight });
  }, [doubts, ending]);
  const said = (text: string) => <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-[#e5b02f] px-4 py-2 text-[#0b2c3b]">{text}</p>;
  return (
    <Frame
      title={c.title}
      aside={<span className="font-mono text-sm text-[#ffd766]">{c.meter} <Yen value={spent} t={t} /></span>}
    >
      <div aria-hidden className="h-1.5 bg-[#04202e]">
        <div className="h-full bg-[#e5b02f] transition-[width] duration-900 motion-reduce:transition-none" style={{ width: `${(spent / BUDGET_YEN) * 100}%` }} />
      </div>
      <div
        ref={talk} role="log" aria-label={c.title} tabIndex={0}
        className="scheme-dark max-h-[27rem] space-y-3 overflow-y-auto overscroll-contain px-4 py-5 text-[0.95rem] leading-relaxed focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#ffd766] sm:px-6"
      >
        {said(c.question)}
        <Tokens words={t.answer} t={t} />
        {c.replies.slice(1, doubts + 1).map((reply, i) => (
          <div key={i} className="space-y-3">
            {said(c.doubt)}
            <div className="space-y-0.5 border-l-2 border-[#5f9aa3] pl-3 text-sm text-[#a9cbd0]">
              <span className="text-xs">{c.thinking}</span>
              {c.mutters[i].map((line, j) => (
                <p key={line} className="animate-fade-in-up" style={{ animationDelay: `${j * 260}ms` }}>{line}</p>
              ))}
            </div>
            <p className={`${paper} animate-fade-in-up w-fit max-w-[90%] rounded-2xl rounded-bl-sm px-4 py-2 font-serif text-lg`} style={{ animationDelay: `${c.mutters[i].length * 260}ms` }}>{reply}</p>
          </div>
        ))}
        {ending === "others" && said(c.others)}
      </div>
      {!ending && (
        <div className="space-y-3 bg-[#04202e]/60 p-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <button type="button" className={key} disabled={doubts === DOUBTS} onClick={() => setDoubts(doubts + 1)}>
              {c.doubt}<Seen when={read.has("doubt")} t={t} />
            </button>
            <button type="button" className={key} disabled={doubts > 0} onClick={() => onEnd("others")}>
              {c.others}<Seen when={read.has("others")} t={t} />
            </button>
            <button type="button" className={`${key} bg-[#ffe3a0]`} disabled={midway} onClick={() => onEnd(doubts ? "doubt" : "forty")}>
              {midway ? c.left : c.submit}<Seen when={read.has(doubts ? "doubt" : "forty")} t={t} />
            </button>
          </div>
          <details className="text-sm text-[#a9cbd0]">
            <summary className="flex min-h-11 cursor-text list-none items-center rounded-md border border-white/20 px-3 focus-visible:outline-2 focus-visible:outline-[#ffd766]">{c.placeholder}</summary>
            <p className="px-3 pt-2">{c.free}</p>
          </details>
        </div>
      )}
    </Frame>
  );
}

/* ── Twentieth floor, the firm: a letter that grows with its courtesy ─────────────────── */

function ManagerDesk({ read, ending, onEnd, t }: Props) {
  const c = t.manager;
  const [courtesy, setCourtesy] = useState(0);
  const fee = LETTER_YEN[courtesy];
  // On a log scale the small fees show as well; what this side gains is what the window opposite loses.
  const share = courtesy / COURTESY_MAX;
  const bar = (label: string, height: number, tone: string, note?: ReactNode) => (
    <div className="flex h-36 w-20 flex-col items-center justify-end gap-1 text-center text-xs">
      {note}
      <div className={`w-10 ${tone} transition-[height] duration-500 motion-reduce:transition-none`} style={{ height: `${4 + height * 84}px` }} />
      <span>{label}</span>
    </div>
  );
  return (
    <Frame title={c.title} aside={<span className="font-mono text-sm text-[#ffd766]"><Yen value={fee} t={t} /></span>}>
      <div className="grid gap-5 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:p-6">
        <div className="relative isolate mb-9">
          {/* The pile under the top page. */}
          {Array.from({ length: Math.max(0, courtesy - 2) * 2 }, (_, i) => (
            <span key={i} aria-hidden className={`${paper} absolute inset-x-0 h-full border-b border-[#0b2c3b]/30 brightness-95`} style={{ top: `${(i + 1) * 4}px`, zIndex: -(i + 1) }} />
          ))}
          <div className={`${paper} relative min-h-40 px-4 py-4 font-serif leading-loose shadow-md`} aria-live="polite">
            <p key={courtesy} className="animate-fade-in-up">
              {c.letter[courtesy].split(c.letter[0]).map((part, i) => (
                <span key={i}>{i > 0 && <mark className="bg-[#ffd766] px-0.5 text-inherit">{c.letter[0]}</mark>}{part}</span>
              ))}
            </p>
            <p className="mt-3 border-t border-dashed border-[#0b2c3b]/30 pt-2 font-sans text-xs text-[#5b6b70]">
              {courtesy === COURTESY_MAX ? c.noPage : fill(c.page, { n: Math.ceil(pagesFor(fee) / 2).toLocaleString("en-US") })}
            </p>
          </div>
        </div>
        <div className="flex items-end justify-center gap-3 border-b border-white/30">
          {bar(c.mine, share, "bg-[#e5b02f]")}
          {bar(c.theirs, 1 - share, "bg-[#5f9aa3]")}
        </div>
      </div>
      {!ending && (
        <div className="space-y-3 bg-[#04202e]/60 p-4 sm:px-6">
          <label className="block text-sm">
            <span className="flex justify-between"><span>{c.low}</span><span className="font-semibold text-[#ffd766]">{c.knob}</span><span>{c.high}</span></span>
            <input
              type="range" min={0} max={COURTESY_MAX} step={1} value={courtesy} className={slider}
              aria-valuetext={fill(c.knobAt, { n: String(courtesy + 1), yen: yen(fee, t) })}
              onChange={(event) => setCourtesy(Number(event.target.value))}
            />
          </label>
          <button type="button" className={`${key} w-full`} onClick={() => onEnd(letterEnding(courtesy))}>
            {c.send}<Seen when={read.has(letterEnding(courtesy))} t={t} />
          </button>
        </div>
      )}
    </Frame>
  );
}

/* ── Fortieth floor, both sides: things on a table ────────────────────────────────────── */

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

function PartnerDesk({ read, ending, onEnd, t }: Props) {
  const c = t.partner;
  const things = [["slip", c.slip, "aloud"], ["cup", c.cup, "silence"], ["cards", c.cards, "cards"]] as const;
  return (
    <Frame title={c.title} tone="bg-[#062a3b]">
      <div className="grid grid-cols-3 px-1 pt-2 sm:px-3">
        {things.map(([name, label, id]) => (
          <Thing key={name} name={name} label={label} onPick={ending ? undefined : () => onEnd(id)} chosen={ending === id} dim={!!ending && ending !== id} seen={read.has(id) && !ending} t={t} />
        ))}
      </div>
      <details className="group mx-auto my-4 w-56 text-sm">
        <summary className={`${paper} grid min-h-11 cursor-pointer list-none place-items-center shadow-md transition-transform group-open:hidden hover:-rotate-1 focus-visible:outline-2 focus-visible:outline-[#ffd766] motion-reduce:transition-none`}>{c.bill}</summary>
        <dl className={`${paper} animate-fade-in-up space-y-1 px-4 py-3 font-serif text-base shadow-md`}>
          {c.items.map(([item, price]) => (
            <div key={item} className="flex justify-between border-b border-dotted border-[#0b2c3b]/40"><dt>{item}</dt><dd>{price}</dd></div>
          ))}
        </dl>
      </details>
    </Frame>
  );
}

function DirectorDesk({ read, ending, onEnd, t }: Props) {
  const c = t.director;
  const [glasses, setGlasses] = useState(false);
  const [hush, setHush] = useState(false);
  const done = !!ending;
  const focusShift = "transition-[filter] duration-700 motion-reduce:transition-none";
  return (
    <Frame title={c.title} tone="bg-[#8f2410]">
      <div className="relative overflow-hidden border-b-4 border-[#04202e]">
        <Image
          src={`${art}/view-40.webp`} width={940} height={470} alt={t.views.top}
          className={`w-full -scale-x-100 ${focusShift} ${glasses ? "blur-[7px]" : ""}`}
        />
      </div>
      <div className="px-4 pt-5 pb-3 sm:px-8">
        <div className={`${paper} mx-auto max-w-md -rotate-1 px-5 py-6 text-center shadow-lg`}>
          <p className="font-serif text-3xl font-bold sm:text-4xl">{t.answer.join("")}</p>
          <button
            type="button" disabled={glasses || done} onClick={() => setHush(true)}
            aria-label={glasses ? c.fine : c.hush}
            className={`mt-4 block w-full text-xs leading-relaxed ${focusShift} ${glasses ? "" : "cursor-help blur-[3px] select-none"} ${focus}`}
          >
            {c.fine}
          </button>
        </div>
        <p aria-live="polite" className="min-h-7 pt-3 text-center text-sm">{hush && !glasses && !done ? c.hush : ""}</p>
      </div>
      <div className="grid grid-cols-3 border-t border-white/15 px-1 sm:px-3">
        <Thing
          name="glasses" label={glasses ? c.off : c.wear} chosen={glasses || ending === "glasses"} dim={done && ending !== "glasses"}
          onPick={done ? undefined : () => { setGlasses(!glasses); if (glasses) onEnd("glasses"); }} seen={!done && read.has("glasses")} t={t}
        />
        <Thing name="phone" label={c.phone} onPick={done || glasses ? undefined : () => onEnd("elsewhere")} chosen={ending === "elsewhere"} dim={glasses || (done && ending !== "elsewhere")} seen={!done && !glasses && read.has("elsewhere")} t={t} />
        <Thing name="stamp" label={c.stamp} onPick={done || glasses ? undefined : () => onEnd("approve")} chosen={ending === "approve"} dim={glasses || (done && ending !== "approve")} seen={!done && !glasses && read.has("approve")} t={t} />
      </div>
    </Frame>
  );
}

/* ── Twentieth floor, the client: how far does the seal bow? ──────────────────────────── */

function Seal({ text, bow, delay }: { text: string; bow: number; delay?: number }) {
  return (
    <span
      aria-hidden
      className={`grid size-8 place-items-center rounded-full border-2 border-[#c4310f] font-serif text-sm leading-none text-[#c4310f] sm:size-14 sm:border-[3px] sm:text-xl ${delay === undefined ? "" : "animate-fade-in-up"}`}
      style={{ rotate: `${-bow}deg`, animationDelay: `${delay ?? 0}ms` }}
    >
      {text}
    </span>
  );
}

function ChiefDesk({ read, ending, onEnd, t }: Props) {
  const c = t.chief;
  const [bow, setBow] = useState(12);
  const at = c.line.length - 1;
  // Everybody bows a little lower than the person below, until the president's seal stands on its head.
  const bowOf = (i: number) => {
    if (i === at) return bow;
    return ending === "deep" ? 180 - (i * (180 - bow)) / at : Math.max(bow, 14);
  };
  return (
    <Frame title={c.title} aside={<span className="text-[#ffd766]">{c.clock}</span>}>
      <div className={`${paper} m-2 space-y-5 px-2.5 py-5 shadow-md sm:m-5 sm:px-6`}>
        <div className="font-serif">
          <p className="text-lg">{c.request}</p>
          <p className="text-2xl">{c.amount}</p>
        </div>
        <div className="grid grid-cols-6 border border-[#0b2c3b]/60 text-center text-[0.65rem] sm:text-xs">
          {c.line.map(([title, letter], i) => (
            <div key={title} className="not-first:border-l not-first:border-[#0b2c3b]/60">
              <p className="border-b border-[#0b2c3b]/60 py-1">{title}</p>
              <div className="grid h-14 place-items-center sm:h-20">
                {(i === at || (ending && i < at)) && <Seal text={letter} bow={bowOf(i)} delay={i === at ? undefined : (at - i) * 350} />}
              </div>
            </div>
          ))}
        </div>
        <details className="text-sm text-[#4c5f66]">
          <summary className={`cursor-pointer ${focus}`}>{c.last}</summary>
          <p className="animate-fade-in-up pt-1">{c.lastNote}</p>
        </details>
      </div>
      {!ending && (
        <div className="space-y-3 bg-[#04202e]/60 p-4 sm:px-6">
          <label className="block text-sm">
            <span className="flex justify-between"><span>{c.tilt}</span><span className="font-mono text-[#ffd766]">{fill(c.degrees, { n: String(bow) })}</span></span>
            {/* Negative values, so that pulling the knob to the left leans the seal to the left. */}
            <input
              type="range" min={-BOW_MAX} max={0} step={1} value={-bow} className={slider}
              aria-valuetext={fill(c.degrees, { n: String(bow) })} onChange={(event) => setBow(Math.abs(Number(event.target.value)))}
            />
          </label>
          <button type="button" className={`${key} w-full`} onClick={() => onEnd(sealEnding(bow))}>
            {c.stamp}<Seen when={read.has(sealEnding(bow))} t={t} />
          </button>
        </div>
      )}
    </Frame>
  );
}

/* ── Third floor, the client: the answer arrives as company mail ──────────────────────── */

function StaffDesk({ read, ending, onEnd, t }: Props) {
  const c = t.staff;
  const actions = [["home", c.home], ["reply", c.reply], ["box", c.box]] as const;
  return (
    <Frame title={c.title} aside={<span className="font-mono">{c.time}</span>}>
      <div className={`${paper} space-y-4 px-4 py-5 text-[0.95rem] sm:px-6`}>
        <div className="space-y-0.5 border-b border-[#0b2c3b]/25 pb-3">
          <p className="text-lg font-semibold wrap-anywhere">{c.subject}</p>
          <p className="text-sm text-[#4c5f66]">{c.from} → {c.to}</p>
        </div>
        <p>{c.body}</p>
        <details className="rounded-md border border-[#0b2c3b]/30">
          <summary className={`min-h-11 cursor-pointer px-3 py-2.5 text-sm wrap-anywhere ${focus}`}>{c.file} <span className="text-[#4c5f66]">{fill(t.tokens, { n: String(ANSWER_YEN / YEN_PER_TOKEN) })}</span></summary>
          <div className="px-3 pb-4 text-center"><Tokens words={t.answer} t={t} /></div>
        </details>
        <p className="border-t border-dashed border-[#0b2c3b]/30 pt-3 text-sm text-[#4c5f66]">{c.quiz} {c.quizEmpty}</p>
      </div>
      <div className="grid gap-3 bg-[#04202e]/60 p-4 sm:grid-cols-3">
        {actions.map(([id, label]) => (
          <button key={id} type="button" className={`${key} ${ending === id ? "bg-[#ffe3a0] opacity-100!" : ""}`} disabled={!!ending} onClick={() => onEnd(id)}>
            {label}<Seen when={!ending && read.has(id)} t={t} />
          </button>
        ))}
      </div>
    </Frame>
  );
}

const desks = {
  rookie: RookieDesk, manager: ManagerDesk, partner: PartnerDesk, director: DirectorDesk, chief: ChiefDesk, staff: StaffDesk,
};

export function Desk({ person, ...props }: DeskProps) {
  const Screen = desks[person.id];
  return <Screen {...props} />;
}
