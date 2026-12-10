"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * Scroll-driven walkthrough of GEPA's procedure (section 1.3 of agent-optimizer-anatomy).
 *
 * The prose stays in the MDX, one <GepaStep id="..."> per paragraph inside <GepaWalkthrough>.
 * The figure beside the steps (above them on narrow screens) shows the state each step describes.
 * Its examples and results are illustrative; the procedure follows Agrawal et al. (GEPA, Algorithm 1–2).
 */

export const GEPA_STEPS = ["problem", "split", "baseline", "frontier", "minibatch", "reflect", "compare", "accept", "best"] as const;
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
  { key: "c1", solves: [0, 1, 1, 1, 0], from: at("frontier") },
  { key: "c2", solves: [1, 0, 0, 0, 1], from: at("frontier") },
  { key: "c3", solves: [1, 0, 1, 1, 1], from: at("accept") },
];
/** The three feedback examples taken as the round's batch, and how parent and child did on them. */
const BATCH = [1, 4, 7];
const PARENT_BATCH = [1, 0, 0];
const CHILD_REJECTED = [0, 1, 0];
const CHILD_ACCEPTED = [1, 1, 0];

const TEXT = {
  ja: {
    dataset: "データセット（15 件）",
    training: "訓練データ（15 件）",
    feedback: "反省用：ここから 3 件ずつ取り出す",
    comparison: "比較用（パレート集合）",
    problemTitle: "1.2 節の流れのまま評価すると",
    runs: "15 回",
    problemTotal: "エージェントの実行：15 件 × 3 = 45 回",
    problemNote: "候補が 1 つ増えるたびに、15 回増える",
    pool: "候補の集まり",
    empty: "まだ空",
    later: "改良を何回か重ねたあと",
    names: { baseline: "ベースライン", c1: "候補 1", c2: "候補 2", c3: "候補 3" } as Record<Key, string>,
    frontierTag: "フロンティア",
    outTag: "外れる",
    parentTag: "親",
    newTag: "加わった",
    bestTag: "★ 平均が最高",
    round: "1 回の改良",
    parent: "親：候補 2",
    reflector: "反省役",
    reflectorSub: "記録とフィードバックを読み、1 か所を書き換える",
    child: "子：指示文を書き換えたもの",
    childAccepted: "子（親を上回った場合）",
    gateIdle: "子は親を上回ったか",
    gateNo: "親 1/3、子 1/3：上回らない → 子を捨てる",
    gateYes: "親 1/3、子 2/3：上回った → 受理",
    fullIdle: "上回った子だけ、比較用の全件で評価",
    fullBaseline: "ベースラインを比較用の 5 件で評価",
    fullChild: "子を比較用の 5 件で評価 → 候補 3",
    repeat: "予算の限り繰り返し、比較用での平均が最も高い候補を返す",
    solved: "解けた",
    unsolved: "解けなかった",
    aria: [
      "図：データセットの 15 件を、ベースラインと候補 2 つがそれぞれ解き、エージェントの実行は 45 回になる。",
      "図：訓練データを、反省用の 10 件と比較用の 5 件に分けた。",
      "図：ベースラインが比較用の 5 件を解いて採点され、候補の集まりに入った。",
      "図：候補の集まりに 3 つの候補が並ぶ。候補 1 と候補 2 がパレートフロンティアに残り、候補 2 が親に選ばれた。",
      "図：反省用から 3 件を取り出し、親が解いた。解けたのは 3 件中 1 件。",
      "図：反省役が、親の指示文を書き換えて子を作った。",
      "図：子も同じ 3 件中 1 件しか解けず、親を上回らないので捨てられた。",
      "図：子が 3 件中 2 件を解いて親を上回り、比較用の 5 件で評価されて候補 3 として加わった。",
      "図：比較用での平均が最も高い候補 3 が選ばれた。",
    ],
  },
  en: {
    dataset: "Dataset (15 examples)",
    training: "Training data (15 examples)",
    feedback: "Reflection: batches of 3 come from here",
    comparison: "Comparison (Pareto set)",
    problemTitle: "Evaluating as in section 1.2",
    runs: "15 runs",
    problemTotal: "Agent runs: 15 examples × 3 = 45",
    problemNote: "Each new candidate adds 15 more",
    pool: "Candidate pool",
    empty: "empty",
    later: "after a few rounds",
    names: { baseline: "Baseline", c1: "Cand. 1", c2: "Cand. 2", c3: "Cand. 3" } as Record<Key, string>,
    frontierTag: "frontier",
    outTag: "dropped",
    parentTag: "parent",
    newTag: "added",
    bestTag: "★ best mean",
    round: "One improvement step",
    parent: "Parent: cand. 2",
    reflector: "Reflector",
    reflectorSub: "reads the records and feedback, rewrites one part",
    child: "Child: instructions rewritten",
    childAccepted: "Child (if it beats the parent)",
    gateIdle: "Does the child beat the parent?",
    gateNo: "Parent 1/3, child 1/3: no gain → drop the child",
    gateYes: "Parent 1/3, child 2/3: better → accepted",
    fullIdle: "Only a winning child is evaluated on all comparison examples",
    fullBaseline: "Baseline solves all 5 comparison examples",
    fullChild: "Child solves all 5 comparison examples → cand. 3",
    repeat: "Repeat within the budget, then return the best mean on the comparison set",
    solved: "solved",
    unsolved: "not solved",
    aria: [
      "Figure: the baseline and two candidates each solve all 15 examples, 45 agent runs in all.",
      "Figure: the training data split into 10 reflection examples and 5 comparison examples.",
      "Figure: the baseline solved the 5 comparison examples, was scored, and entered the pool.",
      "Figure: three candidates in the pool; candidates 1 and 2 stay on the Pareto frontier, and candidate 2 is picked as the parent.",
      "Figure: three reflection examples taken as a batch; the parent solved 1 of 3.",
      "Figure: the reflector rewrote the parent's instructions to make a child.",
      "Figure: the child also solved only 1 of the same 3, did not beat the parent, and was dropped.",
      "Figure: a child that solved 2 of 3 beat the parent, was evaluated on the 5 comparison examples, and joined as candidate 3.",
      "Figure: candidate 3, with the best mean on the comparison set, is returned.",
    ],
  },
};
type Text = (typeof TEXT)["ja"];

