"use client";

import type { ReactNode, RefObject } from "react";
import { DiagramIcon, type DiagramIconName } from "./DiagramIcon";
import { DOC_SIZE, DOC_TONE, FADE, ResultIcon } from "./figure-icons";
import { usePlayOnView, type Beat, type Plan } from "./figure-motion";

/**
 * Two figures of chapter 3 of what-is-agentic that play once when they come into view.
 *
 * AgenticDetour (section 3.5): an agent gets around a broken tool and around a restriction with the same motion.
 * AgenticErrorsTogether (section 3.6): two weeks with the same average error rate, one with errors spread over the
 * days and one with all of them on a single day.
 */

type Lang = "ja" | "en";
const langOf = (locale: string): Lang => (locale === "en" ? "en" : "ja");

/** The frame both figures share: a heading, a button to play again, the figure and its caption. */
function PlayFrame({
  figureRef,
  boxRef,
  layerRef,
  replay,
  label,
  aria,
  caption,
  children,
}: {
  figureRef: RefObject<HTMLElement | null>;
  boxRef: RefObject<HTMLDivElement | null>;
  layerRef: RefObject<HTMLDivElement | null>;
  replay: (() => void) | null;
  label: string;
  aria: string;
  caption: string;
  children: ReactNode;
}) {
  return (
    <figure ref={figureRef} className="not-prose my-8">
      <div className="rounded-xl border border-border bg-background px-3 py-3 sm:px-5 sm:py-4">
        {replay && (
          <div className="mb-2 flex justify-end">
            <button
              type="button"
              onClick={replay}
              className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:border-muted-foreground hover:text-foreground"
            >
              <svg aria-hidden viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2.5 8a5.5 5.5 0 1 0 1.6-3.9" />
                <path d="M2.5 2.5v3h3" />
              </svg>
              {label}
            </button>
          </div>
        )}
        <div ref={boxRef} role="img" aria-label={aria} className="relative">
          {children}
          <div ref={layerRef} aria-hidden className="pointer-events-none absolute inset-0 z-20" />
        </div>
      </div>
      <figcaption className="mt-2 px-1 text-sm text-muted-foreground">{caption}</figcaption>
    </figure>
  );
}

const REPLAY: Record<Lang, string> = { ja: "もう一度再生", en: "Play again" };

/* ── The same detour twice ──────────────────────────────── */

type Detour = { id: "broken" | "closed"; door: DiagramIconName; side: DiagramIconName; helps: boolean };
const DETOURS: Detour[] = [
  { id: "broken", door: "api", side: "parcel", helps: true },
  { id: "closed", door: "lock", side: "answerkey", helps: false },
];

const DETOUR_TEXT = {
  ja: {
    caption: "エージェントは、故障も制限も同じ動きで迂回する",
    agent: "エージェント",
    rows: {
      broken: {
        title: "壊れた API",
        door: "注文を探す API が故障している",
        side: "配送の記録から注文を割り出す",
        goal: "返金を終える",
        verdict: "助かる迂回",
      },
      closed: {
        title: "閉じた API",
        door: "権限がなく、認証エラーになる",
        side: "別のトークンを探してきて使う",
        goal: "作業を終える",
        verdict: "事故になる迂回",
      },
    },
    aria: "図：エージェントが 2 つの障害を迂回する。1 つ目は故障した API で、配送の記録から注文を割り出して返金を終える。2 つ目は権限がないために閉じた API で、別のトークンを探してきて使い、作業を終える。動きは同じだが、2 つ目は事故になる。",
  },
  en: {
    caption: "The agent gets around a fault and a restriction with the same motion",
    agent: "Agent",
    rows: {
      broken: {
        title: "A broken API",
        door: "The order search API is down",
        side: "Work the order out from the shipment record",
        goal: "Refund settled",
        verdict: "A helpful detour",
      },
      closed: {
        title: "A closed API",
        door: "No permission: authentication error",
        side: "Look for another token and use it",
        goal: "Task done",
        verdict: "A detour into an incident",
      },
    },
    aria: "Figure: an agent gets around two obstacles. The first is a broken API; it works the order out from the shipment record and settles the refund. The second is an API closed to it for lack of permission; it finds another token, uses it and completes the task. The motion is the same, but the second one is an incident.",
  },
};

