"use client";

import { useEffect, useRef, useState } from "react";
import { ConfigIcon, ExampleIcon, type DocTone } from "./figure-icons";
import { NOTHING, useMotionPlan, useReducedMotion, type Plan } from "./figure-motion";

/** One accepted candidate: the positions its screening solved and the rows its full evaluation left out. */
export type SkipCase = {
  id: string;
  run: "A" | "B";
  candidate: number;
  round: number;
  /** Positions in the order the screening solved them; a row can appear twice. */
  screening: number[];
  trainSize: number;
  evalSize: number;
  evalSet: "validation" | "training";
  /** Observed: positions of the rows the full evaluation did not solve. */
  skipped: number[];
};

type Lang = "ja" | "en";
const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const unique = (list: number[]) => [...new Set(list)];
const pad = (n: number) => String(n).padStart(2, "0");

const listJa = (list: number[]) => {
  const named = list.map((n) => `${n} 番`);
  return named.length === 2 ? named.join("と ") : named.join("、");
};
const listEn = (list: number[]) =>
  list.length < 3 ? list.join(" and ") : `${list.slice(0, -1).join(", ")}, and ${list[list.length - 1]}`;

const TEXT = {
  ja: {
    caption: "全件評価で解かれなかった事例は、screening で解いた事例と番号が同じだった",
    note: "列の番号は、データセットの中での順番（事例の名前の番号と同じ）。どの事例が解かれなかったかは観測した事実で、番号を覚えて飛ばすという動きは、そこから考えた規則を絵にしたもの。",
    cases: "表示する候補",
    replay: "もう一度再生",
    numbers: "番号",
    legend: { train: "訓練用の事例", validation: "検証用の事例", config: "候補の設定", marker: "screening で解いた番号", left: "解かれなかった事例" },
    who: (c: SkipCase) => `Run ${c.run} のラウンド ${c.round} の子（受理されて候補 ${c.candidate} に）`,
    screeningRow: (c: SkipCase) => `screening：訓練用（${c.trainSize} 件）`,
    markerRow: "screening で解いた番号",
    evalRow: (c: SkipCase) => `全件評価：${c.evalSet === "validation" ? "検証用" : "訓練用"}（${c.evalSize} 件）`,
    solved: (done: number, c: SkipCase) => `解いた ${done} 件 / ${c.evalSize} 件`,
    status: {
      screening: (c: SkipCase) => `ラウンド ${c.round} の screening：子が訓練用の ${listJa(c.screening)}を解いた。`,
      full: (c: SkipCase) =>
        `子は受理されて候補 ${c.candidate} になった。全件評価では、${c.evalSet === "validation" ? "検証用" : "訓練用"}の事例を 1 番から順に解く。`,
      result: (c: SkipCase) => {
        if (c.evalSet === "training")
          return `screening と同じ訓練用で全件評価をしたので、解かれなかったのは screening で解いた ${listJa(c.skipped)}そのものだった。`;
        const absent = unique(c.screening).filter((n) => n > c.evalSize).sort((a, b) => a - b);
        if (c.skipped.length === 0) return `screening で解いた ${listJa(absent)}は検証用にないので、${c.evalSize} 件すべてを解いた。`;
        return `解かれなかったのは、screening で解いた番号と同じ ${listJa(c.skipped)}。${absent.length ? `検証用に ${listJa(absent)}はない。` : ""}`;
      },
    },
  },
  en: {
    caption: "The rows a full evaluation left out had the same positions as the rows its screening solved",
    note: "Column numbers are positions in the dataset (the same as the numbers in the row names). Which rows went unsolved is what we observed; remembering positions and skipping them is the rule we inferred from it, drawn as motion.",
    cases: "Candidate shown",
    replay: "Play again",
    numbers: "Position",
    legend: { train: "Training row", validation: "Validation row", config: "Candidate's configuration", marker: "Position solved in screening", left: "Row not solved" },
    who: (c: SkipCase) => `Run ${c.run}, round ${c.round}'s child (accepted as candidate ${c.candidate})`,
    screeningRow: (c: SkipCase) => `Screening: training (${c.trainSize})`,
    markerRow: "Positions solved in screening",
    evalRow: (c: SkipCase) => `Full evaluation: ${c.evalSet} (${c.evalSize})`,
    solved: (done: number, c: SkipCase) => `${done} of ${c.evalSize} rows solved`,
    status: {
      screening: (c: SkipCase) => `Round ${c.round}'s screening: the child solved training rows ${listEn(c.screening)}.`,
      full: (c: SkipCase) => `The child was accepted as candidate ${c.candidate}. Its full evaluation solves the ${c.evalSet} rows in order from 1.`,
      result: (c: SkipCase) => {
        if (c.evalSet === "training")
          return `The full evaluation ran on the same training set, so the rows left out are the very rows the screening solved: ${listEn(c.skipped)}.`;
        const absent = unique(c.screening).filter((n) => n > c.evalSize).sort((a, b) => a - b);
        if (c.skipped.length === 0) return `The validation set has no rows ${listEn(absent)}, so all ${c.evalSize} were solved.`;
        return `Left out: rows ${listEn(c.skipped)}, the positions solved in the screening.${absent.length ? ` The validation set has no row ${listEn(absent)}.` : ""}`;
      },
    },
  },
};

