"use client";

import Image from "next/image";
import {
  Children, Fragment, isValidElement, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode,
} from "react";
import messagesEn from "../../../messages/en.json";
import messagesJa from "../../../messages/ja.json";
import {
  allDark, isDark, nextPerson, people, windows, type EndingId, type Person, type Read,
} from "@/lib/forty-yen-answer";
import { useReducedMotion } from "../figure-motion";
import { Badge } from "./FortyYenBadge";
import { Desk } from "./FortyYenDesks";
import { art, Tokens, type Copy } from "./FortyYenParts";
import { InteractiveDemo } from "./InteractiveDemo";

/**
 * 「四十円の答え」: six people in two office towers receive the same four-token answer and each reads it as the answer
 * to a question of their own. The reader picks a lit window, works that person's screen, and gets one of three endings.
 *
 * The prose stays in the MDX, one <section id="..."> per scene and ending. The desks are gathered in FortyYenDesks.tsx,
 * and the paths and sums are in src/lib/forty-yen-answer.ts.
 */

type Visit = { person: Person; ending?: EndingId; turn: number };
/** The parts of the card that take the reader's attention, named in data-place. */
type Place = "towers" | "scene" | "desk" | "ending" | "coda";

/** A story is set in Mincho, as in a paperback; the screens on the desks keep the plain type of screens. */
const mincho = "[--font-display-serif:'Hiragino_Mincho_ProN','Noto_Serif_JP','BIZ_UDPMincho','Yu_Mincho',serif]";
const facade =
  "bg-[#072c3d] bg-[image:repeating-linear-gradient(90deg,#1f5061_0_5px,transparent_5px_15px),repeating-linear-gradient(0deg,#1f5061_0_7px,transparent_7px_17px)]";
const goAhead =
  "min-h-12 cursor-pointer rounded-md border border-[#0b3648] bg-[#0b3648] px-6 py-2.5 font-semibold text-[#fbeecb] transition-colors hover:bg-[#14506a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transition-none dark:border-[#e5b02f]/60";
const goElse =
  "min-h-11 cursor-pointer rounded px-2 text-sm text-muted-foreground underline decoration-dotted underline-offset-4 hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent";
/** What each window looks out on at the hour of the scene. The director's is on his desk. */
const views = {
  rookie: ["view-3-morning", "morning"], manager: ["view-20", "middle"], partner: ["view-40", "top"], director: undefined,
  chief: ["view-20", "middle"], staff: ["view-3", "low"],
} as const;

function Window({ person, read, open, onEnter, t }: {
  person: Person; read: Read; open: boolean; onEnter: (person: Person) => void; t: Copy;
}) {
  const who = t.people[person.id];
  const dark = isDark(person, read);
  return (
    <div className={`${facade} px-2 py-2.5`}>
      <button
        type="button"
        aria-pressed={open}
        onClick={() => onEnter(person)}
        className="group relative mx-auto block w-full max-w-46 cursor-pointer overflow-hidden border-4 border-[#04202e] bg-[#04202e] text-center outline-offset-2 focus-visible:outline-3 focus-visible:outline-[#ffd766] aria-pressed:border-[#d8391b]"
      >
        <span className="relative block overflow-hidden">
          <Image
            src={`${art}/window-${person.id}.webp`} width={412} height={440} alt={who.alt}
            className={`w-full transition duration-700 motion-reduce:transition-none ${dark ? "brightness-[.2] saturate-50" : "group-hover:scale-[1.03] group-hover:brightness-110"}`}
          />
          {dark && (
            <span className="absolute inset-0 grid place-items-center break-keep px-1.5 font-serif text-[0.95rem] leading-relaxed text-balance text-[#fbe7b0] sm:text-xl">
              {who.question}
            </span>
          )}
        </span>
        <span className="flex flex-col items-center justify-between gap-1 px-1 py-1.5 text-[#f3e6c4] sm:flex-row sm:px-2">
          <span className="font-serif text-[0.95rem] leading-tight sm:text-lg">{who.title}</span>
          <span className="flex gap-1" role="img" aria-label={t.seen.replace("{n}", String(person.endings.filter((id) => read.has(id)).length))}>
            {person.endings.map((id) => (
              <span key={id} className={`size-1.5 rounded-full ${read.has(id) ? "bg-[#ffc936]" : "bg-[#f3e6c4]/30"}`} />
            ))}
          </span>
        </span>
      </button>
    </div>
  );
}

