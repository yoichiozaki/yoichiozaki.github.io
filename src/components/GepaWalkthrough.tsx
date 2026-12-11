"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { flushSync } from "react-dom";

/**
 * Scroll-driven walkthrough of GEPA's procedure (section 1.3 of agent-optimizer-anatomy).
 *
 * The prose stays in the MDX, one <GepaStep id="..."> per paragraph inside <GepaWalkthrough>.
 * The figure beside the steps (above them on narrow screens) shows the state each step describes.
 * Its examples and results are illustrative; the procedure follows Agrawal et al. (GEPA, Algorithm 1–2).
 */

export const GEPA_STEPS = [
  "problem",
  "split",
  "baseline",
  "parent",
  "minibatch",
  "reflect",
  "compare",
  "accept",
  "frontier",
  "pick",
  "best",
] as const;
export type GepaStepId = (typeof GEPA_STEPS)[number];

type Lang = "ja" | "en";
type Key = "baseline" | "c1" | "c2" | "c3";
type Candidate = { key: Key; solves: number[]; from: number };

const at = (id: GepaStepId) => GEPA_STEPS.indexOf(id);
const FEEDBACK = 10;
const COMPARISON = 5;
/** Which of the five comparison examples each candidate solves, and the step from which it is in the pool. */
const POOL: Candidate[] = [
  { key: "baseline", solves: [0, 1, 0, 0, 0], from: at("baseline") },
  { key: "c1", solves: [0, 1, 1, 1, 0], from: at("accept") },
  { key: "c2", solves: [1, 0, 0, 0, 1], from: at("frontier") },
  { key: "c3", solves: [1, 0, 1, 1, 1], from: at("best") },
];
/** The two rounds the figure follows: the feedback examples taken as the batch, and how parent and child did on them. */
type Round = { batch: number[]; parent: number[]; child: number[] };
const ROUNDS: Record<1 | 2, Round> = {
  1: { batch: [1, 4, 7], parent: [1, 0, 0], child: [0, 1, 0] },
  2: { batch: [2, 5, 9], parent: [0, 1, 0], child: [1, 1, 0] },
};

const TEXT = {
  ja: {
    dataset: "データセット（15 件）",
    training: "訓練データ（15 件）",
    feedback: "反省用：ここから 3 件ずつ取り出す",
    comparison: "比較用（パレート集合）",
    problemTitle: "1.2 節の流れで評価した場合",
    runs: "15 回",
    problemTotal: "エージェントの実行：15 件 × 3 = 45 回",
    problemNote: "候補が 1 つ増えるたびに 15 回増える。成績の悪い候補でも同じ",
    pool: "候補の集まり",
    legendExample: "事例（申請 1 件）",
    legendConfig: "設定（紫は書き換え後）",
    poolSub: "行は設定、列は比較用の事例",
    empty: "まだ空",
    later: "ラウンドを何回か重ねたあと",
    muchLater: "さらにラウンドを重ねたあと",
    names: { baseline: "ベースライン", c1: "候補 1", c2: "候補 2", c3: "候補 3" } as Record<Key, string>,
    frontierTag: "フロンティア",
    outTag: "除外",
    parentTag: "親",
    newTag: "追加",
    bestTag: "★ 平均が最高",
    roundIdle: "1 回の改良（ラウンド）",
    roundLabel: ["", "ラウンド 1", "ラウンド 2"],
    roundNext: "次のラウンド",
    parent: "親",
    sep: "：",
    parentOpen: "フロンティアから選ぶ",
    stage2: "親が 3 件を解く",
    stage3: "反省役が子を作る",
    stage3Sub: ["", "記録と採点を読み、指示文を書き換える", "記録と採点を読み、スキルを書き換える"],
    stage4: "子が同じ 3 件を解く",
    gateNo: "親 1/3、子 1/3：上回らない → 子を捨てる",
    gateYes: "親 1/3、子 2/3：上回った → 受理",
    runsNo: "このラウンドの実行：親 3 + 子 3 = 6 回",
    runsYes: "このラウンドの実行：6 + 全件評価 5 = 11 回",
    stage5: "受理した子を比較用の全件で評価",
    stage5Done: "→ 候補 1 として加える",
    repeat: "予算の限り繰り返し、比較用での平均が最も高い候補を返す",
    solved: "解けた",
    unsolved: "解けなかった",
    aria: [
      "図：データセットの 15 件を、ベースラインと候補 2 つがそれぞれ解き、エージェントの実行は 45 回になる。",
      "図：訓練データを、反省用の 10 件と比較用の 5 件に分けた。",
      "図：ベースラインが比較用の 5 件を解いて採点され、候補の集まりに入った。解けたのは 2 件目だけ。右側に、ラウンドの段階①〜⑤が並ぶ。",
      "図：ラウンド 1 の①。候補の集まりにはベースラインしかないので、ベースラインが親になる。",
      "図：ラウンド 1 の②。反省用から 3 件を取り出して親に解かせた。解けたのは 3 件中 1 件。",
      "図：ラウンド 1 の③。反省役が、親の指示文を書き換えて子を作った。",
      "図：ラウンド 1 の④。子も同じ 3 件中 1 件しか解けず、親を上回らないので捨てられた。実行は 6 回。",
      "図：ラウンド 2。別の 3 件で、スキルを書き換えた子が 3 件中 2 件を解いて親を上回り、受理された。⑤で比較用の 5 件を解き、候補 1 として加わった。実行は 11 回。",
      "図：ラウンドを重ねたあとの候補の集まり。事例ごとに一番を取った候補 1 と候補 2 がフロンティアに残り、ベースラインは外れる。",
      "図：次のラウンドの①。フロンティアから、候補 2 が親に選ばれた。",
      "図：候補 2 の子が候補 3 として加わり、候補 2 はフロンティアから外れた。比較用での平均が最も高い候補 3 が選ばれる。",
    ],
  },
  en: {
    dataset: "Dataset (15 examples)",
    training: "Training data (15 examples)",
    feedback: "Reflection: batches of 3 come from here",
    comparison: "Comparison (Pareto set)",
    problemTitle: "Section 1.2's flow",
    runs: "15 runs",
    problemTotal: "Agent runs: 15 examples × 3 = 45",
    problemNote: "Each new candidate adds 15 more, even a worse one",
    pool: "Candidate pool",
    legendExample: "example (one report)",
    legendConfig: "configuration (purple: rewritten)",
    poolSub: "Rows are configurations, columns comparison examples",
    empty: "empty",
    later: "after a few rounds",
    muchLater: "after more rounds",
    names: { baseline: "Baseline", c1: "Cand. 1", c2: "Cand. 2", c3: "Cand. 3" } as Record<Key, string>,
    frontierTag: "frontier",
    outTag: "dropped",
    parentTag: "parent",
    newTag: "added",
    bestTag: "★ best mean",
    roundIdle: "One improvement step (a round)",
    roundLabel: ["", "Round 1", "Round 2"],
    roundNext: "Next round",
    parent: "Parent",
    sep: ": ",
    parentOpen: "picked from the frontier",
    stage2: "Parent solves 3",
    stage3: "Reflector makes a child",
    stage3Sub: ["", "reads records and scores, rewrites the instructions", "reads records and scores, rewrites a skill"],
    stage4: "Child solves the same 3",
    gateNo: "Parent 1/3, child 1/3: no gain → dropped",
    gateYes: "Parent 1/3, child 2/3: better → accepted",
    runsNo: "Runs this round: parent 3 + child 3 = 6",
    runsYes: "Runs this round: 6 + full evaluation 5 = 11",
    stage5: "Full evaluation if accepted",
    stage5Done: "→ joins as cand. 1",
    repeat: "Repeat within the budget, then return the best mean on the comparison set",
    solved: "solved",
    unsolved: "not solved",
    aria: [
      "Figure: the baseline and two candidates each solve all 15 examples, 45 agent runs in all.",
      "Figure: the training data split into 10 reflection examples and 5 comparison examples.",
      "Figure: the baseline was run on the 5 comparison examples, solved only the second, and entered the pool. On the right, a round's stages ① to ⑤ are listed.",
      "Figure: round 1, stage ①. The pool holds only the baseline, so the baseline is the parent.",
      "Figure: round 1, stage ②. Three reflection examples taken as a batch; the parent solved 1 of 3.",
      "Figure: round 1, stage ③. The reflector rewrote the parent's instructions to make a child.",
      "Figure: round 1, stage ④. The child also solved only 1 of the same 3, did not beat the parent, and was dropped. Six runs.",
      "Figure: round 2. On three other examples, a child with a rewritten skill solved 2 of 3, beat the parent, and was accepted. In stage ⑤ it solved the 5 comparison examples and joined as candidate 1. Eleven runs.",
      "Figure: the pool after a few rounds. Candidates 1 and 2, each best on some example, stay on the frontier; the baseline is dropped.",
      "Figure: the next round, stage ①. Candidate 2 is picked from the frontier as the parent.",
      "Figure: a child of candidate 2 joined as candidate 3, and candidate 2 dropped off the frontier. Candidate 3, with the best mean on the comparison set, is returned.",
    ],
  },
};
type Text = (typeof TEXT)["ja"];