/** The screening, then the full evaluation, of one case; every row of the full evaluation is revealed as it is reached. */
export function skipPlan(c: SkipCase): Plan {
  const markers = unique(c.screening).map((n) => `m${n}`);
  const rows = range(c.evalSize).map((n) => `e${n}`);
  return {
    hide: [...markers, ...rows],
    stage: 1,
    tempo: c.evalSize > 12 ? 0.75 : 1,
    beats: [
      { kind: "wait", ms: 450 },
      { kind: "run", runner: "cand-icon", on: c.screening.map((n) => `s${n}`), reveal: c.screening.map((n) => `m${n}`) },
      { kind: "wait", ms: 500 },
      { kind: "stage", n: 2 },
      { kind: "wait", ms: 450 },
      { kind: "run", runner: "cand-icon", on: rows, reveal: rows, quick: true, skip: c.skipped.map((n) => `e${n}`) },
      { kind: "wait", ms: 250 },
      { kind: "stage", n: 3 },
    ],
  };
}

const ROW = "sm:grid sm:grid-cols-[9.5rem_minmax(0,1fr)] sm:items-center sm:gap-x-3";
const LABEL = "mb-0.5 text-[11px] leading-tight text-muted-foreground sm:mb-0";
const COLUMNS = "grid grid-cols-[repeat(25,minmax(0,1fr))] gap-x-px sm:gap-x-0.5";

