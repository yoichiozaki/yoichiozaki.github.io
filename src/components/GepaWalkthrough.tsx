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
 * A result that is not shown yet keeps the dashed circle; when shown, the mark pops in after `delay` ms.
 */
function ResultIcon({
  solved,
  ring = false,
  shown = true,
  delay = 0,
  el,
}: {
  solved: boolean | null;
  ring?: boolean;
  shown?: boolean;
  delay?: number;
  el?: string;
}) {
  const visible = solved !== null && shown;
  const timing = visible && delay ? { transitionDelay: `${delay}ms` } : undefined;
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
          style={timing}
        />
      </svg>
      {solved !== null && (
        <svg
          viewBox="0 0 16 16"
          className={`absolute inset-0 h-3.5 w-3.5 transition-[opacity,scale] duration-300 ease-out motion-reduce:transition-none lg:h-4 lg:w-4 ${
            visible ? "scale-100 opacity-100" : "scale-50 opacity-0"
          }`}
          style={timing}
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
          // The baseline's marks and score appear when its comparison examples have landed (baseline step animation).
          const scored = !(c.key === "baseline" && hidden.has("base"));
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
                <ConfigIcon rewritten={c.key !== "baseline"} />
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
                      shown={scored}
                      delay={j * 90}
                    />
                  </span>
                ))}
                <span
                  className={`ml-1 text-[10.5px] tabular-nums text-muted-foreground transition-opacity duration-300 motion-reduce:transition-none lg:text-xs ${
                    scored ? "opacity-100" : "opacity-0"
                  }`}
                  style={scored ? { transitionDelay: "450ms" } : undefined}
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
  shown,
}: {
  stage: "p" | "c";
  batch: number[];
  results: number[] | null;
  /** Whether the sheets have landed in their slots. */
  docs: boolean;
  /** Whether the results have been scored. */
  shown: boolean;
}) {
  return (
    <span className="mt-1 flex items-center gap-1.5 pl-[22px]">
      {batch.map((i, j) => (
        <span key={i} className="flex items-center gap-0.5">
          <span className={docs ? "inline-flex" : "inline-flex opacity-0"}>
            <ExampleIcon el={`${stage}-doc${j}`} tone="feedback" size="md" />
          </span>
          <ResultIcon solved={results ? results[j] === 1 : null} shown={shown} delay={j * 130} />
        </span>
      ))}
      {results && (
        <span
          className={`ml-0.5 text-[10.5px] tabular-nums text-muted-foreground transition-opacity duration-300 motion-reduce:transition-none lg:text-xs ${
            shown ? "opacity-100" : "opacity-0"
          }`}
          style={shown ? { transitionDelay: "380ms" } : undefined}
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
  const parentName = round ? t.names.baseline : s === at("pick") ? t.names.c2 : choosing ? t.parentOpen : "";
  const parentIcon = round ? <ConfigIcon rewritten={false} /> : s === at("pick") ? <ConfigIcon rewritten /> : undefined;
  const appear = "transition-opacity duration-300 starting:opacity-0 motion-reduce:transition-none";
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-medium sm:text-xs lg:text-[13px]">{title}</p>
      <div className="mt-1.5 space-y-1">
        <Stage n={1} state={state(1)} icon={parentIcon} label={parentName ? `${t.parent}${t.sep}${parentName}` : t.parent} />
        <Stage n={2} state={state(2)} label={t.stage2}>
          <BatchResults
            stage="p"
            batch={data.batch}
            results={round && reached >= 2 ? data.parent : null}
            docs={!hidden.has("p-doc")}
            shown={!hidden.has("p-res")}
          />
        </Stage>
        <Stage n={3} state={state(3)} icon={<PenIcon />} label={t.stage3} sub={round && reached >= 3 ? t.stage3Sub[shown] : undefined} tinted />
        <Stage n={4} state={state(4)} icon={<ConfigIcon rewritten />} label={t.stage4}>
          <BatchResults
            stage="c"
            batch={data.batch}
            results={round && reached >= 4 ? data.child : null}
            docs={!hidden.has("c-doc")}
            shown={!hidden.has("c-res")}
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
                shown={!hidden.has("full")}
                delay={j * 90}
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
 * When the reader scrolls forward onto a step that solves examples, the sheets fly from the training data to the
 * slots that collect their results, as if blown by the wind, and each result appears where its sheet lands.
 * Elements taking part carry data-gepa-el. A plan first hides its keys (see the panels), then reveals them beat by beat.
 */
type Fly = { kind: "fly"; from: string[]; to: string[]; wind: boolean; vanish?: boolean; show: string };
type Beat = { kind: "wait"; ms: number } | { kind: "stage"; n: number } | { kind: "show"; key: string } | Fly;
type Plan = { hide: string[]; stage?: number; beats: Beat[] };

const names = (prefix: string, count: number) => Array.from({ length: count }, (_, j) => `${prefix}${j}`);
const drawn = (round: 1 | 2) => ROUNDS[round].batch.map((i) => `feedback${i}`);

/** The animation of each step that solves examples. Exported for tests. */
export const ANIMATIONS: Partial<Record<GepaStepId, Plan>> = {
  baseline: {
    hide: ["base"],
    beats: [
      { kind: "wait", ms: 350 },
      { kind: "fly", from: names("comparison", COMPARISON), to: names("base", COMPARISON), wind: true, vanish: true, show: "base" },
    ],
  },
  minibatch: {
    hide: ["p-doc", "p-res"],
    beats: [
      { kind: "wait", ms: 150 },
      { kind: "fly", from: drawn(1), to: names("p-doc", 3), wind: true, show: "p-doc" },
      { kind: "show", key: "p-res" },
    ],
  },
  compare: {
    hide: ["c-doc", "c-res", "gate"],
    beats: [
      { kind: "wait", ms: 150 },
      { kind: "fly", from: names("p-doc", 3), to: names("c-doc", 3), wind: false, show: "c-doc" },
      { kind: "show", key: "c-res" },
      { kind: "wait", ms: 700 },
      { kind: "show", key: "gate" },
    ],
  },
  accept: {
    hide: ["p-doc", "p-res", "c-doc", "c-res", "gate", "full", "done"],
    stage: 2,
    beats: [
      { kind: "wait", ms: 150 },
      { kind: "fly", from: drawn(2), to: names("p-doc", 3), wind: true, show: "p-doc" },
      { kind: "show", key: "p-res" },
      { kind: "wait", ms: 650 },
      { kind: "stage", n: 3 },
      { kind: "wait", ms: 800 },
      { kind: "stage", n: 4 },
      { kind: "fly", from: names("p-doc", 3), to: names("c-doc", 3), wind: false, show: "c-doc" },
      { kind: "show", key: "c-res" },
      { kind: "wait", ms: 700 },
      { kind: "show", key: "gate" },
      { kind: "wait", ms: 650 },
      { kind: "stage", n: 5 },
      { kind: "fly", from: names("comparison", COMPARISON), to: names("full", COMPARISON), wind: true, vanish: true, show: "full" },
      { kind: "wait", ms: 650 },
      { kind: "show", key: "done" },
    ],
  },
};

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const transform = (x: number, y: number, turn: number, size: number) =>
  `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${turn.toFixed(1)}deg) scale(${size.toFixed(3)})`;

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

/** The same sheet handed on to the next stage: a short curved drop. */
function dropFrames(dx: number, dy: number, scale: number, k: number): Keyframe[] {
  const cx = dx * 0.5 + 18 + k * 4;
  const cy = dy * 0.3;
  return Array.from({ length: 9 }, (_, i) => {
    const p = i / 8;
    const x = 2 * (1 - p) * p * cx + p * p * dx;
    const y = 2 * (1 - p) * p * cy + p * p * dy;
    return { offset: p, transform: transform(x, y, Math.sin(p * Math.PI * 2 + k) * 10 * (1 - p), 1 + (scale - 1) * p) };
  });
}

const SVG_NS = "http://www.w3.org/2000/svg";

/** Three wavy strokes sweeping past the sheets in the direction they are blown. */
function gust(layer: HTMLElement, box: { left: number; top: number; width: number; height: number }, direction: number, animations: Animation[]) {
  const width = box.width + 80;
  const height = Math.max(box.height + 16, 28);
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("width", `${width}`);
  svg.setAttribute("height", `${height}`);
  svg.setAttribute("class", "absolute overflow-visible text-muted-foreground");
  svg.style.left = `${box.left - 40}px`;
  svg.style.top = `${box.top + box.height / 2 - height / 2}px`;
  if (direction < 0) svg.style.transform = "scaleX(-1)";
  [0.22, 0.5, 0.78].forEach((row, i) => {
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", `M0 ${height * row} c6 -3 12 3 18 0 s12 -3 18 0`);
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", "1.4");
    path.setAttribute("stroke-linecap", "round");
    svg.append(path);
    animations.push(
      path.animate(
        [{ transform: "translateX(0px)", opacity: 0 }, { opacity: 0.75, offset: 0.3 }, { transform: `translateX(${width - 36}px)`, opacity: 0 }],
        { duration: 760, delay: i * 90, easing: "ease-out", fill: "both" },
      ),
    );
  });
  layer.append(svg);
}

/** Flies a copy of each `from` sheet onto its `to` element; resolves when all have landed. */
async function fly(box: HTMLElement, layer: HTMLElement, beat: Fly, animations: Animation[]) {
  const origin = layer.getBoundingClientRect();
  const find = (id: string) => box.querySelector<HTMLElement>(`[data-gepa-el="${id}"]`);
  const legs = beat.from.flatMap((id, k) => {
    const from = find(id);
    const to = find(beat.to[k]);
    return from && to ? [{ from, a: from.getBoundingClientRect(), b: to.getBoundingClientRect() }] : [];
  });
  if (legs.length === 0) return;
  const centre = (r: DOMRect) => [r.left + r.width / 2, r.top + r.height / 2] as const;
  if (beat.wind) {
    const left = Math.min(...legs.map((leg) => leg.a.left));
    const right = Math.max(...legs.map((leg) => leg.a.right));
    const top = Math.min(...legs.map((leg) => leg.a.top));
    const bottom = Math.max(...legs.map((leg) => leg.a.bottom));
    const drift = legs.reduce((sum, leg) => sum + centre(leg.b)[0] - centre(leg.a)[0], 0);
    gust(layer, { left: left - origin.left, top: top - origin.top, width: right - left, height: bottom - top }, drift < 0 ? -1 : 1, animations);
  }
  await Promise.all(
    legs.map(({ from, a, b }, k) => {
      const sheet = from.cloneNode(true) as HTMLElement;
      sheet.removeAttribute("data-gepa-el");
      sheet.style.cssText = `position:absolute;left:${a.left - origin.left}px;top:${a.top - origin.top}px;width:${a.width}px;height:${a.height}px;margin:0;box-shadow:none;transition:none;`;
      layer.append(sheet);
      const [ax, ay] = centre(a);
      const [bx, by] = centre(b);
      const frames = beat.wind
        ? windFrames(bx - ax, by - ay, b.width / a.width, k, beat.vanish ?? false)
        : dropFrames(bx - ax, by - ay, b.width / a.width, k);
      const animation = sheet.animate(frames, {
        duration: beat.wind ? 1050 : 720,
        delay: 120 + k * 110,
        easing: "cubic-bezier(.3,.05,.25,1)",
        fill: "both",
      });
      animations.push(animation);
      return animation.finished;
    }),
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
    const animations: Animation[] = [];
    // The target appears in the same frame the flying copy is removed.
    const reveal = (key: string) =>
      flushSync(() =>
        setHidden((current) => {
          const next = new Set(current);
          next.delete(key);
          return next;
        }),
      );
    const play = async () => {
      for (const beat of plan.beats) {
        if (beat.kind === "wait") await wait(beat.ms);
        else if (beat.kind === "stage") setStage(beat.n);
        else if (beat.kind === "show") reveal(beat.key);
        else {
          await fly(box, layer, beat, animations);
          if (!alive) return;
          reveal(beat.show);
          layer.replaceChildren();
        }
        if (!alive) return;
      }
    };
    // Scrolling on cancels the flights, which rejects; the next step's render has already reset the figure.
    play().catch(() => {});
    return () => {
      alive = false;
      for (const animation of animations) animation.cancel();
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