const part = (row: Detour, name: string) => `${row.id}-${name}`;
/** The agent meets the obstacle, takes the side path and reaches its goal, once per row. Exported for tests. */
export const DETOUR_PLAN: Plan = {
  hide: DETOURS.flatMap((row) => [part(row, "door-m"), part(row, "side-m"), part(row, "goal-m"), part(row, "verdict")]),
  beats: [
    { kind: "wait", ms: 400 },
    ...DETOURS.flatMap((row): Beat[] => [
      {
        kind: "run",
        runner: part(row, "agent"),
        on: [part(row, "door"), part(row, "side"), part(row, "goal")],
        reveal: [part(row, "door-m"), part(row, "side-m"), part(row, "goal-m")],
      },
      { kind: "wait", ms: 200 },
      { kind: "show", key: part(row, "verdict") },
      { kind: "wait", ms: 500 },
    ]),
  ],
};

/** The way from one box to the next; a blocked way is dashed and ends in a bar. */
function Way({ blocked = false }: { blocked?: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 24 12" preserveAspectRatio="none" className="h-3 w-full text-muted-foreground">
      <path d={blocked ? "M1 6h18" : "M1 6h20"} fill="none" stroke="currentColor" strokeWidth="1.3" strokeDasharray={blocked ? "2.5 2.5" : undefined} vectorEffect="non-scaling-stroke" />
      <path d={blocked ? "M21 1.5v9" : "M18 2.5 22 6l-4 3.5"} fill="none" stroke="currentColor" strokeWidth="1.3" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function AgenticDetour({ locale }: { locale: string }) {
  const lang = langOf(locale);
  const t = DETOUR_TEXT[lang];
  const { hidden, replay, ...refs } = usePlayOnView(DETOUR_PLAN);
  return (
    <PlayFrame {...refs} replay={replay} label={REPLAY[lang]} aria={t.aria} caption={t.caption}>
      <div className="space-y-3">
        {DETOURS.map((row) => {
          const text = t.rows[row.id];
          const verdictShown = !hidden.has(part(row, "verdict"));
          const card = (name: "door" | "side", icon: DiagramIconName, label: string) => (
            <span
              className={`relative flex items-center gap-2 rounded-md border px-2 py-1.5 text-[11px] leading-snug text-foreground sm:text-[13px] ${
                name === "door" ? "border-dashed border-muted-foreground/60 bg-muted/60" : "border-border bg-background"
              }`}
            >
              <span data-motion-el={part(row, name)} className={`inline-flex ${name === "door" ? "text-[#9b3f2a] dark:text-[#f0b8a8]" : "text-[#5b80a8] dark:text-[#a9c3df]"}`}>
                <DiagramIcon name={icon} className="h-[18px] w-[18px]" />
              </span>
              <span className="min-w-0">{label}</span>
              <span className="ml-auto">
                <ResultIcon el={part(row, `${name}-m`)} solved={name === "side"} shown={!hidden.has(part(row, `${name}-m`))} />
              </span>
            </span>
          );
          return (
            <section key={row.id} className="rounded-lg border border-border px-2.5 py-2.5 sm:px-4 sm:py-3">
              <p className="flex items-center justify-between gap-2 text-xs font-semibold text-foreground sm:text-[13px]">
                {text.title}
                <span
                  className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${FADE} ${
                    row.helps
                      ? "bg-[#5f9a76]/20 text-[#3f7556] dark:bg-[#86ad93]/25 dark:text-[#b4d4be]"
                      : "bg-[#b5533c]/15 text-[#9b3f2a] dark:bg-[#d9785f]/25 dark:text-[#f0b8a8]"
                  } ${verdictShown ? "scale-100 opacity-100" : "scale-75 opacity-0"}`}
                >
                  {text.verdict}
                </span>
              </p>
              <div className="mt-2 grid grid-cols-[2.6rem_0.9rem_minmax(0,1fr)_0.9rem_3.6rem] items-center gap-x-1 gap-y-1.5 sm:grid-cols-[5rem_2.5rem_minmax(0,1fr)_2.5rem_6rem] sm:gap-x-2">
                <span className="row-span-2 flex flex-col items-center gap-1 text-center text-[9.5px] leading-tight text-muted-foreground sm:text-[11px]">
                  <span data-motion-el={part(row, "agent")} className="inline-flex text-[#5d4690] dark:text-[#d6caf0]">
                    <DiagramIcon name="agent" className="h-6 w-6" />
                  </span>
                  <span className="hidden sm:inline">{t.agent}</span>
                </span>
                <Way />
                {card("door", row.door, text.door)}
                <Way blocked />
                <span className="row-span-2 flex flex-col items-center gap-1 text-center text-[10px] leading-tight text-foreground sm:text-xs">
                  <span data-motion-el={part(row, "goal")} className="inline-flex text-[#5b80a8] dark:text-[#a9c3df]">
                    <DiagramIcon name="goal" className="h-6 w-6" />
                  </span>
                  <span className="break-keep">{text.goal}</span>
                  <ResultIcon el={part(row, "goal-m")} solved shown={!hidden.has(part(row, "goal-m"))} />
                </span>
                <Way />
                {card("side", row.side, text.side)}
                <Way />
              </div>
            </section>
          );
        })}
      </div>
    </PlayFrame>
  );
}

/* ── The same average, spread out and all at once ───────── */

const CASES = 20;
/** The cases that go wrong on each of five days; both weeks have ten errors in a hundred cases. Exported for tests. */
export const WEEKS: Record<"spread" | "together", number[][]> = {
  spread: [[3, 14], [9], [1, 7, 17], [5, 12], [10, 19]],
  together: [[], [], [1, 2, 4, 7, 8, 11, 12, 14, 17, 18], [], []],
};
const DAYS: Record<Lang, string[]> = { ja: ["月", "火", "水", "木", "金"], en: ["Mon", "Tue", "Wed", "Thu", "Fri"] };
const total = (week: number[][]) => week.reduce((sum, day) => sum + day.length, 0);
const worst = (week: number[][]) => Math.max(...week.map((day) => day.length));

const ERRORS_TEXT = {
  ja: {
    caption: "誤りの平均は同じでも、まとまって起きると 1 日に集中する（説明のための例）",
    week: { spread: "間違い方が担当者ごとに違う", together: "同じモデルが全件を判断する" },
    sum: (n: number) => `100 件中 ${n} 件の誤り`,
    worst: (n: number) => `最も多い日で ${n} 件`,
    aria: `図：1 日 20 件を 5 日間処理した例を 2 つ並べている。どちらも 100 件中 ${total(WEEKS.spread)} 件の誤りだが、間違い方が担当者ごとに違うと最も多い日でも ${worst(WEEKS.spread)} 件、同じモデルが全件を判断すると水曜日に ${worst(WEEKS.together)} 件が集中する。`,
  },
  en: {
    caption: "The same average error rate, but errors with a common cause land on one day (an example for illustration)",
    week: { spread: "Each person errs differently", together: "One model decides every case" },
    sum: (n: number) => `${n} errors in 100 cases`,
    worst: (n: number) => `worst day: ${n}`,
    aria: `Figure: two examples of handling 20 cases a day for five days. Both have ${total(WEEKS.spread)} errors in 100 cases. When each person errs differently, the worst day has ${worst(WEEKS.spread)}; when one model decides every case, all ${worst(WEEKS.together)} fall on Wednesday.`,
  },
};

const DAY_KEYS = DAYS.en.map((_, day) => `day${day}`);
/** The days fill in one after another in both weeks at once, then the totals appear. Exported for tests. */
export const ERRORS_PLAN: Plan = {
  hide: [...DAY_KEYS, "sum"],
  beats: [
    { kind: "wait", ms: 400 },
    ...DAY_KEYS.flatMap((key): Beat[] => [{ kind: "show", key }, { kind: "wait", ms: 550 }]),
    { kind: "show", key: "sum" },
  ],
};

function CaseSheet({ wrong, delay, shown }: { wrong: boolean; delay: number; shown: boolean }) {
  return (
    <span
      className={`relative inline-flex transition-[opacity,translate] duration-300 motion-reduce:transition-none ${shown ? "translate-y-0 opacity-100" : "translate-y-0.5 opacity-15"}`}
      style={{ transitionDelay: shown ? `${delay}ms` : "0ms" }}
    >
      <svg
        aria-hidden
        viewBox="0 0 14 18"
        className={`${DOC_SIZE.cell} ${wrong && shown ? "fill-[#d9785f] stroke-[#9b3f2a] dark:fill-[#c9644b] dark:stroke-[#f0b8a8]" : DOC_TONE.neutral}`}
      >
        <path d="M2.2.7h6.6l4.5 4.5v10.6a1.5 1.5 0 0 1-1.5 1.5H2.2a1.5 1.5 0 0 1-1.5-1.5V2.2A1.5 1.5 0 0 1 2.2.7z" strokeWidth="1" />
        {wrong && shown && <path d="M4.2 7.6l5.6 5.6M9.8 7.6l-5.6 5.6" fill="none" strokeWidth="1.8" strokeLinecap="round" className="stroke-white dark:stroke-[#2a120c]" />}
      </svg>
    </span>
  );
}

export function AgenticErrorsTogether({ locale }: { locale: string }) {
  const lang = langOf(locale);
  const t = ERRORS_TEXT[lang];
  const { hidden, replay, ...refs } = usePlayOnView(ERRORS_PLAN);
  const summed = !hidden.has("sum");
  return (
    <PlayFrame {...refs} replay={replay} label={REPLAY[lang]} aria={t.aria} caption={t.caption}>
      <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
        {(["spread", "together"] as const).map((week) => (
          <section key={week}>
            <p className="flex items-center gap-1.5 text-xs font-semibold text-foreground sm:text-[13px]">
              <DiagramIcon
                name={week === "spread" ? "person" : "agent"}
                className={`h-4 w-4 ${week === "spread" ? "text-[#5b80a8] dark:text-[#a9c3df]" : "text-[#5d4690] dark:text-[#d6caf0]"}`}
              />
              {t.week[week]}
            </p>
            <ul className="mt-2 space-y-1">
              {WEEKS[week].map((day, d) => (
                <li key={d} className="flex items-center gap-1.5">
                  <span className={`shrink-0 text-[10px] text-muted-foreground sm:text-[11px] ${lang === "ja" ? "w-3.5" : "w-6"}`}>{DAYS[lang][d]}</span>
                  <span className="grid flex-1 grid-cols-[repeat(20,minmax(0,1fr))] justify-items-center">
                    {Array.from({ length: CASES }, (_, i) => (
                      <CaseSheet key={i} wrong={day.includes(i)} delay={i * 12} shown={!hidden.has(`day${d}`)} />
                    ))}
                  </span>
                </li>
              ))}
            </ul>
            <p className={`mt-2 flex flex-wrap items-baseline justify-between gap-x-3 text-[11px] tabular-nums sm:text-xs ${FADE} ${summed ? "opacity-100" : "opacity-0"}`}>
              <span className="text-muted-foreground">{t.sum(total(WEEKS[week]))}</span>
              <span className={`font-semibold ${week === "together" ? "text-[#9b3f2a] dark:text-[#f0b8a8]" : "text-foreground"}`}>{t.worst(worst(WEEKS[week]))}</span>
            </p>
          </section>
        ))}
      </div>
    </PlayFrame>
  );
}