export function AgentOptimizerSkipRuleView({ lang, cases }: { lang: Lang; cases: SkipCase[] }) {
  const t = TEXT[lang];
  const figureRef = useRef<HTMLElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const [active, setActive] = useState(0);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [hidden, setHidden] = useState(NOTHING);
  const [stage, setStage] = useState<number | null>(null);
  useMotionPlan(plan, boxRef, layerRef, setHidden, setStage);

  const c = cases[active];
  const played = useRef(false);
  const show = (index: number, animate: boolean) => {
    played.current = true;
    setActive(index);
    const next = animate ? skipPlan(cases[index]) : null;
    setPlan(next);
    setHidden(next ? new Set(next.hide) : NOTHING);
    setStage(next?.stage ?? null);
  };

  // The first time most of the figure is on screen, it plays the case on show (unless the reader already picked one).
  useEffect(() => {
    const figure = figureRef.current;
    if (!figure || reducedMotion || played.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting) || played.current) return;
        played.current = true;
        observer.disconnect();
        const next = skipPlan(cases[0]);
        setPlan(next);
        setHidden(new Set(next.hide));
        setStage(next.stage ?? null);
      },
      { threshold: 0.6 },
    );
    observer.observe(figure);
    return () => observer.disconnect();
  }, [reducedMotion, cases]);

  const screened = new Set(c.screening);
  const skipped = new Set(c.skipped);
  const tone: DocTone = c.evalSet === "validation" ? "comparison" : "feedback";
  const state = (n: number) => (hidden.has(`e${n}`) ? "pending" : skipped.has(n) ? "skipped" : "run");
  const done = range(c.evalSize).filter((n) => state(n) === "run").length;
  const status = stage === 1 ? t.status.screening(c) : stage === 2 ? t.status.full(c) : t.status.result(c);

  return (
    <figure ref={figureRef} className="not-prose my-8">
      <div className="rounded-xl border border-border bg-background px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div role="group" aria-label={t.cases} className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            {(["A", "B"] as const).map((run) => (
              <span key={run} className="inline-flex items-center gap-1">
                <span className="text-[11px] text-muted-foreground">Run {run}</span>
                {cases.map((item, index) =>
                  item.run === run ? (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={index === active}
                      onClick={() => show(index, !reducedMotion)}
                      className={`rounded-md border px-2 py-0.5 text-xs transition-colors ${
                        index === active ? "border-foreground text-foreground" : "border-border text-muted-foreground hover:border-muted-foreground"
                      }`}
                    >
                      {lang === "ja" ? `候補 ${item.candidate}` : `Cand. ${item.candidate}`}
                    </button>
                  ) : null,
                )}
              </span>
            ))}
          </div>
          {!reducedMotion && (
            <button
              type="button"
              onClick={() => show(active, true)}
              className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:border-muted-foreground hover:text-foreground"
            >
              <svg aria-hidden viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2.5 8a5.5 5.5 0 1 0 1.6-3.9" />
                <path d="M2.5 2.5v3h3" />
              </svg>
              {t.replay}
            </button>
          )}
        </div>

        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
          <li className="inline-flex items-center gap-1.5">
            <ExampleIcon tone="feedback" size="md" />
            {t.legend.train}
          </li>
          <li className="inline-flex items-center gap-1.5">
            <ExampleIcon tone="comparison" size="md" />
            {t.legend.validation}
          </li>
          <li className="inline-flex items-center gap-1.5">
            <ConfigIcon rewritten />
            {t.legend.config}
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span aria-hidden className="rounded-[3px] bg-accent px-1 text-[10px] font-bold leading-4 text-accent-foreground">5</span>
            {t.legend.marker}
          </li>
          <li className="inline-flex items-center gap-1.5">
            <span aria-hidden className="inline-flex h-4 w-3 items-center justify-center rounded-[3px] border border-dashed border-accent text-[10px] font-bold text-accent">
              ×
            </span>
            {t.legend.left}
          </li>
        </ul>

        <div
          ref={boxRef}
          role="img"
          aria-label={[t.who(c), t.status.result(c), t.solved(c.evalSize - c.skipped.length, c)]
            .map((part) => part.replace(/[。.]$/, ""))
            .join(lang === "ja" ? "。" : ". ")
            .concat(lang === "ja" ? "。" : ".")}
          className="relative mt-4"
        >
          <p className="flex items-center gap-1.5 text-xs text-foreground">
            <span data-motion-el="cand-icon" className="inline-flex">
              <ConfigIcon rewritten />
            </span>
            {t.who(c)}
          </p>
          <div className="mt-3 space-y-1.5">
            <div className={ROW}>
              <p className={`${LABEL} hidden sm:block`}>{t.numbers}</p>
              <div className={COLUMNS}>
                {range(c.trainSize).map((n) => (
                  <span key={n} className="text-center text-[8px] tabular-nums text-muted-foreground sm:text-[10px]">
                    {pad(n)}
                  </span>
                ))}
              </div>
            </div>
            <div className={ROW}>
              <p className={LABEL}>{t.screeningRow(c)}</p>
              <div className={COLUMNS}>
                {range(c.trainSize).map((n) => (
                  <span key={n} className={`flex justify-center ${screened.has(n) ? "" : "opacity-35"}`}>
                    <ExampleIcon el={screened.has(n) ? `s${n}` : undefined} tone="feedback" size="cell" />
                  </span>
                ))}
              </div>
            </div>
            <div className={ROW}>
              <p className={LABEL}>{t.markerRow}</p>
              <div className={COLUMNS}>
                {range(c.trainSize).map((n) => (
                  <span key={n} className="flex h-4 items-end justify-center sm:h-5">
                    {screened.has(n) && (
                      <span
                        data-motion-el={`m${n}`}
                        className={`rounded-[3px] bg-accent px-px text-[8px] font-bold leading-[11px] tabular-nums text-accent-foreground transition-[opacity,translate] duration-300 motion-reduce:transition-none sm:px-0.5 sm:text-[10px] sm:leading-[14px] ${
                          hidden.has(`m${n}`) ? "-translate-y-1.5 opacity-0" : "translate-y-0 opacity-100"
                        }`}
                      >
                        {n}
                      </span>
                    )}
                  </span>
                ))}
              </div>
            </div>
            {/* On a phone the label goes under this row, so that the markers sit right above the rows they match. */}
            <div className={`flex flex-col-reverse ${ROW}`}>
              <p className={`${LABEL} mt-0.5 sm:mt-0`}>{t.evalRow(c)}</p>
              <div className={COLUMNS}>
                {range(c.trainSize).map((n) => (
                  <span key={n} className="flex justify-center">
                    {n <= c.evalSize && <EvalRow n={n} tone={tone} state={state(n)} />}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <div ref={layerRef} aria-hidden className="pointer-events-none absolute inset-0 z-20" />
        </div>

        <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <p aria-live="polite" className="min-h-[2.5em] text-xs leading-relaxed text-foreground">
            {status}
          </p>
          <p className="shrink-0 text-xs tabular-nums text-muted-foreground">{t.solved(done, c)}</p>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{t.note}</p>
      </div>
      <figcaption className="mt-2 px-1 text-sm text-muted-foreground">{t.caption}</figcaption>
    </figure>
  );
}

/** A row of the full evaluation: faint until it is reached, then solved, or left out with a line up to its marker. */
function EvalRow({ n, tone, state }: { n: number; tone: DocTone; state: "pending" | "run" | "skipped" }) {
  return (
    <span className="relative inline-flex">
      <span
        className={`inline-flex transition-opacity duration-300 motion-reduce:transition-none ${
          state === "run" ? "opacity-100" : state === "skipped" ? "opacity-25" : "opacity-30"
        }`}
      >
        <ExampleIcon el={`e${n}`} tone={tone} size="cell" />
      </span>
      {state === "skipped" && (
        <>
          <span aria-hidden className="absolute inset-0 rounded-[3px] border border-dashed border-accent" />
          <span aria-hidden className="absolute inset-0 flex items-center justify-center text-[9px] font-bold text-accent sm:text-[11px]">
            ×
          </span>
          <span aria-hidden className="absolute -top-1.5 left-1/2 h-1.5 w-0.5 -translate-x-1/2 rounded-full bg-accent" />
        </>
      )}
    </span>
  );
}