const TONE = {
  neutral: "bg-stone-300 dark:bg-stone-500",
  feedback: "bg-[#d8bb83] dark:bg-[#c9aa6a]",
  comparison: "bg-[#8eaed0] dark:bg-[#7f9fc2]",
};
const FADE = "transition-[opacity,transform,background-color,border-color,box-shadow] duration-500 motion-reduce:transition-none";
const RING = "ring-2 ring-accent ring-offset-1 ring-offset-background";

/** GEPA's candidate filter: best on at least one example, and not dominated by another candidate. */
export function paretoFrontier(candidates: { key: string; solves: number[] }[]): Set<string> {
  const best = Array.from({ length: candidates[0]?.solves.length ?? 0 }, (_, j) => Math.max(...candidates.map((c) => c.solves[j])));
  const winners = candidates.filter((c) => c.solves.some((v, j) => v === best[j]));
  const dominates = (b: { solves: number[] }, a: { solves: number[] }) =>
    b.solves.every((v, j) => v >= a.solves[j]) && b.solves.some((v, j) => v > a.solves[j]);
  return new Set(winners.filter((a) => !winners.some((b) => b !== a && dominates(b, a))).map((c) => c.key));
}

function Square({ tone, ring = false, small = false }: { tone: string; ring?: boolean; small?: boolean }) {
  return (
    <span
      aria-hidden
      className={`inline-block shrink-0 rounded-[3px] ${small ? "h-2.5 w-2.5 lg:h-3 lg:w-3" : "h-4 w-4 sm:h-[18px] sm:w-[18px] lg:h-5 lg:w-5"} ${tone} ${ring ? RING : ""} ${FADE}`}
    />
  );
}

function Mark({ solved, ring = false }: { solved: boolean | null; ring?: boolean }) {
  const look =
    solved === null
      ? "border-dashed border-border"
      : solved
        ? "border-[#5f9672] bg-[#97bfa3] dark:border-[#86ad93] dark:bg-[#86ad93]"
        : "border-muted-foreground/60";
  return <span aria-hidden className={`inline-block h-3 w-3 shrink-0 rounded-full border lg:h-3.5 lg:w-3.5 ${look} ${ring ? RING : ""} ${FADE}`} />;
}

function Tag({ children, tone }: { children: ReactNode; tone: "accent" | "muted" | "outline" }) {
  const look =
    tone === "accent"
      ? "bg-accent text-accent-foreground"
      : tone === "outline"
        ? "border border-accent/70 text-accent"
        : "bg-muted text-muted-foreground";
  return <span className={`rounded px-1 text-[10px] font-medium leading-4 ${look}`}>{children}</span>;
}