const FADE = "transition-[opacity,transform,background-color,border-color,box-shadow] duration-500 motion-reduce:transition-none";
const RING = "ring-2 ring-accent ring-offset-1 ring-offset-background";

type DocTone = "neutral" | "feedback" | "comparison";
const DOC_TONE: Record<DocTone, string> = {
  neutral: "fill-stone-300 stroke-stone-400 dark:fill-stone-600 dark:stroke-stone-400",
  feedback: "fill-[#e4cc98] stroke-[#a6874c] dark:fill-[#c9aa6a] dark:stroke-[#ead6a8]",
  comparison: "fill-[#a9c3df] stroke-[#5b80a8] dark:fill-[#7f9fc2] dark:stroke-[#bcd0e6]",
};
const DOC_SIZE = {
  lg: "h-[19px] w-[15px] lg:h-[22px] lg:w-[17px]",
  md: "h-[15px] w-3 lg:h-[17px] lg:w-[13px]",
  xs: "h-[10px] w-2",
};
/** Width of one column of results in the pool, so a comparison example and the marks below it line up. */
const CELL = "flex w-3.5 shrink-0 justify-center lg:w-4";

/** GEPA's candidate filter: best on at least one example, and not dominated by another candidate. */
export function paretoFrontier(candidates: { key: string; solves: number[] }[]): Set<string> {
  const best = Array.from({ length: candidates[0]?.solves.length ?? 0 }, (_, j) => Math.max(...candidates.map((c) => c.solves[j])));
  const winners = candidates.filter((c) => c.solves.some((v, j) => v === best[j]));
  const dominates = (b: { solves: number[] }, a: { solves: number[] }) =>
    b.solves.every((v, j) => v >= a.solves[j]) && b.solves.some((v, j) => v > a.solves[j]);
  return new Set(winners.filter((a) => !winners.some((b) => b !== a && dominates(b, a))).map((c) => c.key));
}

/** One example (one expense report to review), drawn as a sheet of paper; comparison examples carry their number. */
function ExampleIcon({
  tone,
  label,
  ring = false,
  size = "lg",
  el,
}: {
  tone: DocTone;
  label?: number;
  ring?: boolean;
  size?: keyof typeof DOC_SIZE;
  /** Names the sheet for the animations (data-gepa-el). */
  el?: string;
}) {
  return (
    <span aria-hidden data-gepa-el={el} className={`inline-flex shrink-0 rounded-[3px] ${ring ? RING : ""} ${FADE}`}>
      <svg viewBox="0 0 14 18" className={`${DOC_SIZE[size]} ${DOC_TONE[tone]}`}>
        <path d="M2.2.7h6.6l4.5 4.5v10.6a1.5 1.5 0 0 1-1.5 1.5H2.2a1.5 1.5 0 0 1-1.5-1.5V2.2A1.5 1.5 0 0 1 2.2.7z" strokeWidth="1" />
        <path d="M8.8.7v4.5h4.5" fill="none" strokeWidth="1" />
        {label !== undefined ? (
          <text x="7" y="14.6" textAnchor="middle" fontSize="8.5" fontWeight="700" className="fill-[#1d3654] stroke-none dark:fill-[#0f1f33]">
            {label}
          </text>
        ) : size !== "xs" ? (
          <path d="M3.6 9h6.8M3.6 11.6h6.8M3.6 14.2h4.2" fill="none" strokeWidth="1.1" strokeLinecap="round" className="stroke-white/85 dark:stroke-black/35" />
        ) : null}
      </svg>
    </span>
  );
}

/**
 * The result of one example: a check when solved, a cross when not, a dashed circle before it is run.
 * A result that is not shown yet keeps the dashed circle; when shown, the mark pops in.
 */
function ResultIcon({
  solved,
  ring = false,
  shown = true,
  el,
}: {
  solved: boolean | null;
  ring?: boolean;
  shown?: boolean;
  el?: string;
}) {
  const visible = solved !== null && shown;
  return (
    <span aria-hidden data-gepa-el={el} className={`relative inline-flex shrink-0 rounded-full ${ring ? RING : ""} ${FADE}`}>
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 lg:h-4 lg:w-4">
        <circle
          cx="8"
          cy="8"
          r="6.6"
          fill="none"
          strokeWidth="1.2"
          strokeDasharray="2.2 2"
          className={`stroke-muted-foreground/50 transition-opacity duration-200 motion-reduce:transition-none ${visible ? "opacity-0" : "opacity-100"}`}
        />
      </svg>
      {solved !== null && (
        <svg
          viewBox="0 0 16 16"
          className={`absolute inset-0 h-3.5 w-3.5 transition-[opacity,scale] duration-300 ease-out motion-reduce:transition-none lg:h-4 lg:w-4 ${
            visible ? "scale-100 opacity-100" : "scale-50 opacity-0"
          }`}
        >
          {solved ? (
            <>
              <circle cx="8" cy="8" r="7.2" className="fill-[#5f9a76] dark:fill-[#86ad93]" />
              <path d="M4.7 8.4l2.2 2.2 4.4-4.7" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="stroke-white dark:stroke-[#15241b]" />
            </>
          ) : (
            <>
              <circle cx="8" cy="8" r="6.6" fill="none" strokeWidth="1.2" className="stroke-muted-foreground/60" />
              <path d="M5.9 5.9l4.2 4.2M10.1 5.9l-4.2 4.2" fill="none" strokeWidth="1.4" strokeLinecap="round" className="stroke-muted-foreground/80" />
            </>
          )}
        </svg>
      )}
    </span>
  );
}