function Towers({ read, visit, onEnter, t }: {
  read: Read; visit?: Visit; onEnter: (person: Person) => void; t: Copy;
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_2.75rem_minmax(0,1fr)] bg-[#031a26] px-2 pt-3 text-[#f3e6c4] sm:grid-cols-[minmax(0,1fr)_4.5rem_minmax(0,1fr)] sm:px-5">
      <span className="self-end pb-2 text-center text-[0.7rem] leading-snug text-balance sm:text-sm">{t.firm}</span>
      <span />
      <span className="self-end pb-2 text-center text-[0.7rem] leading-snug text-balance sm:text-sm">{t.client}</span>
      {[0, 2, 4].map((i) => (
        <Fragment key={i}>
          <Window person={windows[i]} read={read} open={visit?.person === windows[i]} onEnter={onEnter} t={t} />
          <span className="self-center text-center text-xs text-[#9dbcc0] sm:text-sm">
            {t.floors[windows[i].floor]}<span className="mt-1.5 block text-[0.625rem] leading-tight text-balance text-[#86a9ae] sm:text-xs">{t.lifts[windows[i].floor]}</span>
          </span>
          <Window person={windows[i + 1]} read={read} open={visit?.person === windows[i + 1]} onEnter={onEnter} t={t} />
        </Fragment>
      ))}
    </div>
  );
}

/** Where the answer is on its way up one tower and down the other. */
function Route({ person }: { person: Person }) {
  const spots = [[9, 41], [9, 25], [9, 9], [47, 9], [47, 25], [47, 41]];
  const here = people.indexOf(person);
  return (
    <svg viewBox="0 0 56 50" aria-hidden className="h-12 w-14 shrink-0 text-muted-foreground">
      <path d="M9 41V9H47V41" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2 3" />
      {spots.map(([x, y], i) => (
        <rect
          key={i} x={x - 5} y={y - 5} width="10" height="10"
          className={i === here ? "fill-[#e5b02f] stroke-[#8a5f00]" : "fill-background stroke-current"} strokeWidth="1.5"
        />
      ))}
    </svg>
  );
}

/**
 * The reader asks something too. The question is left off, the answer is always the same, and when the light goes out
 * only the question stays on the glass, as it did in the other six windows.
 */