function DataPanel({ t, s }: { t: Text; s: number }) {
  const split = s >= at("split");
  const batch = s >= at("minibatch") && s <= at("accept");
  const comparing = s === at("baseline") || s === at("accept");
  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <p className="text-[11px] font-medium text-foreground sm:text-xs lg:text-[13px]">{split ? t.training : t.dataset}</p>
        <span className="flex gap-3 text-[10px] text-muted-foreground lg:text-xs">
          <span className="inline-flex items-center gap-1">
            <Mark solved />
            {t.solved}
          </span>
          <span className="inline-flex items-center gap-1">
            <Mark solved={false} />
            {t.unsolved}
          </span>
        </span>
      </div>
      <div className="mt-1.5 flex items-start">
        <div className="flex flex-col gap-1">
          <div className="flex gap-1">
            {Array.from({ length: FEEDBACK }, (_, i) => (
              <Square key={i} tone={split ? TONE.feedback : TONE.neutral} ring={batch && BATCH.includes(i)} />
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
              <Square key={i} tone={split ? TONE.comparison : TONE.neutral} ring={comparing} />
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
            <span className="w-[4.5rem] shrink-0 text-[11px] sm:text-xs">{t.names[key]}</span>
            <span className="flex gap-[2px]">
              {Array.from({ length: FEEDBACK + COMPARISON }, (_, i) => (
                <span
                  key={i}
                  aria-hidden
                  className={`inline-block h-2.5 w-[7px] rounded-[2px] ${TONE.neutral} ${FADE} ${shown ? "opacity-100" : "opacity-0"}`}
                  style={{ transitionDelay: shown ? `${row * 180 + i * 12}ms` : "0ms" }}
                />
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

function PoolPanel({ t, s }: { t: Text; s: number }) {
  const pool = POOL.filter((c) => c.from <= s);
  const ranked = s >= at("frontier");
  const front = paretoFrontier(pool);
  const best = Array.from({ length: COMPARISON }, (_, j) => Math.max(0, ...pool.map((c) => c.solves[j])));
  const showBest = s === at("frontier") || s === at("accept");
  const top = s === at("best") ? pool.reduce((a, b) => (b.solves.reduce((x, y) => x + y) > a.solves.reduce((x, y) => x + y) ? b : a)) : null;
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-medium sm:text-xs lg:text-[13px]">{t.pool}</p>
      <div className="mt-1.5 flex gap-1 pl-2">
        {Array.from({ length: COMPARISON }, (_, j) => (
          <span key={j} className="flex w-3 flex-col items-center lg:w-3.5">
            <Square tone={TONE.comparison} small />
          </span>
        ))}
      </div>
      <p
        className={`mt-1 text-[10px] text-muted-foreground ${FADE} ${
          s === at("frontier") || pool.length === 0 ? "opacity-100" : "opacity-0"
        }`}
      >
        {pool.length === 0 ? t.empty : t.later}
      </p>
      <ul className="mt-1 space-y-1">
        {POOL.map((c) => {
          const visible = c.from <= s;
          const inFront = ranked && front.has(c.key);
          const out = ranked && !front.has(c.key);
          const parent = c.key === "c2" && s >= at("frontier") && s <= at("compare");
          return (
            <li
              key={c.key}
              aria-hidden={!visible}
              className={`rounded-md border px-2 py-1 ${FADE} ${
                !visible ? "invisible -translate-y-1 opacity-0" : out ? "translate-y-0 opacity-45" : "translate-y-0 opacity-100"
              } ${inFront ? "border-accent/70" : "border-border"} ${top?.key === c.key ? "bg-accent/10" : ""}`}
            >
              <span className="flex flex-wrap items-center gap-1">
                <span className="text-[11px] font-medium sm:text-xs lg:text-[13px]">{t.names[c.key]}</span>
                {parent && <Tag tone="accent">{t.parentTag}</Tag>}
                {inFront && !parent && top?.key !== c.key && <Tag tone="outline">{t.frontierTag}</Tag>}
                {out && <Tag tone="muted">{t.outTag}</Tag>}
                {c.key === "c3" && s === at("accept") && <Tag tone="accent">{t.newTag}</Tag>}
                {top?.key === c.key && <Tag tone="accent">{t.bestTag}</Tag>}
              </span>
              <span className="mt-1 flex items-center gap-1">
                {c.solves.map((v, j) => (
                  <Mark key={j} solved={v === 1} ring={showBest && best[j] > 0 && v === best[j]} />
                ))}
                <span className="ml-1 text-[10.5px] tabular-nums text-muted-foreground lg:text-xs">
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

function Row({ label, active, children }: { label: ReactNode; active: boolean; children?: ReactNode }) {
  return (
    <div className={`rounded-md border px-2 py-1 ${FADE} ${active ? "border-border opacity-100" : "border-dashed border-border opacity-35"}`}>
      <span className="block text-[11px] font-medium leading-snug sm:text-xs lg:text-[13px]">{label}</span>
      {children}
    </div>
  );
}

function Arrow({ active }: { active: boolean }) {
  return (
    <span aria-hidden className={`mx-auto block h-3 w-px ${FADE} ${active ? "bg-muted-foreground" : "bg-border"}`} />
  );
}

function BatchResults({ results }: { results: number[] | null }) {
  return (
    <span className="mt-1 flex items-center gap-1">
      {BATCH.map((i, j) => (
        <span key={i} className="flex items-center gap-0.5">
          <Square tone={TONE.feedback} small />
          <Mark solved={results ? results[j] === 1 : null} />
        </span>
      ))}
      {results && (
        <span className="ml-1 text-[10.5px] tabular-nums text-muted-foreground lg:text-xs">
          {results.reduce((a, b) => a + b)}/{BATCH.length}
        </span>
      )}
    </span>
  );
}

function RoundPanel({ t, s }: { t: Text; s: number }) {
  const picked = s >= at("frontier");
  const tried = s >= at("minibatch");
  const reflected = s >= at("reflect");
  const compared = s >= at("compare");
  const accepted = s >= at("accept");
  const rejected = s === at("compare");
  const fullFor = s === at("baseline") ? "baseline" : accepted ? "child" : null;
  const fullMarks = fullFor === "baseline" ? POOL[0].solves : fullFor === "child" ? POOL[3].solves : null;
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-medium sm:text-xs lg:text-[13px]">{t.round}</p>
      <div className="mt-1.5">
        <Row label={t.parent} active={picked}>
          <BatchResults results={tried ? PARENT_BATCH : null} />
        </Row>
        <Arrow active={reflected} />
        <div
          className={`rounded-md px-2 py-1 ${FADE} ${
            s === at("reflect") ? "bg-accent/15" : reflected ? "bg-muted" : "bg-muted opacity-35"
          }`}
        >
          <span className="block text-[11px] font-semibold sm:text-xs lg:text-[13px]">{t.reflector}</span>
          <span className="block text-[10px] leading-snug text-muted-foreground sm:text-[10.5px] lg:text-xs">{t.reflectorSub}</span>
        </div>
        <Arrow active={reflected} />
        <div className={`${FADE} ${rejected ? "opacity-45" : ""}`}>
          <Row label={accepted ? t.childAccepted : t.child} active={reflected}>
            <BatchResults results={accepted ? CHILD_ACCEPTED : compared ? CHILD_REJECTED : null} />
          </Row>
        </div>
        <p
          className={`mt-1.5 rounded-md px-2 py-1 text-[10.5px] font-medium leading-snug sm:text-[11px] ${FADE} ${
            accepted ? "bg-accent text-accent-foreground" : compared ? "bg-muted text-foreground" : "text-muted-foreground opacity-35"
          }`}
        >
          {accepted ? t.gateYes : compared ? t.gateNo : t.gateIdle}
        </p>
        <div className="mt-1.5">
          <Row label={fullFor === "baseline" ? t.fullBaseline : fullFor === "child" ? t.fullChild : t.fullIdle} active={fullFor !== null}>
            <span className="mt-1 flex items-center gap-1">
              {Array.from({ length: COMPARISON }, (_, j) => (
                <Mark key={j} solved={fullMarks ? fullMarks[j] === 1 : null} />
              ))}
            </span>
          </Row>
        </div>
        <p
          className={`mt-1.5 text-[10.5px] font-medium leading-snug sm:text-[11px] ${FADE} ${
            s === at("best") ? "text-foreground opacity-100" : "opacity-0"
          }`}
        >
          {t.repeat}
        </p>
      </div>
    </div>
  );
}

function GepaFigure({ lang, step }: { lang: Lang; step: number }) {
  const t = TEXT[lang];
  return (
    <div role="img" aria-label={t.aria[step]} className="rounded-xl border border-border bg-background p-3 sm:p-4">
      <DataPanel t={t} s={step} />
      <div className="mt-2 grid border-t border-border pt-2 sm:mt-3 sm:pt-3">
        <ProblemView t={t} s={step} />
        <div
          className={`grid grid-cols-2 gap-3 [grid-area:1/1] sm:gap-5 ${FADE} ${
            step === at("problem") ? "pointer-events-none opacity-0" : "opacity-100"
          }`}
        >
          <PoolPanel t={t} s={step} />
          <RoundPanel t={t} s={step} />
        </div>
      </div>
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