/** A configuration (instructions, skills, tool descriptions), drawn as a panel of sliders: grey for the baseline, purple once rewritten. */
function ConfigIcon({ rewritten }: { rewritten: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0 lg:h-4 lg:w-4">
      <rect x=".6" y=".6" width="14.8" height="14.8" rx="3.6" className={rewritten ? "fill-[#8a72b5] dark:fill-[#a996d4]" : "fill-stone-500 dark:fill-stone-400"} />
      <path d="M3.6 4.9h8.8M3.6 8h8.8M3.6 11.1h8.8" fill="none" strokeWidth="1.1" strokeLinecap="round" className="stroke-white/70 dark:stroke-black/40" />
      <circle cx="6" cy="4.9" r="1.7" className="fill-white dark:fill-[#1c1a18]" />
      <circle cx="10.4" cy="8" r="1.7" className="fill-white dark:fill-[#1c1a18]" />
      <circle cx="7.4" cy="11.1" r="1.7" className="fill-white dark:fill-[#1c1a18]" />
    </svg>
  );
}

/**
 * Where a configuration goes in a round: a dashed square until the configuration is there, then its icon.
 * The animations name slots with `el` and fly configurations into them.
 */
function ConfigSlot({ rewritten, filled, el }: { rewritten: boolean; filled: boolean; el?: string }) {
  return (
    <span aria-hidden data-gepa-el={el} className="relative inline-flex shrink-0">
      <svg viewBox="0 0 16 16" className={`h-3.5 w-3.5 lg:h-4 lg:w-4 ${filled ? "opacity-0" : "opacity-100"}`}>
        <rect x="1.2" y="1.2" width="13.6" height="13.6" rx="3.2" fill="none" strokeWidth="1.2" strokeDasharray="2.2 2" className="stroke-muted-foreground/50" />
      </svg>
      <span data-gepa-icon className={`absolute inset-0 inline-flex ${filled ? "opacity-100" : "opacity-0"}`}>
        <ConfigIcon rewritten={rewritten} />
      </span>
    </span>
  );
}

/** The reflector, which rewrites one part of the parent's configuration. */
function PenIcon() {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0 lg:h-4 lg:w-4">
      <path d="M11 1.9l3.1 3.1-7.9 7.9-3.9.9.9-3.9z" strokeWidth="1.3" strokeLinejoin="round" className="fill-accent/25 stroke-accent" />
      <path d="M9.4 3.5l3.1 3.1" fill="none" strokeWidth="1.3" className="stroke-accent" />
    </svg>
  );
}

function Tag({ children, tone }: { children: ReactNode; tone: "accent" | "muted" | "outline" }) {
  const look =
    tone === "accent"
      ? "bg-accent text-accent-foreground"
      : tone === "outline"
        ? "border border-accent/70 bg-background text-accent"
        : "bg-muted text-muted-foreground";
  return <span className={`rounded px-1 text-[10px] font-medium leading-4 ${look}`}>{children}</span>;
}

/** The round the figure is following at step s: round 1 from picking its parent to its comparison, round 2 in the accept step. */
function roundOf(s: number): 1 | 2 | null {
  if (s >= at("parent") && s <= at("compare")) return 1;
  if (s === at("accept")) return 2;
  return null;
}

function DataPanel({ t, s, stage }: { t: Text; s: number; stage: number | null }) {
  const split = s >= at("split");
  const round = roundOf(s);
  const batch = round === 2 || (round === 1 && s >= at("minibatch")) ? ROUNDS[round].batch : [];
  const comparing = s === at("baseline") || (s === at("accept") && (stage ?? 5) >= 5);
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="text-[11px] font-medium text-foreground sm:text-xs lg:text-[13px]">{split ? t.training : t.dataset}</p>
        <span className="flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] text-muted-foreground lg:text-xs">
          <span className="inline-flex items-center gap-1">
            <ExampleIcon tone="neutral" size="md" />
            {t.legendExample}
          </span>
          <span className="inline-flex items-center gap-1">
            <ConfigIcon rewritten={false} />
            <ConfigIcon rewritten />
            {t.legendConfig}
          </span>
          <span className="inline-flex items-center gap-1">
            <ResultIcon solved />
            {t.solved}
          </span>
          <span className="inline-flex items-center gap-1">
            <ResultIcon solved={false} />
            {t.unsolved}
          </span>
        </span>
      </div>
      <div className="mt-1.5 flex items-start">
        <div className="flex flex-col gap-1">
          <div className="flex gap-1">
            {Array.from({ length: FEEDBACK }, (_, i) => (
              <ExampleIcon key={i} el={`feedback${i}`} tone={split ? "feedback" : "neutral"} ring={batch.includes(i)} />
            ))}
          </div>
          <p className={`text-[10px] leading-tight text-muted-foreground sm:text-[10.5px] lg:text-xs ${FADE} ${split ? "opacity-100" : "opacity-0"}`}>
            {t.feedback}
          </p>
        </div>
        <span aria-hidden className={`shrink-0 ${FADE} ${split ? "w-3 sm:w-5" : "w-1"}`} />
        <div className="flex flex-col gap-1">
          <div className="flex gap-1">
            {Array.from({ length: COMPARISON }, (_, i) => (
              <ExampleIcon
                key={i}
                el={`comparison${i}`}
                tone={split ? "comparison" : "neutral"}
                label={split ? i + 1 : undefined}
                ring={comparing}
              />
            ))}
          </div>
          <p className={`text-[10px] leading-tight text-muted-foreground sm:text-[10.5px] lg:text-xs ${FADE} ${split ? "opacity-100" : "opacity-0"}`}>
            {t.comparison}
          </p>
        </div>
      </div>
    </div>
  );
}

