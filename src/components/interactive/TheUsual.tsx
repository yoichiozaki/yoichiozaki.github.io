"use client";

import Image from "next/image";
import { Children, isValidElement, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import messagesEn from "../../../messages/en.json";
import messagesJa from "../../../messages/ja.json";
import {
  endings, receipt, seats, visitCard,
  type Choice, type Decision, type Ending, type Scene, type Seat,
} from "@/lib/the-usual";
import { useReducedMotion } from "../figure-motion";
import { InteractiveDemo } from "./InteractiveDemo";

type Copy = typeof messagesJa.theUsual;
type Visit = { seat: Seat; steps: Choice[] };
type Corner = "left" | "right";

const paper = "bg-[#f8ecd2] text-[#152f30] dark:bg-[#ebdcbc]";
const keycap = "relative flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-md border border-[#fdf4dc] bg-[#f8ecd2] px-3 py-3 text-sm font-semibold text-[#123235] shadow-[0_4px_0_#aa8964] transition hover:bg-white active:translate-y-0.5 active:shadow-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-reduce:transition-none sm:text-base";
const link = "min-h-11 cursor-pointer rounded px-2 text-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-accent";

function Controls({ scene, onChoose, read, t }: {
  scene: Decision; onChoose: (choice: Choice) => void; read: ReadonlySet<Ending>; t: Copy;
}) {
  const screen = t.screens[scene.id];
  const sign = scene.id === "pronoun";
  return (
    <div role="group" aria-label={screen.from} className="rounded-xl bg-[#13393b] p-3.5 text-[#fff2d2] shadow-inner sm:p-5">
      <div className="flex items-center gap-2 font-mono text-xs tracking-wide">
        <span aria-hidden className="size-2 rounded-full bg-[#ff8150] shadow-[0_0_7px_#ff6b35] motion-safe:animate-[pulse_1.5s_ease-in-out_2]" />
        {screen.from}
        <span aria-hidden className="ml-auto h-2 w-10 bg-[repeating-linear-gradient(90deg,#092528_0_3px,transparent_3px_6px)]" />
      </div>
      <div className="mt-3 rounded-md border border-[#43615b] bg-[#08272a] px-4 py-3 font-mono text-[0.95rem] leading-7 text-[#e7ebbf] shadow-inner">
        <p className="animate-fade-in-up">{screen.line}<span aria-hidden className="ml-2 inline-block h-4 w-2 translate-y-0.5 bg-current motion-safe:animate-[pulse_1s_ease-in-out_3]" /></p>
      </div>
      <div className={`mt-4 mb-1 grid gap-3 ${scene.id === "private" ? "" : "grid-cols-2"}`}>
        {scene.choices.map((choice) => (
          <button
            key={choice.id}
            type="button"
            onClick={() => onChoose(choice)}
            className={`${keycap} group text-balance ${choice.id === "ring" ? "flex-col" : ""}`}
          >
            {choice.id === "ring" && (
              <span className="@container relative block w-full overflow-hidden rounded-sm">
                <Image src="/images/the-usual/paper.webp" width={1024} height={328} alt={t.art.paper} className="w-full" />
                <span className="absolute top-[51%] left-[49%] -translate-1/2 -rotate-6 font-serif text-[3.4cqw] font-normal leading-none text-[#5d4e39]">{t.coffee}</span>
                <span aria-hidden className="absolute top-[54%] left-1/2 aspect-square w-[22%] -translate-1/2 rounded-full border-2 border-dashed border-[#992e14] transition-transform group-hover:scale-90 group-active:scale-50 motion-reduce:transition-none" />
              </span>
            )}
            {choice.id === "coin" && (
              <span aria-hidden className="hidden size-9 place-items-center rounded-full border-4 border-double border-[#766e56] bg-[#d9d2bc] font-mono text-xs sm:grid">100</span>
            )}
            {choice.id === "knock" && (
              <span aria-hidden className="hidden h-7 w-10 rounded bg-[repeating-linear-gradient(90deg,#173a3a_0_4px,#b59e79_4px_6px)] sm:block" />
            )}
            <span className={sign ? "grid size-16 -rotate-6 place-items-center rounded-full border-4 border-double border-[#aa371b] font-serif text-[#a5351c] transition-transform group-hover:rotate-0 group-active:scale-90 motion-reduce:transition-none" : undefined}>
              {t.actions[choice.id]}
            </span>
            {endings(choice).every((end) => read.has(end)) && (
              <span className="absolute top-0.5 right-1 text-xs leading-none text-[#943715]">
                <span aria-hidden>✓</span><span className="sr-only">{t.read}</span>
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

function Printout({ scene, t }: { scene: Scene; t: Copy }) {
  const slip = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const { words, yen } = receipt([scene]);
  const ring = scene.id === "ring";
  useLayoutEffect(() => {
    if (reduced || !slip.current) return;
    const print = slip.current.animate(
      [{ clipPath: "inset(0 0 100%)" }, { clipPath: "inset(0 0 0%)" }],
      { duration: 420, easing: "steps(8)" },
    );
    const mark = ring && slip.current.querySelector("strong")?.animate(
      [{ transform: "scale(4)", color: "#985534" }, { transform: "scale(1)" }],
      { duration: 800, delay: 220, fill: "backwards" },
    );
    return () => {
      print.cancel();
      if (mark) mark.cancel();
    };
  }, [reduced, ring]);

  return (
    <div className="mx-auto max-w-sm rounded-t-md border-t-[6px] border-[#153b3b] px-2">
      <div ref={slip} className={`${paper} flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-[#9f8a63] px-4 py-3 font-mono shadow-sm`}>
        <div className="flex flex-wrap divide-x divide-dashed divide-[#b99f75]">
          {words.map((word) => (
            <strong key={word} className="min-w-7 px-2 text-center text-lg">
              {word === "stop" ? <span role="img" aria-label={t.period}>{t.words[word]}</span> : t.words[word]}
            </strong>
          ))}
        </div>
        <span className="text-sm">{t.print} +¥{yen}</span>
      </div>
    </div>
  );
}

function LastCup({ corner, t }: { corner: Corner; t: Copy }) {
  const [lifted, setLifted] = useState(false);
  return (
    <button
      type="button"
      onClick={() => setLifted(!lifted)}
      className="group block w-full cursor-pointer rounded-lg pb-3 text-center focus-visible:outline-2 focus-visible:outline-[#a5361a]"
    >
      <span className="relative grid h-40 place-items-center overflow-hidden">
        <span
          aria-hidden={!lifted}
          className={`font-serif text-xl transition-opacity duration-300 motion-reduce:transition-none ${lifted ? "opacity-100 delay-300" : "opacity-0"}`}
        >
          {t.tomorrow}
          <span aria-hidden className={`ml-0.5 inline-block size-2 rounded-full border-2 border-[#a15a27] transition-transform duration-700 motion-reduce:transition-none ${lifted ? "scale-100" : "-translate-x-16 -translate-y-1 scale-[11]"}`} />
        </span>
        <svg
          viewBox="0 0 200 150" aria-hidden
          className={`absolute h-full transition-transform duration-500 motion-reduce:transition-none ${lifted ? "-translate-y-[110%] rotate-6" : "group-hover:-translate-y-1"}`}
        >
          <ellipse cx="94" cy="83" rx="71" ry="66" fill="#8e643e" opacity=".26" />
          <circle cx="100" cy="75" r="66" fill="#104448" />
          <circle cx="100" cy="75" r="61" fill="none" stroke="#e9c58b" strokeWidth="2" />
          <circle cx="100" cy="75" r="50" fill="#092829" />
          <g transform={corner === "left" ? "translate(200 0) scale(-1 1)" : undefined} fill="none">
            <path d="M137 62 Q184 50 183 75 Q182 98 137 88" stroke="#104448" strokeWidth="14" />
            <path d="M137 62 Q184 50 183 75 Q182 98 137 88" stroke="#f6dfb5" strokeWidth="9" />
          </g>
          <circle cx="100" cy="75" r="44" fill="#382119" stroke="#fdf1d8" strokeWidth="6" />
          <circle cx="100" cy="75" r="39" fill="none" stroke="#bd6a33" strokeWidth="2" strokeDasharray="84 5 17 6" />
          <path d="M68 77 Q73 42 108 44 Q82 49 77 79Z M79 87 l-10 4 -3 -9 11 -1Z" fill="#f8d48d" opacity=".75" />
        </svg>
      </span>
      <span className="text-sm underline underline-offset-4">{lifted ? t.lower : t.lift}</span>
    </button>
  );
}

export function TheUsual({ locale, children }: { locale: string; children: ReactNode }) {
  const t = locale === "en" ? messagesEn.theUsual : messagesJa.theUsual;
  const [visit, setVisit] = useState<Visit>();
  const [read, setRead] = useState<ReadonlySet<Ending>>(() => new Set());
  const [corner, setCorner] = useState<Corner>();
  const card = visitCard(read);
  const reduced = useReducedMotion();
  const target = useRef<HTMLDivElement>(null);
  const moving = useRef(false);

  // Keep the prose in the two MDX manuscripts. Only the chosen pages enter the DOM.
  const chapters = new Map<string, ReactNode>();
  Children.forEach(children, (child) => {
    if (isValidElement<{ id?: string }>(child) && child.props.id) chapters.set(child.props.id, child);
  });
  const chapter = (id: Scene["id"] | "reverse") => {
    const node = chapters.get(id);
    if (!node) throw new Error(`The Usual: missing ${locale} chapter "${id}"`);
    return (
      <div className={`font-serif text-[1.075rem] text-foreground sm:text-lg [&_p+p]:mt-3 [&_details]:my-4 [&_details]:rounded-md [&_details]:bg-muted [&_details]:px-4 [&_details]:py-2 [&_details_p]:animate-fade-in-up [&_summary]:cursor-pointer [&_summary]:underline [&_summary]:decoration-dotted [&_summary]:underline-offset-4 ${locale === "ja" ? "leading-loose" : "leading-relaxed"}`}>
        {node}
      </div>
    );
  };

  const open = (next?: Visit, turn?: Corner) => {
    moving.current = true;
    setVisit(next);
    setCorner(turn);
  };
  useLayoutEffect(() => {
    if (!moving.current || !target.current) return;
    moving.current = false;
    target.current.focus({ preventScroll: true });
    target.current.scrollIntoView({ behavior: "instant", block: "start" });
    if (corner && !reduced) {
      target.current.animate([
        { opacity: 0, transform: `perspective(800px) rotateY(${corner === "left" ? -60 : 60}deg)` },
        { opacity: 1, transform: "perspective(800px) rotateY(0deg)" },
      ], { duration: 480, easing: "ease-out" });
    }
  }, [visit, corner, reduced]);

  const pages = visit ? [visit.seat, ...visit.steps] : [];
  const bill = receipt(pages);
  const finished = visit && visit.steps.length > 0 && !("choices" in pages[pages.length - 1]);
  return (
    <InteractiveDemo>
      <div className="-m-5 bg-background">
        <div ref={!visit ? target : null} tabIndex={-1} className="scroll-mt-20 outline-none">
          <div className="flex flex-wrap items-baseline justify-between gap-2 bg-[#12393b] px-4 py-3 text-[#fff2d2] sm:px-6">
            <h2 className="font-serif text-xl">{t.choose}</h2>
            <span className="text-xs tracking-widest">{t.shop}</span>
          </div>
          <noscript>{t.noScript}</noscript>
          <div className="grid grid-cols-3 divide-x divide-[#b9a784]">
            {seats.map((seat, i) => {
              const actor = t.seats[seat.id];
              return (
                <button
                  key={seat.id}
                  type="button"
                  aria-pressed={visit?.seat === seat}
                  onClick={() => open({ seat, steps: [] })}
                  className={`${paper} group relative min-w-0 cursor-pointer overflow-hidden focus-visible:z-10 focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-[#f37c49]`}
                >
                  <span className="block overflow-hidden">
                    <Image
                      src={`/images/the-usual/${seat.id}.webp`} width={432} height={648} alt={actor.alt}
                      className="w-full transition-transform duration-500 group-hover:scale-105 group-focus-visible:scale-105 motion-reduce:transition-none"
                    />
                  </span>
                  <span className="block px-1 py-3 transition-colors group-hover:bg-[#ffdbad] group-aria-pressed:bg-[#ffdbad]">
                    <span className="block text-xs">{actor.job}</span>
                    <span className="block font-serif text-base font-semibold sm:text-xl">{actor.name}</span>
                    <span className="mt-1 block font-mono text-xs text-[#834227]">{t.read} {card.counts[i]}/{endings(seat).length}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {visit && pages.map((scene, i) => {
          const selected = visit.steps[i];
          const first = i === 0;
          const active = !selected && !corner;
          return (
            <div
              key={scene.id}
              ref={active ? target : null}
              tabIndex={-1}
              className="scroll-mt-20 space-y-5 px-4 pt-6 outline-none sm:px-8"
            >
              {first && (
                <div className="flex items-center gap-3 text-sm tracking-wide">
                  <span className="h-px flex-1 bg-border" />
                  {t.seats[visit.seat.id].job}　{t.seats[visit.seat.id].name}
                  <span className="h-px flex-1 bg-border" />
                </div>
              )}
              {scene.id === "sumi" && <Image src="/images/the-usual/window.webp" width={1024} height={392} alt={t.art.window} className="w-full" />}
              {scene.id === "owner" && <Image src="/images/the-usual/counter.webp" width={1024} height={368} alt={t.art.counter} className="w-full" />}
              {"ink" in scene && <Printout scene={scene} t={t} />}
              {chapter(scene.id)}
              {"choices" in scene && (selected ? (
                <div className="space-y-2 rounded-lg bg-muted px-4 py-3 text-sm leading-relaxed">
                  <p className="text-xs text-muted-foreground">{t.screens[scene.id].from}</p>
                  <p>{t.screens[scene.id].line}</p>
                  <p className="ml-auto w-fit rounded-lg bg-[#153b3b] px-3 py-1.5 text-[#ffefd0]">{t.actions[selected.id]}</p>
                </div>
              ) : (
                <Controls scene={scene} read={read} t={t} onChoose={(choice) => {
                  if (!("choices" in choice)) setRead(new Set(read).add(choice));
                  open({ seat: visit.seat, steps: [...visit.steps, choice] });
                }} />
              ))}
            </div>
          );
        })}

        {finished && (
          <div className="mx-auto mt-8 max-w-md px-4">
            <p className="mb-6 text-center font-serif tracking-widest">{t.end}</p>
            <div className={`${paper} space-y-4 border-y border-dashed border-[#99876b] p-4 shadow-sm`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2 font-mono text-sm">
                <span>{t.fee} · {t.tokens}: {bill.words.length}</span>
                <strong className="text-lg">¥{bill.yen}</strong>
              </div>
              <div className="flex flex-wrap items-center gap-2 border-t border-dashed border-[#baa98f] pt-3 text-xs">
                <span className="mr-auto">{t.stamps}</span>
                {seats.map((seat, i) => (
                  <span
                    key={seat.id}
                    className={`rounded-sm border-2 px-1.5 py-1 font-semibold ${card.counts[i] ? "-rotate-3 border-[#a2391a] text-[#a2391a]" : "border-dotted border-[#918873]"}`}
                  >
                    {t.seats[seat.id].name}
                    {card.counts[i] > 0 && <span className="sr-only"> · {t.read}</span>}
                  </span>
                ))}
              </div>
              {!corner && (card.canTurn ? (
                <div>
                  <p className="text-center font-serif">{t.flip}</p>
                  <div className="mt-2 flex justify-between text-[#943715]">
                    <button type="button" className={link} onClick={() => open(visit, "left")}>↶ {t.left}</button>
                    <button type="button" className={link} onClick={() => open(visit, "right")}>{t.right} ↷</button>
                  </div>
                </div>
              ) : <p className="text-sm">{t.hint}</p>)}
            </div>
          </div>
        )}

        {corner && (
          <div ref={target} tabIndex={-1} className="mt-8 scroll-mt-20 space-y-5 px-4 outline-none sm:px-8">
            <h3 className="text-center text-sm tracking-widest text-muted-foreground">{t.reverse}</h3>
            {chapter("reverse")}
            <div className={`${paper} mx-auto max-w-sm border-y border-dashed border-[#99876b]`}>
              <LastCup corner={corner} t={t} />
            </div>
          </div>
        )}

        {visit && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/50 px-2 py-1 sm:px-6">
            {visit.steps.length > 0 && (
              <button type="button" className={link} onClick={() => open(corner ? visit : { ...visit, steps: visit.steps.slice(0, -1) })}>
                ← {t.back}
              </button>
            )}
            <button type="button" className={`${link} ml-auto`} onClick={() => open()}>{t.restart} ↺</button>
          </div>
        )}
      </div>
    </InteractiveDemo>
  );
}