function LastWindow({ told, t }: { told: ReactNode; t: Copy }) {
  const c = t.reader;
  const [subject, setSubject] = useState("");
  const [asked, setAsked] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const reply = useRef<HTMLDivElement>(null);
  const glass = useRef<HTMLDialogElement>(null);
  const started = useRef(false);
  useLayoutEffect(() => {
    if (started.current) (asked ? reply : input).current?.focus({ preventScroll: true });
  }, [asked]);
  // No scrollbar beside the dark window, and never one missing after it.
  const page = (overflow: "hidden" | "") => { document.documentElement.style.overflow = overflow; };
  useEffect(() => () => page(""), []);
  const lightsOut = () => {
    page("hidden");
    glass.current?.showModal();
  };
  const turn = (next: boolean) => {
    started.current = true;
    setAsked(next);
  };
  const ask = (event: FormEvent) => {
    event.preventDefault();
    if (subject.trim()) turn(true);
  };
  const late = (ms: number) => ({ animationDelay: `${ms}ms` });
  return (
    <div className="bg-[#ffd766] px-4 py-9 text-[#0b2c3b] sm:px-8">
      {!asked ? (
        <form onSubmit={ask} className="mx-auto flex max-w-lg flex-wrap items-baseline justify-center gap-x-1.5 gap-y-5 font-serif text-2xl">
          {c.before && <span>{c.before}</span>}
          <input
            ref={input} value={subject} onChange={(event) => setSubject(event.target.value)}
            aria-label={c.label} maxLength={24} autoComplete="off"
            className="w-44 border-b-2 border-dotted border-[#0b2c3b] bg-transparent px-1 text-center outline-none focus-visible:border-solid focus-visible:border-[#c4310f]"
          />
          <span>{c.after}</span>
          <button type="submit" disabled={!subject.trim()} className="ml-3 min-h-11 cursor-pointer rounded-md bg-[#0b3648] px-5 font-sans text-base text-[#fbeecb] transition-colors hover:bg-[#14506a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c4310f] disabled:cursor-default disabled:opacity-40">
            {c.ask}
          </button>
        </form>
      ) : (
        <div ref={reply} tabIndex={-1} className="space-y-7 text-center outline-none">
          <div className="animate-fade-in-up" style={late(500)}><Tokens words={c.answer} t={t} /></div>
          <div className="animate-fade-in-up [&_*]:text-[#0b2c3b]!" style={late(1700)}>{told}</div>
          <div className="animate-fade-in-up flex flex-wrap items-center justify-center gap-4" style={late(2900)}>
            <button type="button" className={goAhead} onClick={lightsOut}>{c.off}</button>
            <button type="button" className={`${goElse} text-[#0b2c3b]!`} onClick={() => turn(false)}>{c.again}</button>
          </div>
        </div>
      )}
      <dialog
        ref={glass} aria-label={t.night} onClose={() => page("")}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-[#010e16] text-[#fbe7b0] transition-opacity duration-[1800ms] motion-reduce:transition-none open:grid open:place-items-center starting:open:opacity-0"
      >
        <p className="px-6 text-center font-serif text-2xl leading-relaxed text-balance opacity-70 sm:text-4xl">
          {c.before}{subject.trim()}{c.after}
        </p>
        <button type="button" onClick={() => glass.current?.close()} className="fixed bottom-6 left-1/2 min-h-11 -translate-x-1/2 cursor-pointer rounded px-4 text-sm opacity-60 transition-opacity hover:opacity-100 focus-visible:outline-1 focus-visible:outline-[#fbe7b0]">
          {c.on}
        </button>
      </dialog>
    </div>
  );
}

export function FortyYenAnswer({ locale, children }: { locale: string; children: ReactNode }) {
  const t = locale === "en" ? messagesEn.fortyYen : messagesJa.fortyYen;
  const [read, setRead] = useState<Read>(() => new Set());
  const [visit, setVisit] = useState<Visit>();
  const [coda, setCoda] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const goTo = useRef<Place>(undefined);
  const reduced = useReducedMotion();

  const chapters = new Map<string, ReactNode>();
  Children.forEach(children, (child) => {
    if (isValidElement<{ id?: string }>(child) && child.props.id) chapters.set(child.props.id, child);
  });
  const chapter = (id: Person["id"] | EndingId | "dark" | "lit" | "told") => {
    const node = chapters.get(id);
    if (!node) throw new Error(`FortyYenAnswer: the ${locale} post has no section "${id}"`);
    return (
      <div className={`font-serif text-[1.075rem] text-foreground sm:text-lg [&_p+p]:mt-4 ${locale === "ja" ? "leading-loose" : "leading-relaxed"}`}>
        {node}
      </div>
    );
  };

  useLayoutEffect(() => {
    const place = goTo.current && root.current?.querySelector<HTMLElement>(`[data-place="${goTo.current}"]`);
    goTo.current = undefined;
    if (!place) return;
    place.focus({ preventScroll: true });
    place.scrollIntoView({ behavior: "instant", block: "start" });
  }, [visit, coda]);

  // The lights go out one after another, in the order the answer went round.
  useEffect(() => {
    if (!coda || reduced) return;
    const lights = people.map((person, i) =>
      root.current?.querySelector(`img[src*="window-${person.id}"]`)?.animate(
        [{ filter: "brightness(1)" }, { filter: "brightness(.2) saturate(.5)" }],
        { duration: 260, delay: 300 + i * 420, fill: "backwards", easing: "steps(3)" },
      ),
    );
    return () => lights.forEach((light) => light?.cancel());
  }, [coda, reduced]);

  const show = (place: Place, next?: Visit, last = false) => {
    goTo.current = place;
    setVisit(next);
    setCoda(last);
  };
  const turn = (visit?.turn ?? 0) + 1;
  const enter = (person: Person) => show("scene", { person, turn });
  const finish = (ending: EndingId) => {
    if (!visit) return;
    setRead(new Set(read).add(ending));
    // The section chief's form stays in view, so that the reader sees the seals climb to the president.
    show(visit.person.id === "chief" ? "desk" : "ending", { ...visit, ending });
  };

  // Follow the answer to the next desk while there is still a light on there; otherwise go back to the towers.
  const after = visit && nextPerson(visit.person);
  const next = after && !isDark(after, read) ? after : undefined;
  const over = allDark(read);
  const view = visit && views[visit.person.id];
  const onward = () => {
    if (next) enter(next);
    else show("towers", undefined, over);
  };
  const stop = "scroll-mt-16 outline-none";
  return (
    <InteractiveDemo>
      <div ref={root} className={`-m-5 bg-background ${locale === "ja" ? mincho : ""}`}>
        <div data-place="towers" tabIndex={-1} className={stop}>
          <h2 className="bg-[#031a26] px-4 pt-4 text-center font-serif text-xl text-[#fbe7b0]">{coda ? t.night : t.choose}</h2>
          <noscript><p className="bg-[#031a26] p-4 text-center text-[#f3e6c4]">{t.noScript}</p></noscript>
          <Towers read={read} visit={visit} onEnter={enter} t={t} />
        </div>

        {visit && (
          <div key={visit.person.id} data-place="scene" tabIndex={-1} className={`${stop} space-y-6 px-4 pt-7 pb-8 sm:px-8`}>
            <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-5 border-b border-border pb-6 sm:justify-between">
              <div className="flex w-full items-center justify-between gap-4 sm:w-auto sm:flex-1">
                <div>
                  <p className="text-sm text-muted-foreground">{t[visit.person.side]}　{t.floors[visit.person.floor]}</p>
                  <h3 className="font-serif text-3xl whitespace-nowrap">{t.people[visit.person.id].title}</h3>
                  <p className="mt-1 font-mono text-sm">{t.people[visit.person.id].when}</p>
                </div>
                <Route person={visit.person} />
              </div>
              <Badge person={visit.person} t={t} />
            </div>
            {view && (
              <Image
                src={`${art}/${view[0]}.webp`} width={912} height={456} alt={t.views[view[1]]}
                className={`w-full border-x-8 border-y-4 border-[#04202e] ${visit.person.id === "manager" ? "-scale-x-100" : ""}`}
              />
            )}
            {chapter(visit.person.id)}
            <div data-place="desk" tabIndex={-1} className={stop}>
              <Desk key={visit.turn} person={visit.person} read={read} ending={visit.ending} onEnd={finish} t={t} />
            </div>

            {visit.ending && (
              <div data-place="ending" tabIndex={-1} className={`${stop} space-y-7 pt-2`}>
                {chapter(visit.ending)}
                {/* The print gives the ending away, so it comes after the last line, like a tailpiece in a book. */}
                <Image
                  key={visit.ending} src={`${art}/end-${visit.ending}.webp`} width={480} height={480} alt={t.alts[visit.ending]}
                  className="mx-auto w-60 border-4 border-[#04202e] sm:w-72"
                />
                <div className="flex flex-col items-center gap-3 border-t border-border pt-6">
                  <button type="button" className={goAhead} onClick={onward}>
                    {over ? t.lookUp : next && visit.person.id !== "staff" ? t.onward[visit.person.id] : t.change}
                  </button>
                  <div className="flex flex-wrap justify-center gap-x-5">
                    <button type="button" className={goElse} onClick={() => show("desk", { person: visit.person, turn })}>{t.otherwise}</button>
                    {(over || next) && <button type="button" className={goElse} onClick={() => show("towers")}>{t.change}</button>}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {coda && (
          <div className="space-y-8 pt-8">
            <div className="px-4 sm:px-8">{chapter("dark")}</div>
            <Image src={`${art}/night.webp`} width={1280} height={853} alt={t.nightAlt} className="w-full" />
            <div className="px-4 sm:px-8">{chapter("lit")}</div>
            <LastWindow told={chapter("told")} t={t} />
          </div>
        )}
      </div>
    </InteractiveDemo>
  );
}