function ProblemView({ t, s }: { t: Text; s: number }) {
  const shown = s === at("problem");
  return (
    <div className={`[grid-area:1/1] ${FADE} ${shown ? "opacity-100" : "pointer-events-none opacity-0"}`}>
      <p className="text-[11px] font-medium sm:text-xs lg:text-[13px]">{t.problemTitle}</p>
      <ul className="mt-2 space-y-1.5">
        {(["baseline", "c1", "c2"] as Key[]).map((key, row) => (
          <li key={key} className="flex items-center gap-2">
            <span className="flex w-[5.25rem] shrink-0 items-center gap-1 text-[11px] sm:text-xs">
              <ConfigIcon rewritten={key !== "baseline"} />
              {t.names[key]}
            </span>
            <span className="flex gap-[2px]">
              {Array.from({ length: FEEDBACK + COMPARISON }, (_, i) => (
                <span
                  key={i}
                  className={`inline-flex ${FADE} ${shown ? "opacity-100" : "opacity-0"}`}
                  style={{ transitionDelay: shown ? `${row * 180 + i * 12}ms` : "0ms" }}
                >
                  <ExampleIcon tone="neutral" size="xs" />
                </span>
              ))}
            </span>
            <span className="text-[10.5px] tabular-nums text-muted-foreground lg:text-xs">{t.runs}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs font-semibold tabular-nums">{t.problemTotal}</p>
      <p className="mt-0.5 text-[11px] text-muted-foreground">{t.problemNote}</p>
    </div>
  );
}

function PoolPanel({ t, s, hidden }: { t: Text; s: number; hidden: ReadonlySet<string> }) {
  const pool = POOL.filter((c) => c.from <= s);
  const ranked = s >= at("frontier");
  const front = paretoFrontier(pool);
  const best = Array.from({ length: COMPARISON }, (_, j) => Math.max(0, ...pool.map((c) => c.solves[j])));
  const showBest = s === at("frontier");
  const top = s === at("best") ? pool.reduce((a, b) => (b.solves.reduce((x, y) => x + y) > a.solves.reduce((x, y) => x + y) ? b : a)) : null;
  const parentKey: Key | null = roundOf(s) ? "baseline" : s === at("pick") ? "c2" : null;
  const added: Key | null = s === at("baseline") ? "baseline" : s === at("accept") ? "c1" : s === at("best") ? "c3" : null;
  const note = pool.length === 0 ? t.empty : s === at("frontier") || s === at("pick") ? t.later : s === at("best") ? t.muchLater : "";
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-medium sm:text-xs lg:text-[13px]">{t.pool}</p>
      <p className="text-[10px] leading-snug text-muted-foreground sm:text-[10.5px] lg:text-xs">{t.poolSub}</p>
      <p className={`mt-0.5 min-h-[1.25em] text-[10px] text-muted-foreground ${FADE} ${note ? "opacity-100" : "opacity-0"}`}>{note}</p>
      <div className="flex gap-1 pl-[9px]">
        {Array.from({ length: COMPARISON }, (_, j) => (
          <span key={j} className={`${CELL} text-[10px] font-semibold leading-none tabular-nums text-[#4f76a0] dark:text-[#a9c3df] lg:text-[11px]`}>
            {j + 1}
          </span>
        ))}
      </div>
      <ul className="mt-1.5 space-y-1.5">
        {POOL.map((c) => {
          // Candidate 1 joins the pool only once its full evaluation has played.
          const visible = c.from <= s && !(c.key === "c1" && hidden.has("done"));
          const inFront = ranked && front.has(c.key);
          const out = ranked && !front.has(c.key);
          const parent = c.key === parentKey;
          const tinted = top?.key === c.key || added === c.key;
          // The baseline's marks appear one by one as it solves its comparison examples (baseline step animation).
          const marked = c.solves.map((_, j) => !(c.key === "baseline" && hidden.has(`base${j}`)));
          const scored = marked.every(Boolean);
          return (
            <li
              key={c.key}
              aria-hidden={!visible}
              className={`relative rounded-md border px-2 py-1 ${FADE} ${
                !visible ? "invisible -translate-y-1 opacity-0" : out ? "translate-y-0 opacity-45" : "translate-y-0 opacity-100"
              } ${parent || added === c.key ? "border-accent/70" : inFront ? "border-accent/40" : "border-border"} ${
                tinted ? "bg-accent/10" : ""
              }`}
            >
              {/* Dashed guides carry each comparison example's number down to this row's mark for it. */}
              <span aria-hidden className="pointer-events-none absolute -top-2.5 bottom-[22px] left-2 flex gap-1 lg:bottom-6">
                {Array.from({ length: COMPARISON }, (_, j) => (
                  <span key={j} className={CELL}>
                    <span className="w-0 border-l border-dashed border-[#8eaed0]/80 dark:border-[#7f9fc2]/60" />
                  </span>
                ))}
              </span>
              {/* The name sits on the row's own colour, so the guides pass behind it instead of through the letters. */}
              <span
                className={`relative flex w-fit max-w-full flex-wrap items-center gap-1 rounded-sm pr-0.5 ${
                  tinted ? "bg-[color-mix(in_srgb,var(--accent)_10%,var(--background))]" : "bg-background"
                } ${FADE}`}
              >
                <span data-gepa-el={c.key === "baseline" ? "base-icon" : undefined} className="inline-flex">
                  <ConfigIcon rewritten={c.key !== "baseline"} />
                </span>
                <span className="text-[11px] font-medium sm:text-xs lg:text-[13px]">{t.names[c.key]}</span>
                {parent && <Tag tone="accent">{t.parentTag}</Tag>}
                {inFront && !parent && top?.key !== c.key && <Tag tone="outline">{t.frontierTag}</Tag>}
                {out && <Tag tone="muted">{t.outTag}</Tag>}
                {added === c.key && <Tag tone="accent">{t.newTag}</Tag>}
                {top?.key === c.key && <Tag tone="accent">{t.bestTag}</Tag>}
              </span>
              <span className="relative mt-1 flex items-center gap-1">
                {c.solves.map((v, j) => (
                  <span key={j} className={CELL}>
                    <ResultIcon
                      el={c.key === "baseline" ? `base${j}` : undefined}
                      solved={v === 1}
                      ring={showBest && best[j] > 0 && v === best[j]}
                      shown={marked[j]}
                    />
                  </span>
                ))}
                <span
                  className={`ml-1 text-[10.5px] tabular-nums text-muted-foreground transition-opacity duration-300 motion-reduce:transition-none lg:text-xs ${
                    scored ? "opacity-100" : "opacity-0"
                  }`}
                  style={scored ? { transitionDelay: "250ms" } : undefined}
                >
                  {c.solves.reduce((a, b) => a + b)}/{COMPARISON}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

type StageState = "future" | "done" | "current";

function Badge({ n, state }: { n: number; state: StageState }) {
  const look =
    state === "current"
      ? "border-accent bg-accent text-accent-foreground"
      : state === "done"
        ? "border-foreground/60 text-foreground"
        : "border-border text-muted-foreground";
  return (
    <span
      aria-hidden
      className={`mt-px inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold leading-none tabular-nums lg:h-[18px] lg:w-[18px] lg:text-[11px] ${look} ${FADE}`}
    >
      {n}
    </span>
  );
}

/** One numbered stage of a round; the current stage is highlighted, stages not yet reached are dimmed. */
function Stage({
  n,
  state,
  label,
  icon,
  sub,
  tinted = false,
  children,
}: {
  n: number;
  state: StageState;
  label: ReactNode;
  icon?: ReactNode;
  sub?: ReactNode;
  tinted?: boolean;
  children?: ReactNode;
}) {
  const look =
    state === "current"
      ? "border-accent/70 bg-accent/10"
      : state === "done"
        ? `border-border ${tinted ? "bg-muted" : ""}`
        : "border-dashed border-border opacity-40";
  return (
    <div className={`rounded-md border px-2 py-1 ${look} ${FADE}`}>
      <span className="flex items-start gap-1.5">
        <Badge n={n} state={state} />
        {icon && <span className="mt-px inline-flex">{icon}</span>}
        <span className="min-w-0">
          <span className="block text-[11px] font-medium leading-snug sm:text-xs lg:text-[13px]">{label}</span>
          {sub && <span className="hidden text-[10px] leading-snug text-muted-foreground sm:block sm:text-[10.5px] lg:text-xs">{sub}</span>}
        </span>
      </span>
      {children}
    </div>
  );
}

function BatchResults({
  stage,
  batch,
  results,
  docs,
  hidden,
}: {
  stage: "p" | "c";
  batch: number[];
  results: number[] | null;
  /** Whether the sheets have landed in their slots. */
  docs: boolean;
  /** Results not scored yet are named `${stage}-res${j}`. */
  hidden: ReadonlySet<string>;
}) {
  const shown = batch.map((_, j) => !hidden.has(`${stage}-res${j}`));
  return (
    <span className="mt-1 flex items-center gap-1.5 pl-[22px]">
      {batch.map((i, j) => (
        <span key={i} data-gepa-el={`${stage}-pair${j}`} className="flex items-center gap-0.5">
          <span className={docs ? "inline-flex" : "inline-flex opacity-0"}>
            <ExampleIcon el={`${stage}-doc${j}`} tone="feedback" size="md" />
          </span>
          <ResultIcon el={`${stage}-res${j}`} solved={results ? results[j] === 1 : null} shown={shown[j]} />
        </span>
      ))}
      {results && (
        <span
          className={`ml-0.5 text-[10.5px] tabular-nums text-muted-foreground transition-opacity duration-300 motion-reduce:transition-none lg:text-xs ${
            shown.every(Boolean) ? "opacity-100" : "opacity-0"
          }`}
          style={shown.every(Boolean) ? { transitionDelay: "250ms" } : undefined}
        >
          {results.reduce((a, b) => a + b)}/{batch.length}
        </span>
      )}
    </span>
  );
}

function RoundPanel({ t, s, hidden, stage }: { t: Text; s: number; hidden: ReadonlySet<string>; stage: number | null }) {
  const round = roundOf(s);
  const choosing = s === at("frontier") || s === at("pick");
  // How far the round has got (stages 1–5) and which stage the current paragraph describes; an animation playing
  // round 2 holds it at the stage it has reached.
  const reached = stage ?? (round === 2 ? 5 : round === 1 ? s - at("parent") + 1 : choosing ? 1 : 0);
  const current = round || choosing ? reached : 0;
  const state = (n: number): StageState => (n === current ? "current" : n <= reached ? "done" : "future");
  const data = ROUNDS[round ?? 1];
  const shown = round ?? 1;
  const accepted = round === 2;
  const rejected = round === 1 && reached >= 4;
  const gate = hidden.has("gate") ? null : accepted && reached >= 4 ? t.gateYes : rejected ? t.gateNo : null;
  const complete = accepted && reached >= 5 && !hidden.has("done");
  const runs = rejected && gate ? t.runsNo : complete ? t.runsYes : null;
  const title = round ? t.roundLabel[round] : choosing ? t.roundNext : t.roundIdle;
  // The parent is known in a round and once picked from the frontier; an animation names it when it lands in ①.
  const parentKnown = round !== null || s === at("pick");
  const parentHere = parentKnown && !hidden.has("parent-icon");
  const parentName = round ? t.names.baseline : s === at("pick") ? t.names.c2 : choosing ? t.parentOpen : "";
  // The child exists from stage ③ of a round on.
  const drafted = round !== null && reached >= 3;
  const appear = "transition-opacity duration-300 starting:opacity-0 motion-reduce:transition-none";
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-medium sm:text-xs lg:text-[13px]">{title}</p>
      <div className="mt-1.5 space-y-1">
        <Stage
          n={1}
          state={state(1)}
          icon={<ConfigSlot el="parent-icon" rewritten={s === at("pick")} filled={parentHere} />}
          label={parentName && (parentHere || !parentKnown) ? `${t.parent}${t.sep}${parentName}` : t.parent}
        />
        <Stage n={2} state={state(2)} label={t.stage2}>
          <BatchResults
            stage="p"
            batch={data.batch}
            results={round && reached >= 2 ? data.parent : null}
            docs={!hidden.has("p-doc")}
            hidden={hidden}
          />
        </Stage>
        <Stage
          n={3}
          state={state(3)}
          icon={
            <span data-gepa-el="pen" className="inline-flex">
              <PenIcon />
            </span>
          }
          label={t.stage3}
          sub={round && reached >= 3 ? t.stage3Sub[shown] : undefined}
          tinted
        >
          {/* The parent's configuration on the left, the child made by rewriting it on the right. */}
          <span className="mt-1 flex items-center gap-1 pl-[22px]">
            <ConfigSlot el="draft-parent" rewritten={false} filled={drafted && !hidden.has("draft-parent")} />
            <span aria-hidden className="text-[10px] leading-none text-muted-foreground lg:text-xs">
              →
            </span>
            <ConfigSlot el="draft-child" rewritten filled={drafted && !hidden.has("draft-child")} />
          </span>
        </Stage>
        <Stage n={4} state={state(4)} icon={<ConfigSlot el="child-icon" rewritten filled={drafted && !hidden.has("child-icon")} />} label={t.stage4}>
          <BatchResults
            stage="c"
            batch={data.batch}
            results={round && reached >= 4 ? data.child : null}
            docs={!hidden.has("c-doc")}
            hidden={hidden}
          />
          {gate && (
            <p
              className={`mt-1 rounded px-1.5 py-0.5 text-[10.5px] font-medium leading-snug sm:text-[11px] ${appear} ${
                accepted ? "bg-accent text-accent-foreground" : "bg-muted text-foreground"
              }`}
            >
              {gate}
            </p>
          )}
        </Stage>
        <Stage n={5} state={rejected ? "future" : state(5)} label={t.stage5}>
          <span className="mt-1 flex flex-wrap items-center gap-1 pl-[22px]">
            {Array.from({ length: COMPARISON }, (_, j) => (
              <ResultIcon
                key={j}
                el={`full${j}`}
                solved={accepted && reached >= 5 ? POOL[1].solves[j] === 1 : null}
                shown={!hidden.has(`full${j}`)}
              />
            ))}
            {complete && <span className={`ml-1 text-[10.5px] font-medium text-accent lg:text-xs ${appear}`}>{t.stage5Done}</span>}
          </span>
        </Stage>
        {runs && <p className={`text-[10.5px] tabular-nums leading-snug text-muted-foreground sm:text-[11px] ${appear}`}>{runs}</p>}
        <p
          className={`text-[10.5px] font-medium leading-snug sm:text-[11px] ${FADE} ${s === at("best") ? "text-foreground opacity-100" : "hidden"}`}
        >
          {t.repeat}
        </p>
      </div>
    </div>
  );
}

/* ── Animations ─────────────────────────────────────────── */

/**
 * When the reader scrolls forward onto a step, the figure acts the step out:
 * sheets fly from the training data to where they are solved, as if blown by the wind (`fly`);
 * a configuration's icon hops onto each sheet it solves, and the result appears as it moves on (`run`);
 * the reflector reads the parent's results, then rewrites a copy of the parent's configuration into the child (`rewrite`).
 * Elements taking part carry data-gepa-el. A plan first hides its keys (see the panels), then reveals them beat by beat.
 */
type Fly = { kind: "fly"; from: string[]; to: string[]; motion: "wind" | "drop"; vanish?: boolean; shrink?: number; show?: string };
type Run = { kind: "run"; runner: string; on: string[]; reveal: string[]; quick?: boolean };
type Rewrite = { kind: "rewrite"; pen: string; from: string; to: string; reveal: string };
type Beat =
  | { kind: "wait"; ms: number }
  | { kind: "stage"; n: number }
  | { kind: "show"; key: string }
  | { kind: "pulse"; el: string }
  | Fly
  | Run
  | Rewrite;
/** `tempo` scales every duration in the plan. */
type Plan = { hide: string[]; stage?: number; tempo?: number; beats: Beat[] };

const names = (prefix: string, count: number) => Array.from({ length: count }, (_, j) => `${prefix}${j}`);
const drawn = (round: 1 | 2) => ROUNDS[round].batch.map((i) => `feedback${i}`);

/** ② Three reflection examples are drawn, and the parent solves them one by one. */
const parentSolves = (round: 1 | 2): Beat[] => [
  { kind: "fly", from: drawn(round), to: names("p-doc", 3), motion: "wind", show: "p-doc" },
  { kind: "run", runner: "parent-icon", on: names("p-doc", 3), reveal: names("p-res", 3) },
];
/** ③ The reflector reads the parent's results, rewrites a copy of the parent's configuration, and hands the child to ④. */
const makeChild: Beat[] = [
  { kind: "fly", from: names("p-pair", 3), to: ["pen", "pen", "pen"], motion: "drop", vanish: true, shrink: 0.35 },
  { kind: "pulse", el: "pen" },
  { kind: "fly", from: ["parent-icon"], to: ["draft-parent"], motion: "drop", show: "draft-parent" },
  { kind: "rewrite", pen: "pen", from: "draft-parent", to: "draft-child", reveal: "draft-child" },
  { kind: "fly", from: ["draft-child"], to: ["child-icon"], motion: "drop", show: "child-icon" },
];
/** ④ The same three sheets go to the child, which solves them one by one. */
const childSolves: Beat[] = [
  { kind: "fly", from: names("p-doc", 3), to: names("c-doc", 3), motion: "drop", show: "c-doc" },
  { kind: "run", runner: "child-icon", on: names("c-doc", 3), reveal: names("c-res", 3) },
];

/** The animation of each step that acts something out. Exported for tests. */
export const ANIMATIONS: Partial<Record<GepaStepId, Plan>> = {
  baseline: {
    hide: names("base", COMPARISON),
    beats: [
      { kind: "wait", ms: 350 },
      { kind: "fly", from: names("comparison", COMPARISON), to: names("base", COMPARISON), motion: "wind", vanish: true },
      { kind: "run", runner: "base-icon", on: names("base", COMPARISON), reveal: names("base", COMPARISON), quick: true },
    ],
  },
  parent: {
    hide: ["parent-icon"],
    beats: [
      { kind: "wait", ms: 450 },
      { kind: "fly", from: ["base-icon"], to: ["parent-icon"], motion: "drop", show: "parent-icon" },
    ],
  },
  minibatch: {
    hide: ["p-doc", ...names("p-res", 3)],
    beats: [{ kind: "wait", ms: 150 }, ...parentSolves(1)],
  },
  reflect: {
    hide: ["draft-parent", "draft-child", "child-icon"],
    beats: [{ kind: "wait", ms: 250 }, ...makeChild],
  },
  compare: {
    hide: ["c-doc", ...names("c-res", 3), "gate"],
    beats: [{ kind: "wait", ms: 150 }, ...childSolves, { kind: "wait", ms: 550 }, { kind: "show", key: "gate" }],
  },
  // Round 2 replays stages ② to ④ faster, then evaluates the accepted child on every comparison example.
  accept: {
    hide: [
      "p-doc",
      ...names("p-res", 3),
      "draft-parent",
      "draft-child",
      "child-icon",
      "c-doc",
      ...names("c-res", 3),
      "gate",
      ...names("full", COMPARISON),
      "done",
    ],
    stage: 2,
    tempo: 0.55,
    beats: [
      { kind: "wait", ms: 200 },
      ...parentSolves(2),
      { kind: "wait", ms: 350 },
      { kind: "stage", n: 3 },
      ...makeChild,
      { kind: "wait", ms: 250 },
      { kind: "stage", n: 4 },
      ...childSolves,
      { kind: "wait", ms: 500 },
      { kind: "show", key: "gate" },
      { kind: "wait", ms: 650 },
      { kind: "stage", n: 5 },
      { kind: "fly", from: names("comparison", COMPARISON), to: names("full", COMPARISON), motion: "wind", vanish: true },
      { kind: "run", runner: "child-icon", on: names("full", COMPARISON), reveal: names("full", COMPARISON), quick: true },
      { kind: "wait", ms: 500 },
      { kind: "show", key: "done" },
    ],
  },
};

type Point = { x: number; y: number };
type Area = Point & { w: number; h: number };
/** What a playing plan works with; `tempo` scales its durations, `alive` turns false once the step is left. */
type Scene = {
  box: HTMLElement;
  layer: HTMLElement;
  tempo: number;
  animations: Animation[];
  reveal: (key: string) => void;
  alive: () => boolean;
};

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const find = (scene: Scene, id: string) => scene.box.querySelector<HTMLElement>(`[data-gepa-el="${id}"]`);
const centre = (a: Area): Point => ({ x: a.x + a.w / 2, y: a.y + a.h / 2 });
const shift = (p: Point, size = 1) => `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) scale(${size})`;
const transform = (x: number, y: number, turn: number, size: number) =>
  `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${turn.toFixed(1)}deg) scale(${size.toFixed(3)})`;

/** An element's box relative to the animation layer. */
function place(scene: Scene, el: Element): Area {
  const origin = scene.layer.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  return { x: r.left - origin.left, y: r.top - origin.top, w: r.width, h: r.height };
}

/** A copy of an element on the animation layer, over the element. */
function copy(scene: Scene, el: HTMLElement, at: Area): HTMLElement {
  const twin = el.cloneNode(true) as HTMLElement;
  for (const named of [twin, ...twin.querySelectorAll("[data-gepa-el]")]) named.removeAttribute("data-gepa-el");
  twin.style.cssText = `position:absolute;left:${at.x}px;top:${at.y}px;width:${at.w}px;height:${at.h}px;margin:0;box-shadow:none;transition:none;`;
  scene.layer.append(twin);
  return twin;
}

/** Plays keyframes at the scene's tempo; the promise settles when they finish (and rejects if they are cancelled). */
function animate(scene: Scene, el: Element, frames: Keyframe[], options: KeyframeAnimationOptions & { duration: number }) {
  const animation = el.animate(frames, {
    fill: "both",
    ...options,
    duration: options.duration * scene.tempo,
    delay: (options.delay ?? 0) * scene.tempo,
  });
  scene.animations.push(animation);
  return animation.finished;
}

/** A sheet caught by the wind: lifted, swept along a curve with a flutter that settles as it lands. */
function windFrames(dx: number, dy: number, scale: number, k: number, vanish: boolean): Keyframe[] {
  const cx = dx * 0.35 + (k % 2 ? 12 : -10);
  const cy = Math.min(0, dy) - 22 - (k % 3) * 6;
  const length = Math.hypot(dx, dy) || 1;
  const [nx, ny] = [-dy / length, dx / length];
  return Array.from({ length: 13 }, (_, i) => {
    const p = i / 12;
    const settle = 1 - p;
    const sway = Math.sin(p * Math.PI * 3 + k) * 7 * settle;
    const x = 2 * (1 - p) * p * cx + p * p * dx + nx * sway;
    const y = 2 * (1 - p) * p * cy + p * p * dy + ny * sway;
    const turn = Math.sin(p * Math.PI * 2.6 + k * 1.7) * 26 * settle;
    const size = (1 + (scale - 1) * p) * (1 + 0.16 * Math.sin(Math.PI * p));
    return { offset: p, opacity: vanish ? Math.min(1, settle / 0.18) : 1, transform: transform(x, y, turn, size) };
  });
}

/** Something handed on within the round: a short curved drop. */
function dropFrames(dx: number, dy: number, scale: number, k: number, vanish: boolean): Keyframe[] {
  const cx = dx * 0.5 + 18 + k * 4;
  const cy = dy * 0.3;
  return Array.from({ length: 9 }, (_, i) => {
    const p = i / 8;
    const x = 2 * (1 - p) * p * cx + p * p * dx;
    const y = 2 * (1 - p) * p * cy + p * p * dy;
    return {
      offset: p,
      opacity: vanish ? Math.min(1, (1 - p) / 0.3) : 1,
      transform: transform(x, y, Math.sin(p * Math.PI * 2 + k) * 10 * (1 - p), 1 + (scale - 1) * p),
    };
  });
}

/** A small hop from p to q. */
function hopFrames(p: Point, q: Point): Keyframe[] {
  const lift = 5 + Math.min(10, Math.hypot(q.x - p.x, q.y - p.y) * 0.12);
  return [0, 0.25, 0.5, 0.75, 1].map((t) => ({
    offset: t,
    transform: shift({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t - Math.sin(Math.PI * t) * lift }),
  }));
}

/** Short pen strokes back and forth around q. */
function scribbleFrames(q: Point): Keyframe[] {
  return Array.from({ length: 9 }, (_, i) => {
    const edge = i === 0 || i === 8;
    const x = q.x + (edge ? 0 : i % 2 ? 2.4 : -2);
    const y = q.y + (edge ? 0 : Math.sin(i * 1.3) * 1.5);
    return { offset: i / 8, transform: transform(x, y, edge ? 0 : i % 2 ? 8 : -6, 1) };
  });
}

const SVG_NS = "http://www.w3.org/2000/svg";

/** Three wavy strokes sweeping past the sheets in the direction they are blown. */
function gust(scene: Scene, area: Area, direction: number) {
  const width = area.w + 80;
  const height = Math.max(area.h + 16, 28);
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("width", `${width}`);
  svg.setAttribute("height", `${height}`);
  svg.setAttribute("class", "absolute overflow-visible text-muted-foreground");
  svg.style.left = `${area.x - 40}px`;
  svg.style.top = `${area.y + area.h / 2 - height / 2}px`;
  if (direction < 0) svg.style.transform = "scaleX(-1)";
  [0.22, 0.5, 0.78].forEach((row, i) => {
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", `M0 ${height * row} c6 -3 12 3 18 0 s12 -3 18 0`);
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", "1.4");
    path.setAttribute("stroke-linecap", "round");
    svg.append(path);
    animate(
      scene,
      path,
      [{ transform: "translateX(0px)", opacity: 0 }, { opacity: 0.75, offset: 0.3 }, { transform: `translateX(${width - 36}px)`, opacity: 0 }],
      { duration: 760, delay: i * 90, easing: "ease-out" },
    );
  });
  scene.layer.append(svg);
}

/** Flies a copy of each `from` element onto its `to` element; resolves when all have landed. */
async function fly(scene: Scene, beat: Fly) {
  const legs = beat.from.flatMap((id, k) => {
    const from = find(scene, id);
    const to = find(scene, beat.to[k]);
    return from && to ? [{ from, a: place(scene, from), b: place(scene, to) }] : [];
  });
  if (legs.length === 0) return;
  const wind = beat.motion === "wind";
  if (wind) {
    const left = Math.min(...legs.map(({ a }) => a.x));
    const right = Math.max(...legs.map(({ a }) => a.x + a.w));
    const top = Math.min(...legs.map(({ a }) => a.y));
    const bottom = Math.max(...legs.map(({ a }) => a.y + a.h));
    const drift = legs.reduce((sum, { a, b }) => sum + centre(b).x - centre(a).x, 0);
    gust(scene, { x: left, y: top, w: right - left, h: bottom - top }, drift < 0 ? -1 : 1);
  }
  await Promise.all(
    legs.map(({ from, a, b }, k) => {
      const [dx, dy] = [centre(b).x - centre(a).x, centre(b).y - centre(a).y];
      const scale = beat.shrink ?? b.w / a.w;
      const vanish = beat.vanish ?? false;
      return animate(scene, copy(scene, from, a), wind ? windFrames(dx, dy, scale, k, vanish) : dropFrames(dx, dy, scale, k, vanish), {
        duration: wind ? 1050 : 680,
        delay: 120 + k * 110,
        easing: "cubic-bezier(.3,.05,.25,1)",
      });
    }),
  );
}

/**
 * A configuration at work: its icon hops onto each sheet in turn and, while its sliders move and the result's circle
 * spins, the example is solved and scored. The result appears as the icon moves on.
 */
async function run(scene: Scene, beat: Run) {
  const source = find(scene, beat.runner);
  if (!source) return;
  const start = place(scene, source);
  const runner = copy(scene, source, start);
  runner.style.filter = "drop-shadow(0 1px 1.5px rgb(0 0 0 / 0.3))";
  const sliders = [...runner.querySelectorAll("circle")];
  let at: Point = { x: 0, y: 0 };
  for (const [j, id] of beat.on.entries()) {
    const target = find(scene, id);
    if (!target) continue;
    const goal = centre(place(scene, target));
    const next = { x: goal.x - centre(start).x, y: goal.y - centre(start).y - (beat.quick ? 0 : 3) };
    await animate(scene, runner, hopFrames(at, next), { duration: beat.quick ? 150 : 250, easing: "ease-in-out" });
    const circle = find(scene, beat.reveal[j])?.querySelector("svg");
    const busy = sliders.map((knob, i) =>
      knob.animate([{ transform: "translateX(0px)" }, { transform: `translateX(${i % 2 ? -2.2 : 2.2}px)` }, { transform: "translateX(0px)" }], {
        duration: 260,
        delay: i * 70,
        iterations: Infinity,
      }),
    );
    if (circle && !beat.quick) busy.push(circle.animate([{ transform: "rotate(0deg)" }, { transform: "rotate(360deg)" }], { duration: 700, iterations: Infinity }));
    scene.animations.push(...busy);
    await wait((beat.quick ? 170 : 420) * scene.tempo);
    for (const animation of busy) animation.cancel();
    if (!scene.alive()) return;
    scene.reveal(beat.reveal[j]);
    at = next;
  }
  await animate(scene, runner, [{ transform: shift(at), opacity: 1 }, { transform: shift({ x: at.x, y: at.y - 5 }, 0.5), opacity: 0 }], {
    duration: 220,
  });
  runner.remove();
}

/** The pen writes on a copy of the parent's configuration, which slides into the child's slot and turns into the child. */
async function rewrite(scene: Scene, beat: Rewrite) {
  const pen = find(scene, beat.pen);
  const from = find(scene, beat.from);
  const to = find(scene, beat.to);
  if (!pen || !from || !to) return;
  const [p, a, b] = [place(scene, pen), place(scene, from), place(scene, to)];
  const before = copy(scene, from, a);
  // The child's slot is still empty, so its copy is made to show the child's configuration.
  const after = copy(scene, to, a);
  after.querySelector("svg")?.style.setProperty("opacity", "0");
  after.querySelector<HTMLElement>("[data-gepa-icon]")?.style.setProperty("opacity", "1");
  after.style.opacity = "0";
  const quill = copy(scene, pen, p);
  // The pen's tip, at the lower left of its icon, rests on the copy's upper right.
  const tip = { x: b.x + b.w * 0.62 - (p.x + p.w * 0.15), y: b.y + b.h * 0.4 - (p.y + p.h * 0.86) };
  const slide: Keyframe[] = [{ transform: shift({ x: 0, y: 0 }) }, { transform: shift({ x: b.x - a.x, y: b.y - a.y }) }];
  await Promise.all([
    animate(scene, before, slide, { duration: 360, easing: "ease-in-out" }),
    animate(scene, after, slide, { duration: 360, easing: "ease-in-out" }),
    animate(scene, quill, hopFrames({ x: 0, y: 0 }, tip), { duration: 420, easing: "ease-in-out" }),
  ]);
  await Promise.all([
    animate(scene, quill, scribbleFrames(tip), { duration: 760, easing: "linear" }),
    animate(scene, before, [{ opacity: 1 }, { opacity: 1, offset: 0.3 }, { opacity: 0, offset: 0.85 }, { opacity: 0 }], { duration: 760 }),
    animate(scene, after, [{ opacity: 0 }, { opacity: 0, offset: 0.3 }, { opacity: 1, offset: 0.85 }, { opacity: 1 }], { duration: 760 }),
  ]);
  if (!scene.alive()) return;
  scene.reveal(beat.reveal);
  before.remove();
  after.remove();
  await animate(scene, quill, [{ transform: shift(tip), opacity: 1 }, { transform: shift({ x: 0, y: 0 }), opacity: 0 }], {
    duration: 300,
    easing: "ease-in",
  });
  quill.remove();
}

/** The reflector takes in what it has read: a swell with a tilt, as if thinking it over. */
async function pulse(scene: Scene, id: string) {
  const el = find(scene, id);
  if (!el) return;
  await animate(
    scene,
    el,
    [
      { transform: "scale(1) rotate(0deg)" },
      { transform: "scale(1.4) rotate(-14deg)", offset: 0.3 },
      { transform: "scale(1.25) rotate(10deg)", offset: 0.65 },
      { transform: "scale(1) rotate(0deg)" },
    ],
    { duration: 480, easing: "ease-in-out", fill: "none" },
  );
}

const NOTHING: ReadonlySet<string> = new Set();
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** The figure at one step. Exported for tests. */
export function GepaFigure({ lang, step }: { lang: Lang; step: number }) {
  const t = TEXT[lang];
  const boxRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, () => window.matchMedia(REDUCED_MOTION).matches, () => false);
  const [drawnStep, setDrawnStep] = useState(step);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [hidden, setHidden] = useState(NOTHING);
  const [stage, setStage] = useState<number | null>(null);

  // Moving forward onto a step with an animation hides what it will reveal, in the render that draws the step.
  if (step !== drawnStep) {
    const next = step > drawnStep && !reducedMotion ? (ANIMATIONS[GEPA_STEPS[step]] ?? null) : null;
    setDrawnStep(step);
    setPlan(next);
    setHidden(next ? new Set(next.hide) : NOTHING);
    setStage(next?.stage ?? null);
  }

  useEffect(() => {
    const box = boxRef.current;
    const layer = layerRef.current;
    if (!plan || !box || !layer) return;
    let alive = true;
    const scene: Scene = {
      box,
      layer,
      tempo: plan.tempo ?? 1,
      animations: [],
      alive: () => alive,
      // The target appears in the same frame the flying copy is removed.
      reveal: (key) =>
        flushSync(() =>
          setHidden((current) => {
            const next = new Set(current);
            next.delete(key);
            return next;
          }),
        ),
    };
    // Every plan starts with a wait, so the flushSync calls below never run inside the effect itself.
    const play = async () => {
      for (const beat of plan.beats) {
        if (beat.kind === "wait") await wait(beat.ms * scene.tempo);
        else if (beat.kind === "stage") flushSync(() => setStage(beat.n));
        else if (beat.kind === "show") scene.reveal(beat.key);
        else if (beat.kind === "pulse") await pulse(scene, beat.el);
        else if (beat.kind === "run") await run(scene, beat);
        else if (beat.kind === "rewrite") await rewrite(scene, beat);
        else {
          await fly(scene, beat);
          if (!alive) return;
          if (beat.show) scene.reveal(beat.show);
          layer.replaceChildren();
        }
        if (!alive) return;
      }
    };
    // Scrolling on cancels the animations, which rejects; the next step's render has already reset the figure.
    play().catch(() => {});
    return () => {
      alive = false;
      for (const animation of scene.animations) animation.cancel();
      layer.replaceChildren();
    };
  }, [plan]);

  return (
    <div ref={boxRef} role="img" aria-label={t.aria[step]} className="relative rounded-xl border border-border bg-background p-3 sm:p-4">
      <DataPanel t={t} s={step} stage={stage} />
      <div className="mt-2 grid border-t border-border pt-2 sm:mt-3 sm:pt-3">
        <ProblemView t={t} s={step} />
        <div
          className={`grid grid-cols-2 gap-3 [grid-area:1/1] sm:gap-5 ${FADE} ${
            step === at("problem") ? "pointer-events-none opacity-0" : "opacity-100"
          }`}
        >
          <PoolPanel t={t} s={step} hidden={hidden} />
          <RoundPanel t={t} s={step} hidden={hidden} stage={stage} />
        </div>
      </div>
      <div ref={layerRef} aria-hidden className="pointer-events-none absolute inset-0 z-20" />
    </div>
  );
}

/** One paragraph of the walkthrough; its prose comes from the MDX. */
export function GepaStep({ id, children }: { id: GepaStepId; children?: ReactNode }) {
  return (
    <section
      data-gepa-step={id}
      className="group flex min-h-[58svh] items-start pt-3 lg:min-h-[78svh] lg:items-center lg:pt-0"
    >
      <div className="w-full rounded-xl border border-border bg-background px-4 opacity-50 transition-[opacity,border-color] duration-300 motion-reduce:transition-none group-aria-[current=step]:border-accent/70 group-aria-[current=step]:opacity-100 [&>p]:my-3 [&>p]:leading-relaxed">
        {children}
      </div>
    </section>
  );
}

export function GepaWalkthrough({ locale, children }: { locale: string; children?: ReactNode }) {
  const lang: Lang = locale === "en" ? "en" : "ja";
  const rootRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState<GepaStepId>(GEPA_STEPS[0]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const sections = Array.from(root.querySelectorAll<HTMLElement>("[data-gepa-step]"));
    const wide = window.matchMedia("(min-width: 1024px)");
    let frame = 0;
    const update = () => {
      frame = 0;
      // A step becomes current when it reaches mid-screen beside the figure, or just below the figure on phones.
      const line = window.innerHeight * (wide.matches ? 0.5 : 0.72);
      let index = 0;
      sections.forEach((section, i) => {
        if (section.getBoundingClientRect().top <= line) index = i;
      });
      sections.forEach((section, i) => {
        if (i === index) section.setAttribute("aria-current", "step");
        else section.removeAttribute("aria-current");
      });
      const id = sections[index]?.dataset.gepaStep;
      if (id && (GEPA_STEPS as readonly string[]).includes(id)) setCurrent(id as GepaStepId);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return (
    <div
      ref={rootRef}
      className="relative left-1/2 my-10 -translate-x-1/2"
      style={{ width: "max(100%, min(1080px, calc(100vw - 2rem)))" }}
    >
      <div className="lg:grid lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:gap-8">
        <div className="not-prose sticky top-16 z-10 bg-background pb-2 pt-2 lg:order-2 lg:top-20 lg:self-start lg:bg-transparent lg:pb-0 lg:pt-0">
          <GepaFigure lang={lang} step={GEPA_STEPS.indexOf(current)} />
        </div>
        <div className="lg:order-1">
          {children}
          <div aria-hidden className="h-[6svh] lg:h-[12svh]" />
        </div>
      </div>
    </div>
  );
}
