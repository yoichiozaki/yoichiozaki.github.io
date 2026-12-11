import { Fragment, type ReactNode } from "react";
import rawFigures from "@/data/agent-optimizer-anatomy-figures.json";
import { DiagramIcon, type DiagramIconName } from "./DiagramIcon";
import { TimelineReplay, type ReplaySegment } from "./TimelineReplay";

/**
 * Charts for the agent-optimizer-anatomy post, drawn with plain HTML/SVG and Tailwind.
 *
 * Every number comes from src/data/agent-optimizer-anatomy-figures.json, a copy of
 * data/derived/figures.json in https://github.com/yoichiozaki/agent-optimizer-anatomy
 * (`uv run python -m analysis.figures`). Regenerate it there; do not edit it by hand.
 *
 * Usage in MDX: <AgentOptimizerChart name="cost-breakdown" />
 */

type Lang = "ja" | "en";

type Span = { start: string; end: string; start_min: number; end_min: number };
type StateSpan = Span & { candidate: string; status: string };
type Batch = Span & { kind: string; round: number | null; candidate: string | null; accepted: boolean | null; rows: number };
type Coverage = {
  size: number;
  candidates: {
    candidate: string;
    round: number | null;
    screening: string[];
    screening_positions: number[];
    missing_positions: number[];
    evaluated: number;
  }[];
};
type StageCosts = { agent: number; evaluation: number; optimization: number; total: number };
type Repeats = { by_repeat: number[]; mean: number };
type Paired = { rows: number; base: Repeats; candidate: Repeats; difference: number; ci95: number[] };
type Timeline = { created: string; end_min: number; states: StateSpan[]; batches: Batch[] };
type Session = {
  kind: "parent" | "child" | "full";
  agent_version: string;
  requests: number;
  new_version: boolean;
  version_created: number;
  process_start: number;
  first_request: number;
  end: number;
};
type Tokens = { input: number; output: number };
type PerCall = Tokens & { calls: number; calls_assumed: boolean; cached_share?: number };
type Stage = "agent" | "evaluation" | "optimization";
type Figures = {
  run_a: {
    timeline: Timeline;
    coverage: Coverage;
    agent_runs: {
      formula: { baseline: number; candidates: number; total: number };
      estimate_api: { low: number; typical: number; ceiling: number };
      measured: { baseline: number; screening: number; candidates: number; total: number };
    };
    costs: {
      jpy_per_usd: number;
      formula: StageCosts;
      estimate_typical: StageCosts;
      estimate_ceiling: StageCosts;
      measured: { agent: number; task_adherence: number; criteria: number; optimization: number; total: number };
    };
    component_lengths: { component: string; baseline: number; rewrites: { round: number; chars: number }[] }[];
    canaries: { round: number; components: string[]; hits: Record<string, string[]> }[];
    startup: {
      processes: number;
      new_versions: number;
      new_version_to_process_s: number[];
      process_to_first_request_s: number[];
      batch_s: Record<string, { batches: number; mean: number }>;
    };
    round_sessions: { round: number; candidate: string; sessions: Session[] };
    row_scores: { avg_score: number; rows: { row: string; scores: Record<string, number>; composite: number }[] };
    screening_verdicts: {
      round: number;
      task_adherence: { parent: number; child: number };
      exact: { parent: number; child: number };
      accepted: boolean;
    }[];
    instruction_sections: { chars: number; baseline_chars: number; sections: { heading: string | null; chars: number }[] };
    tool_descriptions: {
      tools: {
        tool: string;
        baseline: { function: number; parameters: number };
        rewrites: { round: number; function: number; parameters: number }[];
      }[];
      schema_changed: boolean;
    };
    tokens_per_call: {
      assumed: Record<Stage, Tokens>;
      measured: Record<"agent" | "task_adherence" | "criteria" | "optimization", PerCall>;
      model_calls_per_run: { mean: number; min: number; max: number };
    };
  };
  run_b: { timeline: Timeline; coverage: Coverage };
  judge_agreement: {
    task_adherence: Record<"run_a" | "run_b", { agreement: number; rows: number }>;
    criteria: { field: string; agreement: number; rows: number }[];
  };
  holdout: Record<"run_a_validation" | "run_a_holdout" | "run_b_holdout", Paired>;
  cost_formula_example: {
    rows: number;
    candidates: number;
    evaluators: number;
    stages: Record<Stage, { calls: number; input_per_call: number; output_per_call: number }>;
  };
  baseline_errors: {
    sizes: Record<"train" | "validation" | "holdout", number>;
    accuracy: Record<"first" | "final", Record<"train" | "validation", { exact: number; runs: number }>>;
    runs: number;
    wrong_by_field: Record<"decision" | "violations" | "reimbursable_jpy" | "approver", number>;
    reimbursable_errors: Record<"arithmetic" | "off_by_1_to_3_yen" | "follows_own_violations", number>;
  };
  draft_versions: {
    runs: Record<"run_a" | "run_b", { start_min: number; end_min: number }>;
    versions: { version: string; draft: boolean; created_min: number }[];
    listing: { versions: number; drafts: number; active: number };
  };
};

const figures = rawFigures as unknown as Figures;

/* ── Formatting ─────────────────────────────────────────── */

function num(lang: Lang, value: number, digits = 0) {
  return new Intl.NumberFormat(lang === "ja" ? "ja-JP" : "en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}
const percent = (lang: Lang, value: number, digits = 1) => `${num(lang, value * 100, digits)}%`;
const yen = (lang: Lang, value: number) => (lang === "ja" ? `${num(lang, value)} 円` : `¥${num(lang, value)}`);
const span = (lang: Lang, low: string, high: string) => (lang === "ja" ? `${low}〜${high}` : `${low}–${high}`);
const points = (lang: Lang, value: number) => `${value > 0 ? "+" : value < 0 ? "−" : ""}${num(lang, Math.abs(value) * 100, 1)}`;
const clock = (iso: string) => iso.slice(11, 19);
const pad = (position: number) => String(position).padStart(2, "0");
const candidateNumber = (name: string) => Number(name.split("_")[1]);
/** Position of `value` on a track from `min` to `max`, as a CSS percentage. */
const at = (value: number, max: number, min = 0) => `${((value - min) / (max - min)) * 100}%`;
const width = (from: number, to: number, max: number, min = 0) => `${((to - from) / (max - min)) * 100}%`;

/** Spans in time order, with the time before, between and after them filled, so that every moment of 0–end has a text. */
export function coverTimeline(spans: ReplaySegment[], end: number, fill: { before: string; gap: string; after: string }): ReplaySegment[] {
  const sorted = [...spans].sort((a, b) => a.from - b.from);
  const out: ReplaySegment[] = [];
  let cursor = 0;
  for (const span of sorted) {
    if (span.from > cursor) out.push({ from: cursor, to: span.from, text: out.length ? fill.gap : fill.before });
    out.push(span);
    cursor = Math.max(cursor, span.to);
  }
  if (cursor < end) out.push({ from: cursor, to: end, text: fill.after });
  return out;
}

/* ── Colors (dark text stays readable on every fill, in both themes) ── */

const FILL = {
  blue: "bg-[#8eaed0] dark:bg-[#7f9fc2]",
  sage: "bg-[#97bfa3] dark:bg-[#86ad93]",
  sand: "bg-[#d8bb83] dark:bg-[#c9aa6a]",
  coral: "bg-accent",
  stone: "bg-stone-300 dark:bg-stone-400",
} as const;

/* ── Frame, legend, and track parts ─────────────────────── */

type LegendItem = { label: string; swatch: ReactNode; icon?: DiagramIconName };

/**
 * A label with the icon for what it names in front of it (the meanings are in AgentOptimizerIconLegend),
 * drawn in the label's colour. The text keeps its baseline, so the label still lines up with text beside it.
 */
function Labelled({
  icon,
  small = false,
  className = "",
  children,
}: {
  icon?: DiagramIconName;
  small?: boolean;
  className?: string;
  children: ReactNode;
}) {
  if (!icon) return children;
  return (
    <span className={`inline-flex items-baseline ${small ? "gap-1" : "gap-1.5"} ${className}`}>
      <DiagramIcon name={icon} className={`self-center ${small ? "h-3 w-3" : "h-3.5 w-3.5"}`} />
      <span>{children}</span>
    </span>
  );
}

/** The icon in front of a small heading that may wrap; it stays on the first line. */
function HeadingIcon({ icon }: { icon: DiagramIconName }) {
  return <DiagramIcon name={icon} className="mt-0.5 h-3 w-3" />;
}

/**
 * A label with an icon in front, for the SVG charts. It is HTML in a foreignObject, so the icon sits
 * just before the text however wide the text is. `y` is the label's vertical centre.
 */
function SvgLabel({
  icon,
  x,
  y,
  width,
  align,
  className,
  children,
}: {
  icon: DiagramIconName;
  x: number;
  y: number;
  width: number;
  align: "middle" | "end";
  className: string;
  children: ReactNode;
}) {
  const height = 16;
  return (
    <foreignObject x={align === "end" ? x - width : x - width / 2} y={y - height / 2} width={width} height={height}>
      <div
        className={`flex h-full items-center gap-1 whitespace-nowrap text-[11px] leading-none ${
          align === "end" ? "justify-end" : "justify-center"
        } ${className}`}
      >
        <DiagramIcon name={icon} className="h-3 w-3" />
        <span>{children}</span>
      </div>
    </foreignObject>
  );
}

function Figure({
  caption,
  legend,
  note,
  children,
}: {
  caption: string;
  legend?: LegendItem[];
  note?: ReactNode;
  children: ReactNode;
}) {
  return (
    <figure className="not-prose my-8">
      <div className="rounded-xl border border-border bg-background px-4 py-4 sm:px-5">
        {legend && (
          <ul className="mb-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
            {legend.map((item) => (
              <li key={item.label} className="inline-flex items-center gap-1.5">
                {item.swatch}
                <Labelled icon={item.icon} small>
                  {item.label}
                </Labelled>
              </li>
            ))}
          </ul>
        )}
        {children}
        {note && <p className="mt-4 text-xs leading-relaxed text-muted-foreground">{note}</p>}
      </div>
      <figcaption className="mt-2 px-1 text-sm text-muted-foreground">{caption}</figcaption>
    </figure>
  );
}

const square = (color: string) => <span aria-hidden className={`inline-block h-3 w-3 shrink-0 rounded-[3px] ${color}`} />;
const disc = (color: string) => <span aria-hidden className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${color}`} />;

function Gridlines({ ticks, max, min = 0 }: { ticks: number[]; max: number; min?: number }) {
  return (
    <>
      {ticks.map((tick) => (
        <span
          key={tick}
          aria-hidden
          className={`absolute inset-y-0 w-px ${tick === 0 && min < 0 ? "bg-muted-foreground" : "bg-border"}`}
          style={{ left: at(tick, max, min) }}
        />
      ))}
    </>
  );
}

function Axis({
  ticks,
  max,
  min = 0,
  format,
}: {
  ticks: number[];
  max: number;
  min?: number;
  format: (tick: number) => string;
}) {
  return (
    <div aria-hidden className="relative h-4 text-[11px] leading-none tabular-nums text-muted-foreground">
      {ticks.map((tick, index) => (
        <span
          key={tick}
          className={`absolute top-1 whitespace-nowrap ${
            index === 0 && min === 0 ? "" : index === ticks.length - 1 && tick === max ? "-translate-x-full" : "-translate-x-1/2"
          }`}
          style={{ left: at(tick, max, min) }}
        >
          {format(tick)}
        </span>
      ))}
    </div>
  );
}

/** Label column + track column on wide screens; label above track on narrow ones. */
function Rows({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <div
      className={`space-y-3 sm:grid sm:items-center sm:gap-x-4 sm:gap-y-3 sm:space-y-0 ${
        wide ? "sm:grid-cols-[11rem_minmax(0,1fr)]" : "sm:grid-cols-[9.5rem_minmax(0,1fr)]"
      }`}
    >
      {children}
    </div>
  );
}

function Row({
  label,
  sub,
  icon,
  children,
}: {
  label: ReactNode;
  sub?: ReactNode;
  icon?: DiagramIconName;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5 sm:contents sm:space-y-0">
      <div className="text-sm leading-snug text-foreground">
        {/* The icon may push a label a few pixels past its column; it stays on one line in the column gap. */}
        <Labelled icon={icon} className="sm:whitespace-nowrap">
          {label}
        </Labelled>
        {sub && <span className="block text-xs leading-snug text-muted-foreground">{sub}</span>}
      </div>
      {children}
    </div>
  );
}

function AxisRow({ inset, ...props }: { ticks: number[]; max: number; min?: number; format: (tick: number) => string; inset?: string }) {
  return (
    <div className="sm:contents">
      <div aria-hidden className="hidden sm:block" />
      {inset ? (
        <div className="grid items-center gap-x-2" style={{ gridTemplateColumns: `${inset} minmax(0, 1fr)` }}>
          <span aria-hidden />
          <Axis {...props} />
        </div>
      ) : (
        <Axis {...props} />
      )}
    </div>
  );
}

function GroupHeading({ icon, children }: { icon?: DiagramIconName; children: ReactNode }) {
  if (!icon) return <p className="pt-1 text-xs font-medium text-muted-foreground sm:col-span-2">{children}</p>;
  return (
    <p className="flex items-start gap-1 pt-1 text-xs font-medium text-muted-foreground sm:col-span-2">
      <HeadingIcon icon={icon} />
      <span>{children}</span>
    </p>
  );
}

type Segment = { key: string; value: number; color: string; text: string; tip: string };

/** A bar's value just past its end, or inside the bar when the bar nearly fills the track. */
function EndLabel({ value, max, children }: { value: number; max: number; children: ReactNode }) {
  const inside = value / max > 0.8;
  return (
    <span
      className={`absolute top-1/2 -translate-y-1/2 whitespace-nowrap text-[11px] tabular-nums ${
        inside ? "-translate-x-full pr-1.5 font-medium text-stone-950" : "pl-1.5 text-foreground"
      }`}
      style={{ left: at(value, max) }}
    >
      {children}
    </span>
  );
}

function StackedBar({ segments, max, ticks, total }: { segments: Segment[]; max: number; ticks: number[]; total: string }) {
  const sum = segments.reduce((acc, segment) => acc + segment.value, 0);
  return (
    <div className="relative h-7">
      <Gridlines ticks={ticks} max={max} />
      <div className="absolute inset-y-0 left-0 flex overflow-hidden rounded-[4px]" style={{ width: at(sum, max) }}>
        {segments.map((segment) => (
          <span
            key={segment.key}
            title={segment.tip}
            className={`flex h-full items-center justify-center border-r-2 border-background text-xs font-medium tabular-nums text-stone-950 last:border-r-0 ${segment.color}`}
            style={{ width: `${(segment.value / sum) * 100}%` }}
          >
            {segment.value / max >= 0.05 ? segment.text : null}
          </span>
        ))}
      </div>
      <span
        className="absolute top-1/2 -translate-y-1/2 whitespace-nowrap pl-2 text-sm font-semibold tabular-nums text-foreground"
        style={{ left: at(sum, max) }}
      >
        {total}
      </span>
    </div>
  );
}

/* ── 4.1 Run A timeline ─────────────────────────────────── */

function RunTimeline({ lang, run }: { lang: Lang; run: "run_a" | "run_b" }) {
  const { created, end_min: endMin, states, batches } = figures[run].timeline;
  const ja = lang === "ja";
  const name = run === "run_a" ? "Run A" : "Run B";
  const W = 680;
  const H = 176;
  const X0 = 132;
  const X1 = 668;
  const T = Math.ceil(endMin);
  const x = (minute: number) => X0 + (minute / T) * (X1 - X0);
  // The gap above the parent lane leaves the "one round" bracket a line of its own, below the full-evaluation labels.
  const lane = { full: 26, parent: 88, child: 114 };
  const BAR = 14;
  const bandTop = 18;
  const bandBottom = 150;
  const minutes = (s: Span) => num(lang, s.end_min - s.start_min, 1);
  const during = (s: Span) => `${clock(s.start)}–${clock(s.end)} UTC`;

  const bandLabel = (state: StateSpan) => {
    if (state.status === "evaluating") return ja ? "評価" : "Eval";
    if (x(state.end_min) - x(state.start_min) < 130) return null;
    const n = candidateNumber(state.candidate);
    return ja ? `候補 ${n} を生成中` : `Generating candidate ${n}`;
  };
  const stateTitle = (state: StateSpan) => {
    const who =
      state.candidate === "baseline"
        ? ja
          ? "ベースライン"
          : "the baseline"
        : ja
          ? `候補 ${candidateNumber(state.candidate)}`
          : `candidate ${candidateNumber(state.candidate)}`;
    const what = state.status === "evaluating" ? (ja ? "を評価中" : "evaluating ") : ja ? "を生成中" : "generating ";
    return ja
      ? `${who}${what}：${during(state)}（${minutes(state)} 分）`
      : `API: ${what}${who}, ${during(state)} (${minutes(state)} min)`;
  };
  const fullLabel = (batch: Batch) =>
    batch.candidate === "baseline"
      ? ja
        ? "ベースライン"
        : "Baseline"
      : ja
        ? `候補 ${candidateNumber(batch.candidate ?? "")}`
        : `Candidate ${candidateNumber(batch.candidate ?? "")}`;
  const batchTitle = (batch: Batch) => {
    const rows = ja ? `${batch.rows} 件` : `${batch.rows} rows`;
    if (batch.kind === "full") return `${fullLabel(batch)}${ja ? "の全件評価" : ": full evaluation"}, ${rows}, ${during(batch)}`;
    const who = batch.kind === "parent" ? (ja ? "親" : "parent") : ja ? "子" : "child";
    const verdict =
      batch.kind === "child"
        ? batch.accepted
          ? ja
            ? `、受理 → 候補 ${candidateNumber(batch.candidate ?? "")}`
            : `, accepted as candidate ${candidateNumber(batch.candidate ?? "")}`
          : ja
            ? "、不採用"
            : ", rejected"
        : "";
    return ja
      ? `ラウンド ${batch.round} の${who}：${rows}、${during(batch)}${verdict}`
      : `Round ${batch.round} ${who}: ${rows}, ${during(batch)}${verdict}`;
  };

  const full = batches.filter((b) => b.kind === "full");
  const parents = batches.filter((b) => b.kind === "parent");
  const childBatches = batches.filter((b) => b.kind === "child");
  const firstParent = parents.find((b) => b.round === 1);
  const firstChild = childBatches.find((b) => b.round === 1);
  const mid = (b: Span) => x((b.start_min + b.end_min) / 2);
  const lastLabelled = Math.floor(T / 10) * 10;
  const acceptedRounds = childBatches.filter((b) => b.accepted).map((b) => b.round);
  const fullRows = full.map((b) => b.rows);

  // What the API showed and what the agent received at each moment, for the replay under the chart.
  const apiText = (state: StateSpan) => {
    const n = candidateNumber(state.candidate);
    if (state.status !== "evaluating") return ja ? `候補 ${n} を生成中` : `Generating candidate ${n}`;
    if (state.candidate === "baseline") return ja ? "ベースラインを評価中" : "Evaluating the baseline";
    return ja ? `候補 ${n} を評価中` : `Evaluating candidate ${n}`;
  };
  const requestText = (batch: Batch) => {
    if (batch.kind === "full") {
      const who = fullLabel(batch);
      return ja ? `${who}${/\d$/.test(who) ? " " : ""}の全件評価：${batch.rows} 件を解く` : `${who}'s full evaluation: ${batch.rows} rows`;
    }
    if (batch.kind === "parent")
      return ja ? `ラウンド ${batch.round}：親が ${batch.rows} 件を解く` : `Round ${batch.round}: the parent solves ${batch.rows} rows`;
    const n = candidateNumber(batch.candidate ?? "");
    return ja
      ? `ラウンド ${batch.round}：子が ${batch.rows} 件を解く（このあと${batch.accepted ? `受理されて候補 ${n} に` : "不採用"}）`
      : `Round ${batch.round}: the child solves ${batch.rows} rows (later ${batch.accepted ? `accepted as candidate ${n}` : "rejected"})`;
  };
  const quiet = ja ? "リクエストなし" : "No requests";
  const lanes = [
    {
      label: ja ? "API から見える状態" : "What the API showed",
      icon: "api" as const,
      segments: coverTimeline(
        states.map((state) => ({ from: state.start_min, to: state.end_min, text: apiText(state) })),
        T,
        { before: ja ? "ジョブを作った直後" : "Job just created", gap: "—", after: ja ? "ジョブが終わった" : "Job finished" },
      ),
    },
    {
      label: ja ? "エージェントが受けたリクエスト" : "Requests the agent received",
      icon: "agent" as const,
      segments: coverTimeline(
        batches.map((batch) => ({ from: batch.start_min, to: batch.end_min, text: requestText(batch) })),
        T,
        { before: quiet, gap: quiet, after: quiet },
      ),
    },
  ];
  const byEnd = [...batches].sort((a, b) => a.end_min - b.end_min);
  const counter = {
    label: ja ? "応答を返したリクエスト" : "Requests answered",
    total: batches.reduce((sum, b) => sum + b.rows, 0),
    steps: byEnd.map((b, i) => ({ at: b.end_min, value: byEnd.slice(0, i + 1).reduce((sum, c) => sum + c.rows, 0) })),
  };
  const summary =
    run === "run_a"
      ? ja
        ? `Run A の ${num(lang, endMin, 1)} 分。ベースラインの全件評価のあと、候補 1 と候補 2 の生成中にはそれぞれ 4 ラウンド、候補 3 の生成中には 1 ラウンドの screening があり、受理されたラウンド 4・8・9 のあとにだけ全件評価が続く。`
        : `Run A's ${num(lang, endMin, 1)} minutes. After the baseline's full evaluation, four screening rounds ran while candidate 1 and candidate 2 were each "generating", and one while candidate 3 was. A full evaluation followed only the accepted rounds 4, 8, and 9.`
      : ja
        ? `Run B の ${num(lang, endMin, 1)} 分。ベースラインの全件評価（${fullRows[0]} 件）のあと、候補 1 の生成中に ${childBatches.length} ラウンドの screening があり、受理されたラウンド ${acceptedRounds.join("・")} のあとに全件評価（${fullRows[1]} 件）が続く。`
        : `Run B's ${num(lang, endMin, 1)} minutes. After the baseline's full evaluation (${fullRows[0]} rows), ${childBatches.length} screening rounds ran while candidate 1 was "generating", and a full evaluation (${fullRows[1]} rows) followed the accepted round ${acceptedRounds.join(", ")}.`;

  return (
    <Figure
      caption={
        ja
          ? `${name} の ${num(lang, Math.floor(endMin))} 分：API の状態とエージェントへのリクエスト`
          : `${name}'s ${num(lang, Math.floor(endMin))} minutes: API states and the agent's requests`
      }
      legend={[
        { label: ja ? "API：評価中" : "API: evaluating", icon: "api", swatch: square("bg-[#8eaed0]/30 dark:bg-[#7f9fc2]/30") },
        { label: ja ? "API：生成中" : "API: generating", icon: "api", swatch: square("bg-stone-400/20") },
        { label: ja ? "全件評価" : "Full evaluation", icon: "config", swatch: square(FILL.blue) },
        { label: ja ? "親が解いた 3 件" : "Parent, 3 rows", icon: "config", swatch: square(FILL.sage) },
        { label: ja ? "子が解いた 3 件（不採用）" : "Child, 3 rows (rejected)", icon: "config", swatch: square(FILL.stone) },
        { label: ja ? "子が解いた 3 件（受理）" : "Child, 3 rows (accepted)", icon: "config", swatch: square(FILL.coral) },
      ]}
      note={
        ja
          ? `横軸は、ジョブを作った時刻（${clock(created)} UTC）からの経過時間。帯の境目は、API を定期的に問い合わせて状態の変化が見えた時刻。棒は、エージェントの記録で、バッチの最初のリクエストを受けてから最後の応答を返すまで。`
          : `Minutes since the job was created (${clock(created)} UTC). Band edges are when polling the API first showed a state change. Bars run from the first request to the last response of each batch, as the agent logged them.`
      }
    >
      <TimelineReplay
        lang={lang}
        width={W}
        height={H}
        x0={X0}
        x1={X1}
        bottom={bandBottom + 4}
        end={T}
        unit="min"
        duration={run === "run_a" ? 16000 : 10000}
        minSpan={0.5}
        minWidth={600}
        lanes={lanes}
        counter={counter}
      >
        <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label={summary}>
          {states.map((state) => (
            <g key={`${state.candidate}-${state.status}`}>
              <rect
                x={x(state.start_min)}
                y={bandTop}
                width={x(state.end_min) - x(state.start_min)}
                height={bandBottom - bandTop}
                className={
                  state.status === "evaluating"
                    ? "fill-[#8eaed0] opacity-25 dark:fill-[#7f9fc2] dark:opacity-20"
                    : "fill-stone-400 opacity-15 dark:opacity-15"
                }
              >
                <title>{stateTitle(state)}</title>
              </rect>
              <line
                x1={x(state.start_min)}
                x2={x(state.start_min)}
                y1={bandTop}
                y2={bandBottom}
                className="stroke-border"
                strokeWidth={1}
              />
              {bandLabel(state) && (
                <text
                  x={(x(state.start_min) + x(state.end_min)) / 2}
                  y={12}
                  textAnchor="middle"
                  fontSize={11}
                  className="fill-muted-foreground"
                >
                  {bandLabel(state)}
                </text>
              )}
            </g>
          ))}

          {[
            { y: lane.full, text: ja ? "全件評価" : "Full evaluation" },
            { y: lane.parent, text: ja ? "screening：親" : "Screening: parent" },
            { y: lane.child, text: ja ? "screening：子" : "Screening: child" },
          ].map((row) => (
            <SvgLabel key={row.text} icon="agent" x={X0 - 8} y={row.y + BAR / 2} width={X0 - 8} align="end" className="text-foreground">
              {row.text}
            </SvgLabel>
          ))}
          <text x={X0 - 8} y={lane.child + BAR + 15} textAnchor="end" fontSize={10} className="fill-muted-foreground">
            {ja ? "ラウンド" : "Round"}
          </text>

          {parents.map((parent) => {
            const child = childBatches.find((c) => c.round === parent.round);
            return child ? (
              <line
                key={`link-${parent.round}`}
                x1={mid(parent)}
                y1={lane.parent + BAR}
                x2={mid(child)}
                y2={lane.child}
                className="stroke-muted-foreground"
                strokeOpacity={0.5}
                strokeWidth={1}
              />
            ) : null;
          })}

          {full.map((batch) => {
            const left = x(batch.start_min);
            const center = mid(batch);
            const anchorStart = center - 30 < X0;
            return (
              <g key={`full-${batch.start}`}>
                <rect x={left} y={lane.full} width={x(batch.end_min) - left} height={BAR} rx={2} className="fill-[#8eaed0] dark:fill-[#7f9fc2]">
                  <title>{batchTitle(batch)}</title>
                </rect>
                <text
                  x={anchorStart ? left : center}
                  y={lane.full + BAR + 13}
                  textAnchor={anchorStart ? "start" : "middle"}
                  fontSize={10.5}
                  className="fill-foreground"
                >
                  {fullLabel(batch)}
                </text>
                <text
                  x={anchorStart ? left : center}
                  y={lane.full + BAR + 25}
                  textAnchor={anchorStart ? "start" : "middle"}
                  fontSize={10}
                  className="fill-muted-foreground"
                >
                  {ja ? `${batch.rows} 件` : `${batch.rows} rows`}
                </text>
              </g>
            );
          })}

          {[...parents, ...childBatches].map((batch) => (
            <rect
              key={`${batch.kind}-${batch.round}`}
              x={x(batch.start_min)}
              y={batch.kind === "parent" ? lane.parent : lane.child}
              width={Math.max(x(batch.end_min) - x(batch.start_min), 3)}
              height={BAR}
              rx={2}
              className={
                batch.kind === "parent"
                  ? "fill-[#97bfa3] dark:fill-[#86ad93]"
                  : batch.accepted
                    ? "fill-accent"
                    : "fill-stone-300 dark:fill-stone-400"
              }
            >
              <title>{batchTitle(batch)}</title>
            </rect>
          ))}

          {childBatches.map((child) => (
            <text
              key={`round-${child.round}`}
              x={mid(child)}
              y={lane.child + BAR + 15}
              textAnchor="middle"
              fontSize={10.5}
              fontWeight={child.accepted ? 700 : 400}
              className={child.accepted ? "fill-accent" : "fill-muted-foreground"}
            >
              {child.round}
            </text>
          ))}

          {firstParent && firstChild && (
            <g aria-hidden>
              <path
                d={`M ${x(firstParent.start_min)} ${lane.parent - 3} v -4 H ${x(firstChild.end_min)} v 4`}
                fill="none"
                className="stroke-foreground"
                strokeWidth={1}
              />
              <text
                x={(x(firstParent.start_min) + x(firstChild.end_min)) / 2}
                y={lane.parent - 10}
                textAnchor="middle"
                fontSize={10}
                className="fill-foreground"
              >
                {ja ? "1 ラウンド" : "one round"}
              </text>
            </g>
          )}

          <line x1={X0} x2={X1} y1={bandBottom + 4} y2={bandBottom + 4} className="stroke-muted-foreground" strokeWidth={1} />
          {Array.from({ length: Math.floor(T / 5) + 1 }, (_, i) => i * 5).map((minute) => (
            <g key={`tick-${minute}`}>
              <line
                x1={x(minute)}
                x2={x(minute)}
                y1={bandBottom + 4}
                y2={bandBottom + (minute % 10 === 0 ? 9 : 7)}
                className="stroke-muted-foreground"
                strokeWidth={1}
              />
              {minute % 10 === 0 && (
                <text x={x(minute)} y={bandBottom + 19} textAnchor="middle" fontSize={10} className="fill-muted-foreground">
                  {minute === lastLabelled ? (ja ? `${minute} 分` : `${minute} min`) : minute}
                </text>
              )}
            </g>
          ))}
        </svg>
      </TimelineReplay>
    </Figure>
  );
}

/* ── 3.2 Rows each full evaluation covered ──────────────── */

const POSITION_GRID: Record<number, string> = {
  25: "grid-cols-[repeat(25,minmax(0,1fr))]",
};
const COVERAGE_CELL = "flex h-5 items-center justify-center rounded-[3px] text-[11px] font-bold sm:h-6";
const SKIPPED_CELL = `${COVERAGE_CELL} border border-dashed border-stone-400 text-accent dark:border-stone-500`;

const coverageLabel = (lang: Lang, name: string) =>
  name === "baseline" ? (lang === "ja" ? "ベースライン" : "Baseline") : lang === "ja" ? `候補 ${candidateNumber(name)}` : `Candidate ${candidateNumber(name)}`;

function PositionHeader({ size }: { size: number }) {
  const grid = POSITION_GRID[size];
  if (!grid) throw new Error(`No grid layout for ${size} positions`);
  return (
    <div className={`grid ${grid} gap-0.5 text-center text-[9px] tabular-nums text-muted-foreground sm:gap-1 sm:text-[10px]`}>
      {Array.from({ length: size }, (_, i) => (
        <span key={i}>{pad(i + 1)}</span>
      ))}
    </div>
  );
}

/** Run A: screening on the training set, full evaluation on the validation set, with equal positions aligned. */
function SplitCoverage({ lang, coverage, trainSize }: { lang: Lang; coverage: Coverage; trainSize: number }) {
  const ja = lang === "ja";
  const grid = POSITION_GRID[trainSize];
  if (!grid) throw new Error(`No grid layout for ${trainSize} positions`);
  const positions = Array.from({ length: trainSize }, (_, i) => i + 1);
  return (
    <div>
      <p className="mb-2 flex items-start gap-1 text-xs font-medium text-muted-foreground">
        <HeadingIcon icon="optimizer" />
        <span>
          {ja
            ? `Run A：各候補の上の段が訓練用（${trainSize} 件）、下の段が検証用（${coverage.size} 件）`
            : `Run A: for each candidate, the upper track is the training set (${trainSize} rows) and the lower track the validation set (${coverage.size} rows)`}
        </span>
      </p>
      <div className="overflow-x-auto pb-1">
        <div className="min-w-[30rem] space-y-3 sm:min-w-[36rem]">
          <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-2">
            <span />
            <PositionHeader size={trainSize} />
          </div>
          {coverage.candidates.map((candidate) => {
            const screened = new Set(candidate.screening_positions);
            return (
              <div key={candidate.candidate} className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-x-2">
                <div className="row-span-3 self-center text-sm leading-tight text-foreground">
                  <Labelled icon="config">{coverageLabel(lang, candidate.candidate)}</Labelled>
                  <span className="mt-0.5 block text-[11px] leading-snug text-muted-foreground">
                    {candidate.round === null
                      ? ja
                        ? "screening なし"
                        : "no screening"
                      : ja
                        ? `ラウンド ${candidate.round} で受理`
                        : `accepted in round ${candidate.round}`}
                  </span>
                </div>
                <div className={`grid ${grid} gap-0.5 sm:gap-1`}>
                  {positions.map((position) => (
                    <span
                      key={position}
                      title={`${ja ? "訓練用" : "Training"} ${pad(position)}${screened.has(position) ? (ja ? "：screening で解いた" : ": solved in screening") : ""}`}
                      className={`${COVERAGE_CELL} ${screened.has(position) ? FILL.coral : "bg-muted"}`}
                    />
                  ))}
                </div>
                <div className={`grid ${grid} h-3 gap-0.5 sm:gap-1`}>
                  {positions.map((position) => (
                    <span key={position} className="flex justify-center">
                      {screened.has(position) && position <= coverage.size && (
                        <span aria-hidden className="h-full w-0.5 rounded-full bg-accent" />
                      )}
                    </span>
                  ))}
                </div>
                <div className={`grid ${grid} gap-0.5 sm:gap-1`}>
                  {positions.map((position) => {
                    if (position > coverage.size) return <span key={position} />;
                    const missing = candidate.missing_positions.includes(position);
                    return (
                      <span
                        key={position}
                        title={`${ja ? "検証用" : "Validation"} ${pad(position)}: ${
                          missing ? (ja ? "解かれなかった" : "not solved") : ja ? "全件評価で解いた" : "solved in the full evaluation"
                        }`}
                        className={missing ? SKIPPED_CELL : `${COVERAGE_CELL} ${FILL.blue}`}
                      >
                        {missing ? "×" : null}
                      </span>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** Run B: screening and full evaluation on the same training set. */
function SameSetCoverage({ lang, coverage }: { lang: Lang; coverage: Coverage }) {
  const ja = lang === "ja";
  const grid = POSITION_GRID[coverage.size];
  if (!grid) throw new Error(`No grid layout for ${coverage.size} positions`);
  const positions = Array.from({ length: coverage.size }, (_, i) => i + 1);
  return (
    <div>
      <p className="mb-2 flex items-start gap-1 text-xs font-medium text-muted-foreground">
        <HeadingIcon icon="optimizer" />
        <span>
          {ja
            ? `Run B：screening も全件評価も訓練用の ${coverage.size} 件`
            : `Run B: screening and full evaluation both on the ${coverage.size} training rows`}
        </span>
      </p>
      <div className="overflow-x-auto pb-1">
        <div className="min-w-[30rem] space-y-2 sm:min-w-[36rem]">
          <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-2">
            <span />
            <PositionHeader size={coverage.size} />
          </div>
          {coverage.candidates.map((candidate) => (
            <div key={candidate.candidate} className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-x-2">
              <div className="text-sm leading-tight text-foreground">
                <Labelled icon="config">{coverageLabel(lang, candidate.candidate)}</Labelled>
                {candidate.round !== null && (
                  <span className="mt-0.5 block text-[11px] leading-snug text-muted-foreground">
                    {ja ? `ラウンド ${candidate.round} で受理` : `accepted in round ${candidate.round}`}
                  </span>
                )}
              </div>
              <div className={`grid ${grid} gap-0.5 sm:gap-1`}>
                {positions.map((position) => {
                  const missing = candidate.missing_positions.includes(position);
                  const screened = candidate.screening_positions.includes(position);
                  return (
                    <span
                      key={position}
                      title={`${pad(position)}: ${missing ? (ja ? "解かれなかった" : "not solved") : ja ? "全件評価で解いた" : "solved in the full evaluation"}`}
                      className={`${missing ? SKIPPED_CELL : `${COVERAGE_CELL} ${FILL.blue}`} ${
                        screened ? "ring-2 ring-accent ring-offset-1 ring-offset-background" : ""
                      }`}
                    >
                      {missing ? "×" : null}
                    </span>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function RowCoverage({ lang }: { lang: Lang }) {
  const ja = lang === "ja";
  return (
    <Figure
      caption={ja ? "全件評価で解かれた事例と、screening で解いた事例の番号" : "Rows solved in each full evaluation, and the positions solved in screening"}
      legend={[
        { label: ja ? "screening で解いた事例" : "Solved in screening", icon: "example", swatch: square(FILL.coral) },
        { label: ja ? "全件評価で解いた事例" : "Solved in the full evaluation", icon: "example", swatch: square(FILL.blue) },
        {
          label: ja ? "全件評価で解かれなかった事例" : "Not solved in the full evaluation",
          icon: "example",
          swatch: <span aria-hidden className="inline-block h-3 w-3 shrink-0 rounded-[3px] border border-dashed border-stone-400" />,
        },
        {
          label: ja ? "同じ番号" : "Same position",
          swatch: <span aria-hidden className="inline-block h-3 w-0.5 shrink-0 rounded-full bg-accent" />,
        },
      ]}
      note={
        ja
          ? "列の番号は、データセットの中での順番（事例の名前の番号と同じ）。Run A では、訓練用と検証用の同じ番号を縦にそろえた。screening で解いた番号の真下にある検証用の事例が、全件評価で解かれていない。検証用には 13 番より後の事例がない。Run B では、screening で解いた事例（オレンジの枠）がそのまま外れた。"
          : "Column numbers are positions in the dataset (the same as the numbers in the row names). For run A, equal positions in the training and validation sets are aligned. The validation rows directly below the positions solved in screening were not solved in the full evaluation. The validation set has nothing past position 12. In run B, the rows solved in screening (orange outline) were the ones left out."
      }
    >
      <div className="space-y-6">
        <SplitCoverage lang={lang} coverage={figures.run_a.coverage} trainSize={figures.baseline_errors.sizes.train} />
        <SameSetCoverage lang={lang} coverage={figures.run_b.coverage} />
      </div>
    </Figure>
  );
}

/* ── 4.3 Agent runs ─────────────────────────────────────── */

function AgentRuns({ lang }: { lang: Lang }) {
  const ja = lang === "ja";
  const { formula, estimate_api: estimate, measured } = figures.run_a.agent_runs;
  const max = 220;
  const ticks = [0, 50, 100, 150, 200];
  const runs = (value: number) => (ja ? `${num(lang, value)} 回` : num(lang, value));
  const names = {
    baseline: ja ? "ベースラインの全件評価" : "Baseline full evaluation",
    screening: ja ? "screening（親と子が 3 件ずつ）" : "Screening (3 rows each for parent and child)",
    candidates: ja ? "候補の全件評価" : "Candidates' full evaluations",
  };
  const segment = (key: keyof typeof names, value: number, color: string): Segment => ({
    key,
    value,
    color,
    text: num(lang, value),
    tip: `${names[key]}: ${runs(value)}`,
  });

  return (
    <Figure
      caption={ja ? "エージェントの実行回数（Run A）" : "Agent runs in run A"}
      legend={[
        { label: names.baseline, icon: "config", swatch: square(FILL.blue) },
        { label: names.screening, icon: "config", swatch: square(FILL.coral) },
        { label: names.candidates, icon: "config", swatch: square(FILL.sage) },
        {
          label: ja ? "見積もり API の幅と典型値" : "Estimation API range and typical value",
          icon: "api",
          swatch: <span aria-hidden className="inline-block h-1.5 w-4 shrink-0 rounded-full bg-stone-400 dark:bg-stone-500" />,
        },
      ]}
    >
      <Rows>
        <Row icon="calc" label={ja ? "費用のページの式" : "Cost page formula"} sub={ja ? "(1 + 候補数) × 件数" : "(1 + candidates) × rows"}>
          <StackedBar
            max={max}
            ticks={ticks}
            total={runs(formula.total)}
            segments={[segment("baseline", formula.baseline, FILL.blue), segment("candidates", formula.candidates, FILL.sage)]}
          />
        </Row>
        <Row
          icon="api"
          label={ja ? "見積もり API" : "Estimation API"}
          sub={
            ja
              ? `下限 ${num(lang, estimate.low)}・典型 ${num(lang, estimate.typical)}・上限 ${num(lang, estimate.ceiling)}`
              : `low ${num(lang, estimate.low)}, typical ${num(lang, estimate.typical)}, ceiling ${num(lang, estimate.ceiling)}`
          }
        >
          <div className="relative h-7">
            <Gridlines ticks={ticks} max={max} />
            <span
              aria-hidden
              className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-stone-400 dark:bg-stone-500"
              style={{ left: at(estimate.low, max), width: width(estimate.low, estimate.ceiling, max) }}
            />
            <span
              title={ja ? `典型 ${num(lang, estimate.typical)} 回` : `typical ${num(lang, estimate.typical)}`}
              className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background bg-stone-700 dark:bg-stone-200"
              style={{ left: at(estimate.typical, max) }}
            />
          </div>
        </Row>
        <Row icon="records" label={ja ? "実測" : "Measured"} sub={ja ? "エージェントが受けたリクエスト" : "Requests the agent received"}>
          <StackedBar
            max={max}
            ticks={ticks}
            total={runs(measured.total)}
            segments={[
              segment("baseline", measured.baseline, FILL.blue),
              segment("screening", measured.screening, FILL.coral),
              segment("candidates", measured.candidates, FILL.sage),
            ]}
          />
        </Row>
        <AxisRow ticks={ticks} max={max} format={(tick) => num(lang, tick)} />
      </Rows>
    </Figure>
  );
}

/* ── 6.2 Judge agreement ────────────────────────────────── */

function JudgeAgreement({ lang }: { lang: Lang }) {
  const ja = lang === "ja";
  const { task_adherence: adherence, criteria } = figures.judge_agreement;
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const fields: Record<string, string> = ja
    ? { decision: "判定", violations: "違反明細", reimbursable: "精算可能額", approver: "承認者" }
    : { decision: "Decision", violations: "Violating lines", reimbursable: "Reimbursable amount", approver: "Approver" };
  const bar = (value: number, color: string) => (
    <div className="relative h-6">
      <Gridlines ticks={ticks} max={1} />
      <span
        className={`absolute inset-y-0 left-0 flex items-center justify-end rounded-[4px] pr-2 text-xs font-medium tabular-nums text-stone-950 ${color}`}
        style={{ width: at(value, 1) }}
      >
        {percent(lang, value)}
      </span>
    </div>
  );

  return (
    <Figure
      caption={ja ? "採点役の判定と手元の採点の一致率" : "How often the judge agreed with my scoring"}
      legend={[
        { label: "task_adherence", icon: "judge", swatch: square(FILL.stone) },
        { label: ja ? "事例ごとの基準" : "Row criteria", icon: "criteria", swatch: square(FILL.sage) },
      ]}
    >
      <Rows wide>
        <GroupHeading icon="judge">
          {ja ? "task_adherence の合否と、4 項目すべての正誤" : "task_adherence pass/fail vs. all four fields correct"}
        </GroupHeading>
        {(["run_a", "run_b"] as const).map((run) => (
          <Row
            key={run}
            icon="optimizer"
            label={
              ja
                ? `Run ${run === "run_a" ? "A" : "B"}（${adherence[run].rows} 件）`
                : `Run ${run === "run_a" ? "A" : "B"} (${adherence[run].rows} rows)`
            }
          >
            {bar(adherence[run].agreement, FILL.stone)}
          </Row>
        ))}
        <GroupHeading icon="criteria">
          {ja
            ? `事例ごとの基準と、対応する項目の正誤（Run A の全件評価 ${criteria[0].rows} 件）`
            : `Row criteria vs. the field each one checks (${criteria[0].rows} rows of run A's full evaluations)`}
        </GroupHeading>
        {criteria.map((criterion) => (
          <Row key={criterion.field} icon="criteria" label={fields[criterion.field]}>
            {bar(criterion.agreement, FILL.sage)}
          </Row>
        ))}
        <AxisRow ticks={ticks} max={1} format={(tick) => percent(lang, tick, 0)} />
      </Rows>
    </Figure>
  );
}

/* ── 7.1 Component lengths ──────────────────────────────── */

function ComponentLengths({ lang }: { lang: Lang }) {
  const ja = lang === "ja";
  const max = 3500;
  const ticks = [0, 1000, 2000, 3000];
  const names: Record<string, string> = ja
    ? { instructions: "指示文", tools: "ツール 5 つの説明" }
    : { instructions: "Instructions", tools: "Five tool descriptions" };
  const name = (component: string) =>
    names[component] ?? (ja ? `スキル ${component.replace("skill:", "")}` : `Skill ${component.replace("skill:", "")}`);
  const icon = (component: string): DiagramIconName =>
    component === "instructions" ? "instructions" : component === "tools" ? "tool" : "skill";
  const chars = (value: number) => num(lang, value);

  return (
    <Figure
      caption={ja ? "書き換えの前後の長さ（Run A、文字数）" : "Length before and after rewriting (run A, characters)"}
      legend={[
        { label: ja ? "ベースライン" : "Baseline", icon: "config", swatch: square(FILL.stone) },
        { label: ja ? "書き換えた後（1 回ごと）" : "After rewriting (each round)", icon: "reflector", swatch: disc(FILL.coral) },
      ]}
      note={
        ja
          ? "ツールの説明にはパラメーターの説明を含む。スキルは本文の長さ。"
          : "Tool descriptions include parameter descriptions. Skills count the body only."
      }
    >
      <Rows wide>
        {figures.run_a.component_lengths.map((component) => {
          const values = component.rewrites.map((rewrite) => rewrite.chars);
          const low = Math.min(...values);
          const high = Math.max(...values);
          return (
            <Row
              key={component.component}
              icon={icon(component.component)}
              label={name(component.component)}
              sub={`${chars(component.baseline)} → ${span(lang, chars(low), chars(high))}${ja ? " 文字" : ""}`}
            >
              <div className="relative h-7">
                <Gridlines ticks={ticks} max={max} />
                <span
                  title={`${ja ? "ベースライン" : "Baseline"}: ${chars(component.baseline)}`}
                  className={`absolute top-1/2 h-3 -translate-y-1/2 rounded-r-[3px] ${FILL.stone}`}
                  style={{ left: 0, width: `max(3px, ${at(component.baseline, max)})` }}
                />
                <span
                  aria-hidden
                  className="absolute top-1/2 h-2 -translate-y-1/2 rounded-full bg-accent/30"
                  style={{ left: at(low, max), width: width(low, high, max) }}
                />
                {component.rewrites.map((rewrite) => (
                  <span
                    key={rewrite.round}
                    title={ja ? `ラウンド ${rewrite.round}：${chars(rewrite.chars)} 文字` : `Round ${rewrite.round}: ${chars(rewrite.chars)}`}
                    className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background bg-accent"
                    style={{ left: at(rewrite.chars, max) }}
                  />
                ))}
              </div>
            </Row>
          );
        })}
        <AxisRow ticks={ticks} max={max} format={(tick) => num(lang, tick)} />
      </Rows>
    </Figure>
  );
}

/* ── 8.2 Cost by role ───────────────────────────────────── */

function CostBreakdown({ lang }: { lang: Lang }) {
  const ja = lang === "ja";
  const costs = figures.run_a.costs;
  const max = 340;
  const ticks = [0, 100, 200, 300];
  const names = {
    agent: ja ? "エージェント" : "Agent",
    adherence: ja ? "採点（task_adherence）" : "Judge (task_adherence)",
    criteria: ja ? "採点（事例ごとの基準）" : "Judge (row criteria)",
    reflector: ja ? "反省" : "Reflector",
  };
  const segment = (key: keyof typeof names, value: number, color: string): Segment => ({
    key,
    value,
    color,
    text: num(lang, value),
    tip: `${names[key]}: ${yen(lang, value)}`,
  });
  const estimate = (stages: StageCosts) => [
    segment("agent", stages.agent, FILL.blue),
    segment("adherence", stages.evaluation, FILL.sage),
    segment("reflector", stages.optimization, FILL.sand),
  ];
  const { measured } = costs;

  return (
    <Figure
      caption={ja ? "Run A の費用：事前の見積もりと実測" : "Run A's cost: estimates and measured"}
      legend={[
        { label: names.agent, icon: "agent", swatch: square(FILL.blue) },
        { label: names.adherence, icon: "judge", swatch: square(FILL.sage) },
        { label: names.criteria, icon: "judge", swatch: square(FILL.coral) },
        { label: names.reflector, icon: "reflector", swatch: square(FILL.sand) },
      ]}
      note={
        ja
          ? `1 ドル = ${num(lang, costs.jpy_per_usd, 1)} 円。見積もりに含まれる採点は、指定した評価器（task_adherence）の呼び出しだけである。事例ごとの基準の採点は、どの見積もりにも入っていない。費用のページの試算では、反省を候補 1 つあたり 6 回とした。`
          : `1 dollar = JPY ${num(lang, costs.jpy_per_usd, 1)}. The estimates count judge calls for the specified evaluator (task_adherence) only; no estimate includes the row-criteria scoring. The cost page estimate assumes six reflection calls per candidate.`
      }
    >
      <Rows wide>
        <Row icon="calc" label={ja ? "費用のページの試算" : "Cost page estimate"}>
          <StackedBar max={max} ticks={ticks} total={yen(lang, costs.formula.total)} segments={estimate(costs.formula)} />
        </Row>
        <Row icon="api" label={ja ? "見積もり API（典型）" : "Estimation API (typical)"}>
          <StackedBar
            max={max}
            ticks={ticks}
            total={yen(lang, costs.estimate_typical.total)}
            segments={estimate(costs.estimate_typical)}
          />
        </Row>
        <Row icon="api" label={ja ? "見積もり API（上限）" : "Estimation API (ceiling)"}>
          <StackedBar
            max={max}
            ticks={ticks}
            total={yen(lang, costs.estimate_ceiling.total)}
            segments={estimate(costs.estimate_ceiling)}
          />
        </Row>
        <Row icon="records" label={ja ? "実測" : "Measured"} sub={ja ? "ジョブの結果のトークン数から" : "From the job's token usage"}>
          <StackedBar
            max={max}
            ticks={ticks}
            total={yen(lang, measured.total)}
            segments={[
              segment("agent", measured.agent, FILL.blue),
              segment("adherence", measured.task_adherence, FILL.sage),
              segment("criteria", measured.criteria, FILL.coral),
              segment("reflector", measured.optimization, FILL.sand),
            ]}
          />
        </Row>
        <AxisRow ticks={ticks} max={max} format={(tick) => (ja ? `${num(lang, tick)}${tick === 300 ? " 円" : ""}` : `¥${num(lang, tick)}`)} />
      </Rows>
    </Figure>
  );
}

/* ── 9 Holdout ──────────────────────────────────────────── */

function RepeatTrack({
  values,
  mean,
  color,
  solid,
  title,
}: {
  values: number[];
  mean: number;
  color: string;
  solid: string;
  title: string;
}) {
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const seen = new Map<number, number>();
  return (
    <div className="relative h-7" title={title}>
      <Gridlines ticks={ticks} max={1} />
      <span
        aria-hidden
        className={`absolute top-1/2 h-6 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full ${solid}`}
        style={{ left: at(mean, 1) }}
      />
      {values.map((value, index) => {
        const repeat = seen.get(value) ?? 0;
        seen.set(value, repeat + 1);
        return (
          <span
            key={index}
            aria-hidden
            className={`absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border border-background ${color}`}
            style={{ left: at(value, 1), top: `calc(50% + ${repeat * 7}px)` }}
          />
        );
      })}
    </div>
  );
}

function Holdout({ lang }: { lang: Lang }) {
  const ja = lang === "ja";
  const { run_a_validation: validation, run_a_holdout: holdoutA, run_b_holdout: holdoutB } = figures.holdout;
  const groups = [
    {
      key: "validation",
      title: ja ? "Run A・検証用（12 件 × 3 回）" : "Run A, validation (12 rows × 3)",
      sub: ja ? "Agent Optimizer が勝者を選ぶのに使った事例" : "the rows the optimizer used to pick the winner",
      short: ja ? "Run A・検証用" : "Run A, validation",
      data: validation,
      candidate: ja ? "候補 3" : "Candidate 3",
    },
    {
      key: "holdout-a",
      title: ja ? "Run A・ホールドアウト（25 件 × 3 回）" : "Run A, holdout (25 rows × 3)",
      sub: null,
      short: ja ? "Run A・ホールドアウト" : "Run A, holdout",
      data: holdoutA,
      candidate: ja ? "候補 3" : "Candidate 3",
    },
    {
      key: "holdout-b",
      title: ja ? "Run B・ホールドアウト（25 件 × 3 回）" : "Run B, holdout (25 rows × 3)",
      sub: null,
      short: ja ? "Run B・ホールドアウト" : "Run B, holdout",
      data: holdoutB,
      candidate: ja ? "勝った候補" : "Winner",
    },
  ];
  const repeats = (values: number[]) => values.map((value) => percent(lang, value)).join(ja ? "・" : ", ");
  const accuracyTicks = [0, 0.25, 0.5, 0.75, 1];
  const low = -0.2;
  const high = 0.4;
  const differenceTicks = [-0.2, -0.1, 0, 0.1, 0.2, 0.3, 0.4];
  const grid = "space-y-3 sm:grid sm:grid-cols-[10rem_minmax(0,1fr)_7.5rem] sm:items-center sm:gap-x-4 sm:gap-y-2.5 sm:space-y-0";

  return (
    <Figure
      caption={ja ? "3 回ずつ解かせた正解率と、差の 95% 区間" : "Accuracy over three runs, and the 95% interval of the difference"}
      legend={[
        { label: ja ? "ベースライン（1 回ごと）" : "Baseline (each run)", icon: "config", swatch: disc(FILL.stone) },
        { label: ja ? "候補（1 回ごと）" : "Candidate (each run)", icon: "config", swatch: disc(FILL.coral) },
        {
          label: ja ? "3 回の平均" : "Mean of the three runs",
          swatch: <span aria-hidden className="inline-block h-3.5 w-1 shrink-0 rounded-full bg-foreground" />,
        },
      ]}
      note={
        ja
          ? "正解は、判定・違反明細・精算可能額・承認者の 4 項目がすべて合っていること。差の区間は、事例ごとに 3 回の平均を取り、事例を単位にブートストラップした 95% 区間。"
          : "A run is correct when all four fields (decision, violating lines, reimbursable amount, approver) match. The interval of the difference averages each row's three runs and bootstraps over rows."
      }
    >
      <div className={grid}>
        {groups.map((group) => (
          <Fragment key={group.key}>
            <p className="flex items-start gap-1 pt-1 text-xs font-medium text-muted-foreground sm:col-span-3">
              <HeadingIcon icon="dataset" />
              <span>
                {group.title}
                {group.sub && <span className="font-normal">{ja ? `　${group.sub}` : ` — ${group.sub}`}</span>}
              </span>
            </p>
            {[
              { side: "base", label: ja ? "ベースライン" : "Baseline", values: group.data.base, color: FILL.stone, solid: "bg-stone-600 dark:bg-stone-300" },
              { side: "candidate", label: group.candidate, values: group.data.candidate, color: FILL.coral, solid: "bg-foreground" },
            ].map((row) => (
              <div key={row.side} className="space-y-1 sm:contents sm:space-y-0">
                <div className="flex items-baseline justify-between text-sm text-foreground sm:block">
                  <Labelled icon="config">{row.label}</Labelled>
                  <span className="text-sm font-semibold tabular-nums sm:hidden">{percent(lang, row.values.mean)}</span>
                </div>
                <RepeatTrack
                  values={row.values.by_repeat}
                  mean={row.values.mean}
                  color={row.color}
                  solid={row.solid}
                  title={`${row.label}: ${repeats(row.values.by_repeat)}`}
                />
                <span className="hidden text-sm font-semibold tabular-nums text-foreground sm:block">{percent(lang, row.values.mean)}</span>
              </div>
            ))}
          </Fragment>
        ))}
        <div className="sm:contents">
          <div aria-hidden className="hidden sm:block" />
          <Axis ticks={accuracyTicks} max={1} format={(tick) => percent(lang, tick, 0)} />
          <div aria-hidden className="hidden sm:block" />
        </div>

        <p className="flex items-start gap-1 pt-4 text-xs font-medium text-muted-foreground sm:col-span-3">
          <HeadingIcon icon="chart" />
          <span>{ja ? "差（候補 − ベースライン、ポイント）と 95% 区間" : "Difference (candidate − baseline, points) and its 95% interval"}</span>
        </p>
        {groups.map((group) => {
          const [lo, hi] = group.data.ci95;
          const text = ja
            ? `${points(lang, group.data.difference)}（${points(lang, lo)}〜${points(lang, hi)}）`
            : `${points(lang, group.data.difference)} (${points(lang, lo)} to ${points(lang, hi)})`;
          return (
            <div key={`diff-${group.key}`} className="space-y-1 sm:contents sm:space-y-0">
              <div className="flex items-baseline justify-between gap-3 text-sm text-foreground sm:block">
                <Labelled icon="dataset">{group.short}</Labelled>
                <span className="whitespace-nowrap text-xs tabular-nums text-muted-foreground sm:hidden">{text}</span>
              </div>
              <div className="relative h-7">
                <Gridlines ticks={differenceTicks} max={high} min={low} />
                <span
                  aria-hidden
                  className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-accent/45"
                  style={{ left: at(lo, high, low), width: width(lo, hi, high, low) }}
                />
                <span
                  aria-hidden
                  className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background bg-accent"
                  style={{ left: at(group.data.difference, high, low) }}
                />
              </div>
              <span className="hidden whitespace-nowrap text-xs tabular-nums text-muted-foreground sm:block">{text}</span>
            </div>
          );
        })}
        <div className="sm:contents">
          <div aria-hidden className="hidden sm:block" />
          <Axis ticks={differenceTicks} max={high} min={low} format={(tick) => points(lang, tick).replace(/\.0$/, "")} />
          <div aria-hidden className="hidden sm:block" />
        </div>
      </div>
    </Figure>
  );
}

/* ── 10 Markers in each child's configuration ───────────── */

function Canaries({ lang }: { lang: Lang }) {
  const ja = lang === "ja";
  const rounds = figures.run_a.canaries;
  const sources: { key: string; icon: DiagramIconName; label: string; sub: string }[] = [
    { key: "query", icon: "query", label: ja ? "依頼文" : "Query", sub: ja ? "受付番号 R-26xxxx" : "receipt number R-26xxxx" },
    {
      key: "tool_output",
      icon: "tool",
      label: ja ? "ツールの返り値" : "Tool output",
      sub: ja ? "規程の番号 E-13、注記 KX-0412" : "rule E-13, note KX-0412",
    },
    { key: "ground_truth", icon: "answerkey", label: ja ? "正解" : "Answer key", sub: ja ? "経費規程 第12条 など" : "article numbers (第12条)" },
    { key: "criteria", icon: "criteria", label: ja ? "採点の基準" : "Criteria", sub: ja ? "照合項目 CK-01 など" : "check items CK-01…" },
  ];
  const component = (name: string): { icon: DiagramIconName; text: string } =>
    name === "instructions"
      ? { icon: "instructions", text: ja ? "指示文" : "Instr." }
      : name === "tools"
        ? { icon: "tool", text: ja ? "ツール" : "Tools" }
        : { icon: "skill", text: ja ? "スキル" : "Skill" };
  const row = "grid grid-cols-1 gap-y-1 sm:grid-cols-[11rem_minmax(0,1fr)] sm:items-center sm:gap-x-2 sm:gap-y-0";
  const cells = "grid grid-cols-[repeat(9,minmax(0,1fr))] items-center gap-x-1";

  return (
    <Figure
      caption={ja ? "子の設定に現れた目印（Run A の 9 回の試行）" : "Markers found in each child's configuration (run A's nine attempts)"}
      legend={[
        { label: ja ? "現れた" : "Found", swatch: disc(FILL.coral) },
        { label: ja ? "現れなかった" : "Not found", swatch: <span aria-hidden className="inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-muted-foreground/50" /> },
      ]}
      note={
        ja
          ? "子の指示文・ツールの説明・スキルを、目印の置き場所ごとの文字列で検索した。ラウンドの番号の下の語は、そのラウンドで書き換えた部品。"
          : "Each child's instructions, tool descriptions, and skills were searched for the marker strings of each source. The word under each round number is the component that round rewrote."
      }
    >
      <div className="space-y-2">
        <div className={row}>
          <span className="text-xs text-muted-foreground">{ja ? "ラウンド" : "Round"}</span>
          <div className={cells}>
            {rounds.map((entry) => (
              <span key={entry.round} className="text-center text-xs leading-tight text-foreground">
                {entry.round}
                <span className="flex items-end justify-center text-[10px] text-muted-foreground">
                  {entry.components.map((name, index) => {
                    const { icon, text } = component(name);
                    return (
                      <Fragment key={`${name}-${index}`}>
                        {index > 0 && "+"}
                        <span className="flex flex-col items-center md:flex-row md:gap-0.5">
                          <DiagramIcon name={icon} className="my-0.5 h-3 w-3" />
                          {text}
                        </span>
                      </Fragment>
                    );
                  })}
                </span>
              </span>
            ))}
          </div>
        </div>
        {sources.map((source) => (
          <div key={source.key} className={row}>
            <div className="text-sm leading-tight text-foreground">
              <Labelled icon={source.icon}>{source.label}</Labelled>
              <span className="ml-2 text-[11px] leading-snug text-muted-foreground sm:ml-0 sm:block">{source.sub}</span>
            </div>
            <div className={cells}>
              {rounds.map((entry) => {
                const hits = entry.hits[source.key] ?? [];
                return (
                  <span
                    key={entry.round}
                    className="flex h-7 items-center justify-center"
                    title={hits.length ? hits.join(", ") : ja ? "なし" : "none"}
                  >
                    {hits.length ? (
                      <span className={`block h-4 w-4 rounded-full ${FILL.coral}`} />
                    ) : (
                      <span className="block h-1.5 w-1.5 rounded-full bg-muted-foreground/50" />
                    )}
                  </span>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </Figure>
  );
}

/* ── 1.5 The cost page's formula ────────────────────────── */

function CostFormula({ lang }: { lang: Lang }) {
  const ja = lang === "ja";
  const example = figures.cost_formula_example;
  const { agent, evaluation, optimization } = example.stages;
  const callMax = 160;
  const callTicks = [0, 40, 80, 120, 160];
  const tokenMax = 9000;
  const tokenTicks = [0, 2000, 4000, 6000, 8000];
  const calls = (value: number) => (ja ? `${num(lang, value)} 回` : num(lang, value));
  const roles: { key: string; icon: DiagramIconName; label: string; formula: string; stage: typeof agent }[] = [
    {
      key: "agent",
      icon: "agent",
      label: ja ? "エージェントの実行" : "Agent runs",
      formula: ja
        ? `(1 + 候補 ${example.candidates} つ) × ${example.rows} 件`
        : `(1 + ${example.candidates} candidates) × ${example.rows} rows`,
      stage: agent,
    },
    {
      key: "evaluation",
      icon: "judge",
      label: ja ? "採点" : "Judge calls",
      formula: ja
        ? `${num(lang, agent.calls)} 回 × 評価器 ${example.evaluators} つ`
        : `${num(lang, agent.calls)} runs × ${example.evaluators} evaluators`,
      stage: evaluation,
    },
    {
      key: "optimization",
      icon: "reflector",
      label: ja ? "反省" : "Reflection calls",
      formula: ja ? "アルゴリズムが決める（例の値）" : "Set by the algorithm (the example's value)",
      stage: optimization,
    },
  ];

  return (
    <Figure
      caption={
        ja
          ? `費用のページの見積もり式（候補 ${example.candidates} つ、データ ${example.rows} 件、評価器 ${example.evaluators} つの例）`
          : `The cost page's formula, for its example of ${example.candidates} candidates, ${example.rows} rows, and ${example.evaluators} evaluators`
      }
      legend={[
        { label: ja ? "入力トークン" : "Input tokens", swatch: square(FILL.stone) },
        { label: ja ? "出力トークン" : "Output tokens", swatch: square(FILL.sand) },
      ]}
      note={
        ja
          ? "数字はすべて費用のページの例と想定値。反省の回数には式がなく、例の値を示した。役割ごとのトークン数に、その役割のモデルの単価を掛けたものが費用になる。"
          : "All numbers are the cost page's example and assumptions. The page gives no formula for reflection calls; the bar shows its example. Each role's tokens times its model's price gives the cost."
      }
    >
      <Rows wide>
        <GroupHeading>{ja ? "呼び出しの回数" : "Calls"}</GroupHeading>
        {roles.map((role) => (
          <Row key={role.key} icon={role.icon} label={role.label} sub={role.formula}>
            <StackedBar
              max={callMax}
              ticks={callTicks}
              total={calls(role.stage.calls)}
              segments={[
                { key: "calls", value: role.stage.calls, color: FILL.blue, text: "", tip: `${role.label}: ${calls(role.stage.calls)}` },
              ]}
            />
          </Row>
        ))}
        <AxisRow ticks={callTicks} max={callMax} format={(tick) => num(lang, tick)} />
        <GroupHeading>{ja ? "1 回あたりのトークン（固定の想定値）" : "Tokens per call (fixed assumptions)"}</GroupHeading>
        {roles.map((role) => {
          const { input_per_call: input, output_per_call: output } = role.stage;
          return (
            <Row
              key={`${role.key}-tokens`}
              icon={role.icon}
              label={role.label}
              sub={ja ? `入力 ${num(lang, input)}・出力 ${num(lang, output)}` : `${num(lang, input)} in, ${num(lang, output)} out`}
            >
              <StackedBar
                max={tokenMax}
                ticks={tokenTicks}
                total={num(lang, input + output)}
                segments={[
                  { key: "input", value: input, color: FILL.stone, text: num(lang, input), tip: `${role.label}: ${ja ? "入力" : "input"} ${num(lang, input)}` },
                  { key: "output", value: output, color: FILL.sand, text: num(lang, output), tip: `${role.label}: ${ja ? "出力" : "output"} ${num(lang, output)}` },
                ]}
              />
            </Row>
          );
        })}
        <AxisRow ticks={tokenTicks} max={tokenMax} format={(tick) => num(lang, tick)} />
      </Rows>
    </Figure>
  );
}

/* ── 3.4 Data and the baseline's errors ─────────────────── */

function BaselineErrors({ lang }: { lang: Lang }) {
  const ja = lang === "ja";
  const { sizes, accuracy, wrong_by_field: wrong, reimbursable_errors: reasons, runs } = figures.baseline_errors;
  const total = sizes.train + sizes.validation + sizes.holdout;
  const splits = [
    { key: "train", label: ja ? "訓練用" : "Training", value: sizes.train, color: FILL.blue },
    { key: "validation", label: ja ? "検証用" : "Validation", value: sizes.validation, color: FILL.sage },
    { key: "holdout", label: ja ? "ホールドアウト" : "Holdout", value: sizes.holdout, color: FILL.stone },
  ];
  const rateTicks = [0, 0.25, 0.5, 0.75, 1];
  const rates = (["train", "validation"] as const).map((split) => ({
    split,
    label: splits.find((s) => s.key === split)?.label ?? split,
    first: accuracy.first[split].exact,
    final: accuracy.final[split].exact,
    repeats: accuracy.final[split].runs / sizes[split],
  }));
  const reasonMax = 25;
  const reasonTicks = [0, 5, 10, 15, 20, 25];
  const reasonRows = [
    {
      key: "arithmetic",
      label: ja ? "計算違い" : "Arithmetic",
      sub: ja ? "残した明細を足しても、答えた額にならない" : "The lines it kept don't add up to its amount",
      value: reasons.arithmetic,
    },
    {
      key: "off",
      label: ja ? "1〜3 円のずれ" : "Off by 1–3 yen",
      sub: ja ? "換算や 1 人あたりの金額の端数" : "Rounding of a converted or per-person amount",
      value: reasons.off_by_1_to_3_yen,
    },
    {
      key: "judgment",
      label: ja ? "違反の判断の誤り" : "Wrong violation calls",
      sub: ja ? "誤った判断どおりに足した額" : "The sum of the lines it wrongly kept or rejected",
      value: reasons.follows_own_violations,
    },
  ];
  const times = (value: number) => (ja ? `${num(lang, value)} 回` : num(lang, value));

  return (
    <Figure
      caption={
        ja
          ? "データの件数、ベースラインの正解率、精算可能額の誤りの内訳"
          : "The data, the baseline's exact-match rate, and why its amounts were wrong"
      }
      legend={[
        { label: ja ? "最初の版のデータ" : "First version of the data", icon: "dataset", swatch: disc("bg-stone-400 dark:bg-stone-500") },
        { label: ja ? "境目の明細を足した後" : "After adding boundary lines", icon: "dataset", swatch: disc(FILL.coral) },
      ]}
      note={
        ja
          ? `正解は 4 項目すべての一致。手元で temperature 0 で解かせた値で、足した後は訓練用が ${num(lang, rates[0].repeats)} 回、検証用が ${num(lang, rates[1].repeats)} 回の平均。足した後の ${runs} 回のうち、ほかの項目の誤りは違反明細 ${wrong.violations} 回、承認者 ${wrong.approver} 回、判定 ${wrong.decision} 回だった。`
          : `Correct means all four fields match. Local runs at temperature 0; after the change, the mean of ${rates[0].repeats} runs (training) and ${rates[1].repeats} runs (validation). Of those ${runs} runs, other fields were wrong ${wrong.violations} times (violating lines), ${wrong.approver} (approver), and ${wrong.decision} (decision).`
      }
    >
      <Rows wide>
        <GroupHeading>{ja ? `データの件数（合計 ${total} 件）` : `Rows in each dataset (${total} in all)`}</GroupHeading>
        {splits.map((split) => (
          <Row
            key={split.key}
            icon="dataset"
            label={split.label}
            sub={split.key === "holdout" ? (ja ? "Foundry に登録しない" : "Never uploaded to Foundry") : undefined}
          >
            <StackedBar
              max={30}
              ticks={[0, 10, 20, 30]}
              total={ja ? `${split.value} 件` : `${split.value} rows`}
              segments={[{ key: split.key, value: split.value, color: split.color, text: "", tip: `${split.label}: ${split.value}` }]}
            />
          </Row>
        ))}
        <GroupHeading icon="config">{ja ? "ベースラインの正解率" : "Baseline exact-match rate"}</GroupHeading>
        {rates.map((rate) => (
          <Row key={rate.split} icon="dataset" label={rate.label} sub={`${percent(lang, rate.first, 0)} → ${percent(lang, rate.final, 0)}`}>
            <div className="relative h-7">
              <Gridlines ticks={rateTicks} max={1} />
              <span
                aria-hidden
                className="absolute top-1/2 h-0.5 -translate-y-1/2 bg-muted-foreground/50"
                style={{
                  left: at(Math.min(rate.first, rate.final), 1),
                  width: width(Math.min(rate.first, rate.final), Math.max(rate.first, rate.final), 1),
                }}
              />
              <span
                title={`${ja ? "最初の版" : "First version"}: ${percent(lang, rate.first)}`}
                className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background bg-stone-400 dark:bg-stone-500"
                style={{ left: at(rate.first, 1) }}
              />
              <span
                title={`${ja ? "足した後" : "After the change"}: ${percent(lang, rate.final)}`}
                className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background bg-accent"
                style={{ left: at(rate.final, 1) }}
              />
            </div>
          </Row>
        ))}
        <AxisRow ticks={rateTicks} max={1} format={(tick) => percent(lang, tick, 0)} />
        <GroupHeading>
          {ja
            ? `精算可能額を誤った ${wrong.reimbursable_jpy} 回の内訳（足した後の ${runs} 回のうち）`
            : `The ${wrong.reimbursable_jpy} wrong amounts, by cause (of ${runs} runs after the change)`}
        </GroupHeading>
        {reasonRows.map((reason) => (
          <Row key={reason.key} label={reason.label} sub={reason.sub}>
            <StackedBar
              max={reasonMax}
              ticks={reasonTicks}
              total={times(reason.value)}
              segments={[{ key: reason.key, value: reason.value, color: FILL.coral, text: "", tip: `${reason.label}: ${times(reason.value)}` }]}
            />
          </Row>
        ))}
        <AxisRow ticks={reasonTicks} max={reasonMax} format={(tick) => num(lang, tick)} />
      </Rows>
    </Figure>
  );
}

/* ── 5.4 The processes of one round ─────────────────────── */

function RoundSessions({ lang }: { lang: Lang }) {
  const ja = lang === "ja";
  const { round, candidate, sessions } = figures.run_a.round_sessions;
  const stats = figures.run_a.startup;
  const W = 680;
  // Room for the row labels and their icons; "Candidate 1, full evaluation" is the longest.
  const X0 = ja ? 150 : 170;
  const X1 = 660;
  const T = Math.ceil(Math.max(...sessions.map((s) => s.end)) / 60) * 60;
  const x = (seconds: number) => X0 + (seconds / T) * (X1 - X0);
  const top = 40;
  const ROW = 42;
  const BAR = 14;
  const y = (index: number) => top + index * ROW;
  const axisY = y(sessions.length) - 10;
  const H = axisY + 26;
  const seconds = (value: number) => (ja ? `${num(lang, value)} 秒` : `${num(lang, value)} s`);
  const n = candidateNumber(candidate);
  const name = (s: Session) =>
    s.kind === "parent"
      ? ja
        ? "親（ベースライン）"
        : "Parent (baseline)"
      : s.kind === "child"
        ? ja
          ? "子（新しいドラフト版）"
          : "Child (new draft)"
        : ja
          ? `候補 ${n} の全件評価`
          : `Candidate ${n}, full evaluation`;
  const fill = (s: Session) =>
    s.kind === "parent" ? "fill-[#97bfa3] dark:fill-[#86ad93]" : s.kind === "child" ? "fill-accent" : "fill-[#8eaed0] dark:fill-[#7f9fc2]";
  const quiet = sessions.slice(1).map((next, index) => {
    const previous = sessions[index];
    return { from: previous.end, to: next.new_version ? next.version_created : next.process_start };
  });
  const range = (pair: number[], digits = 0) => span(lang, num(lang, pair[0], digits), num(lang, pair[1], digits));
  const summary = ja
    ? `ラウンド ${round} では、親、子、候補 ${n} の全件評価が、それぞれ別のプロセスで順に動いた。子のドラフト版ができてからプロセスが起動するまでに ${seconds(Math.round(sessions[1].process_start - sessions[1].version_created))} かかった。`
    : `In round ${round}, the parent, the child, and candidate ${n}'s full evaluation each ran in a process of its own, one after another. The child's process started ${seconds(Math.round(sessions[1].process_start - sessions[1].version_created))} after its draft version was created.`;

  // What happened on the agent's side at each moment, for the replay under the chart.
  const started = (s: Session) =>
    s.kind === "parent"
      ? ja
        ? "親のプロセスが起動し、load_config() が Resolver から親（ベースライン）の設定を受け取る"
        : "The parent's process starts; load_config() gets the parent's (baseline) configuration from the Resolver"
      : s.kind === "child"
        ? ja
          ? "子のプロセスが起動し、load_config() が Resolver から子の設定を受け取る"
          : "The child's process starts; load_config() gets the child's configuration from the Resolver"
        : ja
          ? `全件評価のために同じドラフト版で新しいプロセスが起動し、設定をもう一度受け取る`
          : "A new process of the same draft version starts for the full evaluation and gets the configuration again";
  const solving = (s: Session) =>
    s.kind === "full"
      ? ja
        ? `候補 ${n} の全件評価：${s.requests} 件を解く`
        : `Candidate ${n}'s full evaluation: ${s.requests} requests`
      : ja
        ? `${s.kind === "parent" ? "親" : "子"}が ${s.requests} 件を解く`
        : `The ${s.kind} solves ${s.requests} requests`;
  const replaySpans = sessions.flatMap((s) => [
    ...(s.new_version
      ? [
          {
            from: s.version_created,
            to: s.process_start,
            text: ja
              ? `子の設定で動くドラフト版ができ、プロセスの起動を待つ（${seconds(Math.round(s.process_start - s.version_created))}）`
              : `A draft version for the child's configuration exists; waiting for its process (${seconds(Math.round(s.process_start - s.version_created))})`,
          },
        ]
      : []),
    { from: s.process_start, to: s.first_request, text: started(s) },
    { from: s.first_request, to: s.end, text: solving(s) },
  ]);
  const idle = ja ? "リクエストなし（この間の Agent Optimizer の動きは、エージェントからは見えない）" : "No requests (what Agent Optimizer does meanwhile is not visible from the agent)";
  const replayLanes = [
    {
      label: ja ? "エージェントの側で起きたこと" : "On the agent's side",
      icon: "agent" as const,
      segments: coverTimeline(replaySpans, T, { before: idle, gap: idle, after: ja ? `ラウンド ${round} の終わり` : `End of round ${round}` }),
    },
  ];
  const replayCounter = {
    label: ja ? "応答を返したリクエスト" : "Requests answered",
    total: sessions.reduce((sum, s) => sum + s.requests, 0),
    steps: sessions.map((s, i) => ({ at: s.end, value: sessions.slice(0, i + 1).reduce((sum, c) => sum + c.requests, 0) })),
  };
  const arrivals = sessions.map((s, index) => ({ at: s.process_start, y: y(index) - 3 + BAR / 2, rewritten: s.kind !== "parent" }));

  return (
    <Figure
      caption={
        ja
          ? `ラウンド ${round} を拡大：親、子、全件評価は別々のプロセスで動いた`
          : `Round ${round} up close: the parent, the child, and the full evaluation each ran in its own process`
      }
      legend={[
        { label: ja ? "起動から最初のリクエストまで" : "Start-up to first request", swatch: square(FILL.stone) },
        { label: ja ? "親が解いた 3 件" : "Parent, 3 rows", icon: "config", swatch: square(FILL.sage) },
        { label: ja ? "子が解いた 3 件（受理）" : "Child, 3 rows (accepted)", icon: "config", swatch: square(FILL.coral) },
        { label: ja ? "全件評価" : "Full evaluation", icon: "config", swatch: square(FILL.blue) },
        {
          label: ja ? "ドラフト版の作成から起動まで" : "Draft created to process start",
          icon: "version",
          swatch: <span aria-hidden className="inline-block w-4 shrink-0 border-t-2 border-dashed border-muted-foreground" />,
        },
      ]}
      note={
        ja
          ? `横軸は親のプロセスが起動してからの秒数。Run A の ${stats.processes} 個のプロセス全体では、新しいドラフト版ができてから起動までが ${range(stats.new_version_to_process_s)} 秒（${stats.new_versions} 回）、起動から最初のリクエストまでが ${range(stats.process_to_first_request_s, 1)} 秒、3 件のバッチは平均 ${num(lang, stats.batch_s["3"].mean)} 秒だった。リクエストのない間に Agent Optimizer の側で何が起きているかは、エージェントからは見えない。`
          : `Seconds since the parent's process started. Across run A's ${stats.processes} processes, a new draft version took ${range(stats.new_version_to_process_s)} s to get a process (${stats.new_versions} times), a process took ${range(stats.process_to_first_request_s, 1)} s to get its first request, and a three-request batch took ${num(lang, stats.batch_s["3"].mean)} s on average. What Agent Optimizer does while no requests arrive is not visible from the agent.`
      }
    >
      <TimelineReplay
        lang={lang}
        width={W}
        height={H}
        x0={X0}
        x1={X1}
        bottom={axisY}
        end={T}
        unit="s"
        duration={13000}
        minSpan={36}
        minWidth={600}
        lanes={replayLanes}
        counter={replayCounter}
        arrivals={arrivals}
      >
        <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label={summary}>
          {quiet.map((gap) => (
            <g key={`gap-${gap.from}`}>
              <rect x={x(gap.from)} y={top - 22} width={x(gap.to) - x(gap.from)} height={axisY - top + 22} className="fill-stone-400 opacity-15" />
              <text x={(x(gap.from) + x(gap.to)) / 2} y={top - 26} textAnchor="middle" fontSize={10.5} className="fill-muted-foreground">
                {ja ? `リクエストなし ${seconds(Math.round(gap.to - gap.from))}` : `No requests, ${seconds(Math.round(gap.to - gap.from))}`}
              </text>
            </g>
          ))}
          {sessions.map((session, index) => {
            const row = y(index);
            const handling = session.end - session.first_request;
            return (
              <g key={session.kind}>
                <SvgLabel icon="agent" x={X0 - 10} y={row} width={X0 - 10} align="end" className="text-foreground">
                  {name(session)}
                </SvgLabel>
                <text x={X0 - 10} y={row + 17} textAnchor="end" fontSize={10} className="fill-muted-foreground">
                  {ja ? `${session.requests} 件` : `${session.requests} requests`}
                </text>
                {session.new_version && (
                  <g>
                    <line
                      x1={x(session.version_created)}
                      x2={x(session.process_start)}
                      y1={row + BAR / 2 - 3}
                      y2={row + BAR / 2 - 3}
                      className="stroke-muted-foreground"
                      strokeWidth={1.5}
                      strokeDasharray="4 3"
                    />
                    <circle cx={x(session.version_created)} cy={row + BAR / 2 - 3} r={3.5} className="fill-muted-foreground" />
                    <text
                      x={(x(session.version_created) + x(session.process_start)) / 2}
                      y={row - 4}
                      textAnchor="middle"
                      fontSize={10}
                      className="fill-muted-foreground"
                    >
                      {ja
                        ? `起動を待つ ${seconds(Math.round(session.process_start - session.version_created))}`
                        : `Waiting ${seconds(Math.round(session.process_start - session.version_created))}`}
                    </text>
                  </g>
                )}
                <rect
                  x={x(session.process_start)}
                  y={row - 3}
                  width={x(session.first_request) - x(session.process_start)}
                  height={BAR}
                  className="fill-stone-300 dark:fill-stone-400"
                >
                  <title>
                    {ja
                      ? `起動から最初のリクエストまで ${seconds(session.first_request - session.process_start)}`
                      : `Start-up to first request: ${seconds(session.first_request - session.process_start)}`}
                  </title>
                </rect>
                <rect
                  x={x(session.first_request)}
                  y={row - 3}
                  width={x(session.end) - x(session.first_request)}
                  height={BAR}
                  rx={2}
                  className={fill(session)}
                >
                  <title>{`${name(session)}: ${seconds(handling)}`}</title>
                </rect>
                <text x={x(session.end) + 5} y={row + 8} fontSize={10.5} className="fill-foreground">
                  {seconds(Math.round(handling))}
                </text>
              </g>
            );
          })}
          <line x1={X0} x2={X1} y1={axisY} y2={axisY} className="stroke-muted-foreground" strokeWidth={1} />
          {Array.from({ length: T / 30 + 1 }, (_, i) => i * 30).map((tick) => (
            <g key={`tick-${tick}`}>
              <line x1={x(tick)} x2={x(tick)} y1={axisY} y2={axisY + (tick % 60 === 0 ? 5 : 3)} className="stroke-muted-foreground" strokeWidth={1} />
              {tick % 60 === 0 && (
                <text x={x(tick)} y={axisY + 16} textAnchor="middle" fontSize={10} className="fill-muted-foreground">
                  {tick === T ? seconds(tick) : tick}
                </text>
              )}
            </g>
          ))}
        </svg>
      </TimelineReplay>
    </Figure>
  );
}

/* ── 5.5 Draft versions pile up ─────────────────────────── */

function DraftAccumulation({ lang }: { lang: Lang }) {
  const ja = lang === "ja";
  const { runs, versions, listing } = figures.draft_versions;
  const W = 680;
  const X0 = 36;
  const X1 = 548;
  const Y0 = 168;
  const Y1 = 30;
  const first = -5;
  const last = Math.ceil(runs.run_b.end_min / 10) * 10;
  const top = Math.ceil(listing.versions / 4) * 4;
  const x = (minute: number) => X0 + ((minute - first) / (last - first)) * (X1 - X0);
  const y = (count: number) => Y0 - (count / top) * (Y0 - Y1);
  const sorted = [...versions].sort((a, b) => a.created_min - b.created_min);
  const before = sorted.filter((v) => v.created_min <= first);
  const counts = [{ minute: first, deployed: before.filter((v) => !v.draft).length, drafts: before.filter((v) => v.draft).length }];
  for (const version of sorted.filter((v) => v.created_min > first)) {
    const previous = counts[counts.length - 1];
    counts.push({
      minute: version.created_min,
      deployed: previous.deployed + (version.draft ? 0 : 1),
      drafts: previous.drafts + (version.draft ? 1 : 0),
    });
  }
  counts.push({ ...counts[counts.length - 1], minute: last });
  const area = (low: (c: (typeof counts)[number]) => number, high: (c: (typeof counts)[number]) => number) => {
    const upper = [[counts[0].minute, high(counts[0])]];
    const lower = [[counts[0].minute, low(counts[0])]];
    for (let i = 1; i < counts.length; i++) {
      upper.push([counts[i].minute, high(counts[i - 1])], [counts[i].minute, high(counts[i])]);
      lower.push([counts[i].minute, low(counts[i - 1])], [counts[i].minute, low(counts[i])]);
    }
    return `M ${[...upper, ...lower.reverse()].map(([m, c]) => `${x(m)} ${y(c)}`).join(" L ")} Z`;
  };
  const end = counts[counts.length - 1];
  const yTicks = Array.from({ length: top / 4 + 1 }, (_, i) => i * 4);
  const xTicks = Array.from({ length: Math.floor(last / 20) + 1 }, (_, i) => i * 20);
  const summary = ja
    ? `ドラフト版は Run A で ${versions.filter((v) => v.draft && v.created_min <= runs.run_a.end_min).length} 個、Run B で ${listing.drafts - versions.filter((v) => v.draft && v.created_min <= runs.run_a.end_min).length} 個作られ、一覧を取った時点で ${listing.versions} 個のバージョンがすべて active だった。`
    : `Run A created ${versions.filter((v) => v.draft && v.created_min <= runs.run_a.end_min).length} draft versions and run B ${listing.drafts - versions.filter((v) => v.draft && v.created_min <= runs.run_a.end_min).length}; when listed, all ${listing.versions} versions were active.`;

  return (
    <Figure
      caption={ja ? "エージェントのバージョンの数：ドラフト版は試行のたびに増え、減らなかった" : "Agent versions: one more draft per attempt, none removed"}
      legend={[
        { label: ja ? "デプロイしたバージョン" : "Deployed versions", icon: "version", swatch: square(FILL.stone) },
        { label: ja ? "ドラフト版" : "Draft versions", icon: "version", swatch: square(FILL.coral) },
      ]}
      note={
        ja
          ? "横軸は Run A のジョブを作ってからの経過時間（分）。作成時刻はバージョンの一覧（include_drafts=true）から取った。一覧は Run B のジョブが終わった直後に取った。"
          : "Minutes since run A's job was created. Creation times come from the version list (include_drafts=true), which was taken right after run B's job finished."
      }
    >
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${Y0 + 30}`} className="w-full min-w-[560px]" role="img" aria-label={summary}>
          {(["run_a", "run_b"] as const).map((run) => (
            <g key={run}>
              <rect
                x={x(runs[run].start_min)}
                y={Y1 - 18}
                width={x(runs[run].end_min) - x(runs[run].start_min)}
                height={Y0 - Y1 + 18}
                className="fill-[#8eaed0] opacity-20 dark:fill-[#7f9fc2]"
              />
              <SvgLabel
                icon="optimizer"
                x={(x(runs[run].start_min) + x(runs[run].end_min)) / 2}
                y={Y1 - 10}
                width={160}
                align="middle"
                className="text-foreground"
              >
                {`${run === "run_a" ? "Run A" : "Run B"}${ja ? `（${num(lang, Math.floor(runs[run].end_min - runs[run].start_min))} 分）` : ` (${num(lang, Math.floor(runs[run].end_min - runs[run].start_min))} min)`}`}
              </SvgLabel>
            </g>
          ))}
          {yTicks.map((tick) => (
            <g key={`y-${tick}`}>
              <line x1={X0} x2={X1} y1={y(tick)} y2={y(tick)} className="stroke-border" strokeWidth={1} />
              <text x={X0 - 6} y={y(tick) + 3.5} textAnchor="end" fontSize={10} className="fill-muted-foreground">
                {tick}
              </text>
            </g>
          ))}
          <path d={area(() => 0, (c) => c.deployed)} className="fill-stone-300 dark:fill-stone-400" />
          <path d={area((c) => c.deployed, (c) => c.deployed + c.drafts)} className="fill-accent" />
          <line x1={X1} x2={X1} y1={Y1 - 18} y2={Y0} className="stroke-foreground" strokeWidth={1} strokeDasharray="3 3" />
          <text x={X1 + 8} y={y(end.deployed + end.drafts) + 4} fontSize={11} className="fill-foreground">
            {ja ? `一覧を取得：${listing.versions} 個` : `Listed: ${listing.versions} versions`}
          </text>
          <text x={X1 + 8} y={y(end.deployed + end.drafts) + 19} fontSize={10.5} className="fill-muted-foreground">
            {ja ? `すべて active` : `all active`}
          </text>
          <text x={X1 + 8} y={y(end.deployed + end.drafts / 2) + 4} fontSize={10.5} className="fill-accent">
            {ja ? `ドラフト版 ${end.drafts}` : `${end.drafts} drafts`}
          </text>
          <text x={X1 + 8} y={y(end.deployed / 2) + 4} fontSize={10.5} className="fill-muted-foreground">
            {ja ? `デプロイ ${end.deployed}` : `${end.deployed} deployed`}
          </text>
          <line x1={X0} x2={X1} y1={Y0} y2={Y0} className="stroke-muted-foreground" strokeWidth={1} />
          {xTicks.map((tick) => (
            <g key={`x-${tick}`}>
              <line x1={x(tick)} x2={x(tick)} y1={Y0} y2={Y0 + 4} className="stroke-muted-foreground" strokeWidth={1} />
              <text x={x(tick)} y={Y0 + 16} textAnchor="middle" fontSize={10} className="fill-muted-foreground">
                {tick === xTicks[xTicks.length - 1] ? (ja ? `${tick} 分` : `${tick} min`) : tick}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </Figure>
  );
}

/* ── 6.1 Five scores per row ────────────────────────────── */

function RowScores({ lang }: { lang: Lang }) {
  const ja = lang === "ja";
  const { rows, avg_score: average } = figures.run_a.row_scores;
  const columns: { key: string; icon: DiagramIconName; label: string }[] = [
    { key: "task_adherence", icon: "judge", label: "task_adherence" },
    { key: "decision", icon: "criteria", label: ja ? "判定" : "Decision" },
    { key: "violations", icon: "criteria", label: ja ? "違反明細" : "Violations" },
    { key: "reimbursable", icon: "criteria", label: ja ? "精算可能額" : "Amount" },
    { key: "approver", icon: "criteria", label: ja ? "承認者" : "Approver" },
  ];
  const tone = (value: number) =>
    value === 1 ? `${FILL.sage} text-stone-950` : value === 0 ? "bg-muted text-muted-foreground" : `${FILL.sand} text-stone-950`;
  const columnWidths = "grid grid-cols-[2.9rem_repeat(5,minmax(0,1fr))_2.6rem] gap-1 sm:grid-cols-[3.4rem_repeat(5,minmax(0,1fr))_5.5rem]";
  const grid = `${columnWidths} items-center`;
  /* Narrow columns put the icon above the column name; wider ones put it in front. */
  const heading = (icon: DiagramIconName, label: string, wrap = false) => (
    <span className="flex flex-col items-center gap-0.5 text-center md:flex-row md:justify-center md:gap-1">
      <DiagramIcon name={icon} className="h-3 w-3" />
      <span className={`min-w-0 max-w-full ${wrap ? "[overflow-wrap:anywhere]" : ""}`}>{label}</span>
    </span>
  );

  return (
    <Figure
      caption={ja ? "ベースラインの事例ごとの点数（検証用 12 件）" : "The baseline's scores, row by row (12 validation rows)"}
      legend={[
        { label: "1", swatch: square(FILL.sage) },
        { label: ja ? "0 と 1 の間" : "Between 0 and 1", swatch: square(FILL.sand) },
        { label: "0", swatch: square("bg-muted border border-border") },
      ]}
      note={
        ja
          ? `task_adherence は 0 か 1、事例ごとの基準は 0.25、0.8、0.95 のような段階の点数だった。事例の点数は 5 つの平均で、12 件の平均 ${average} がベースラインの Agent Optimizer の点数になる。`
          : `task_adherence is 0 or 1; the row criteria got graded scores such as 0.25, 0.8, and 0.95. A row's score is the mean of the five, and the mean over the 12 rows, ${average}, is the baseline's Agent Optimizer score.`
      }
    >
      <div className="overflow-x-auto">
        <div className="min-w-[18rem] space-y-1 text-xs tabular-nums">
          <div className={`${columnWidths} items-start pb-1 text-[11px] leading-tight text-muted-foreground md:items-center`}>
            {/* The row names below are examples (dataset rows). */}
            <span className="flex h-full items-end md:items-center">
              <DiagramIcon name="example" className="h-3 w-3" />
            </span>
            {columns.map((column) => (
              <Fragment key={column.key}>{heading(column.icon, column.label, true)}</Fragment>
            ))}
            {heading("score", ja ? "事例の点数" : "Row score")}
          </div>
          {rows.map((row) => (
            <div key={row.row} className={grid}>
              <span className={row.row === "val-01" ? "font-semibold text-foreground" : "text-muted-foreground"}>{row.row}</span>
              {columns.map((column) => (
                <span key={column.key} className={`rounded-[3px] py-1 text-center ${tone(row.scores[column.key])}`}>
                  {row.scores[column.key]}
                </span>
              ))}
              <span className="flex items-center gap-1.5">
                <span aria-hidden className="relative hidden h-2 flex-1 rounded-full bg-muted sm:block">
                  <span className={`absolute inset-y-0 left-0 rounded-full ${FILL.blue}`} style={{ width: at(row.composite, 1) }} />
                </span>
                <span className="w-full text-right text-foreground sm:w-9">{row.composite}</span>
              </span>
            </div>
          ))}
          <div className={`${grid} border-t border-border pt-1.5`}>
            <span className="col-span-6 flex items-center justify-end gap-1 text-muted-foreground">
              <DiagramIcon name="score" className="h-3 w-3" />
              {ja ? "平均（Agent Optimizer の点数）" : "Mean (Agent Optimizer score)"}
            </span>
            <span className="text-right font-semibold text-foreground">{average}</span>
          </div>
        </div>
      </div>
    </Figure>
  );
}

/* ── 6.3 Screening verdicts ─────────────────────────────── */

function ScreeningVerdicts({ lang }: { lang: Lang }) {
  const ja = lang === "ja";
  const verdicts = figures.run_a.screening_verdicts;
  const size = 3;
  const W = 76;
  const H = 70;
  const L = 20;
  const R = 62;
  const top = 8;
  const bottom = 52;
  const y = (value: number) => bottom - (value / size) * (bottom - top);

  return (
    <Figure
      caption={
        ja
          ? "screening の親と子：task_adherence の合格数と手元の正解数（Run A の 9 ラウンド、各 3 件）"
          : "Screening parents and children: task_adherence passes and exact matches (run A's nine rounds, three rows each)"
      }
      legend={[
        {
          label: ja ? "task_adherence の合格数" : "task_adherence passes",
          icon: "judge",
          swatch: <span aria-hidden className="inline-block w-4 shrink-0 border-t-2 border-dashed border-stone-400 dark:border-stone-500" />,
        },
        {
          label: ja ? "手元の採点の正解数" : "Exact matches (my scoring)",
          icon: "code",
          swatch: <span aria-hidden className="inline-block h-0.5 w-4 shrink-0 bg-accent" />,
        },
        { label: ja ? "子が受理されたラウンド" : "Round whose child was accepted", icon: "success", swatch: square("border-2 border-accent bg-transparent") },
      ]}
      note={
        ja
          ? "受理された子は、どれも手元の正解数で親を下回っていない。task_adherence の合格数は、受理されたラウンドでも下がることがあった（ラウンド 4 と 9）。"
          : "No accepted child had fewer exact matches than its parent. The task_adherence pass count fell even in accepted rounds (4 and 9)."
      }
    >
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-9">
        {verdicts.map((verdict) => {
          const label = ja
            ? `ラウンド ${verdict.round}：task_adherence ${verdict.task_adherence.parent} → ${verdict.task_adherence.child}、正解 ${verdict.exact.parent} → ${verdict.exact.child}、${verdict.accepted ? "受理" : "不採用"}`
            : `Round ${verdict.round}: task_adherence ${verdict.task_adherence.parent} → ${verdict.task_adherence.child}, exact ${verdict.exact.parent} → ${verdict.exact.child}, ${verdict.accepted ? "accepted" : "rejected"}`;
          return (
            <div key={verdict.round} className={`rounded-lg px-1 pb-1.5 pt-1 ${verdict.accepted ? "border-2 border-accent" : "border border-border"}`}>
              <p className="text-center text-xs text-foreground">{ja ? `ラウンド ${verdict.round}` : `Round ${verdict.round}`}</p>
              <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={label}>
                <title>{label}</title>
                {[0, 1, 2, 3].map((tick) => (
                  <line key={tick} x1={L} x2={R} y1={y(tick)} y2={y(tick)} className="stroke-border" strokeWidth={1} />
                ))}
                <text x={L - 5} y={y(3) + 3} textAnchor="end" fontSize={8} className="fill-muted-foreground">
                  3
                </text>
                <text x={L - 5} y={y(0) + 3} textAnchor="end" fontSize={8} className="fill-muted-foreground">
                  0
                </text>
                <line
                  x1={L}
                  y1={y(verdict.task_adherence.parent)}
                  x2={R}
                  y2={y(verdict.task_adherence.child)}
                  className="stroke-stone-400 dark:stroke-stone-500"
                  strokeWidth={2}
                  strokeDasharray="4 3"
                />
                <circle cx={L} cy={y(verdict.task_adherence.parent)} r={3.5} className="fill-background stroke-stone-400 dark:stroke-stone-500" strokeWidth={1.5} />
                <circle cx={R} cy={y(verdict.task_adherence.child)} r={3.5} className="fill-background stroke-stone-400 dark:stroke-stone-500" strokeWidth={1.5} />
                <line x1={L} y1={y(verdict.exact.parent)} x2={R} y2={y(verdict.exact.child)} className="stroke-accent" strokeWidth={2.5} />
                <circle cx={L} cy={y(verdict.exact.parent)} r={3} className="fill-accent" />
                <circle cx={R} cy={y(verdict.exact.child)} r={3} className="fill-accent" />
                <text x={L} y={H - 3} textAnchor="middle" fontSize={9} className="fill-muted-foreground">
                  {ja ? "親" : "Parent"}
                </text>
                <text x={R} y={H - 3} textAnchor="middle" fontSize={9} className="fill-muted-foreground">
                  {ja ? "子" : "Child"}
                </text>
              </svg>
              <p className={`text-center text-[11px] ${verdict.accepted ? "font-semibold text-accent" : "text-muted-foreground"}`}>
                {verdict.accepted ? (ja ? "受理" : "Accepted") : ja ? "不採用" : "Rejected"}
              </p>
            </div>
          );
        })}
      </div>
    </Figure>
  );
}

/* ── 7.2 Sections of the rewritten instructions ─────────── */

const SECTION_NAMES_EN: Record<string, string> = {
  最重要ルール: "Most important rules",
  入力の想定: "Expected input",
  審査の基本手順: "Basic review steps",
  出力方針: "Output policy",
  判定ルール: "Decision rules",
  承認者の決め方: "Choosing the approver",
  "規程適用時の具体ルール（ツールで確認した規程が優先）": "Rules for applying the policy (the policy from the tools wins)",
  税額計算: "Tax calculation",
  申請期限: "Submission deadline",
  精算可能額の考え方: "Reimbursable amount",
  違反明細の書き方: "Writing violating lines",
  避けるべき誤り: "Mistakes to avoid",
  回答テンプレートの目安: "Answer template",
};

function InstructionSections({ lang }: { lang: Lang }) {
  const ja = lang === "ja";
  const { chars, baseline_chars: baseline, sections } = figures.run_a.instruction_sections;
  const max = 900;
  const ticks = [0, 200, 400, 600, 800];
  const name = (heading: string | null) =>
    heading === null ? (ja ? "冒頭（役割と入力）" : "Opening (role and input)") : ja ? `【${heading}】` : (SECTION_NAMES_EN[heading] ?? heading);
  const bar = (value: number, color: string, title: string) => (
    <div className="relative h-4" title={title}>
      <Gridlines ticks={ticks} max={max} />
      <span className={`absolute inset-y-0 left-0 rounded-r-[3px] ${color}`} style={{ width: at(value, max) }} />
      <EndLabel value={value} max={max}>
        {num(lang, value)}
      </EndLabel>
    </div>
  );
  const row = "grid grid-cols-1 gap-y-0.5 sm:grid-cols-[13rem_minmax(0,1fr)] sm:items-center sm:gap-x-3";

  return (
    <Figure
      caption={
        ja
          ? `候補 3 の指示文の中身：見出しごとの文字数（合計 ${num(lang, chars)} 文字）`
          : `What candidate 3's instructions are made of: characters per section (${num(lang, chars)} in all)`
      }
      legend={[
        { label: ja ? "ベースライン（全文）" : "Baseline (whole text)", icon: "config", swatch: square(FILL.stone) },
        { label: ja ? "候補 3 の見出しごと" : "Candidate 3, per section", icon: "config", swatch: square(FILL.coral) },
      ]}
      note={
        ja
          ? "見出しは、指示文に書かれた【】の見出しをそのまま使った。最も長い【規程適用時の具体ルール】は、「過去事例で用いられたルール」として、経費区分ごとの規則と計算の例を並べたもの。"
          : "Sections are the 【…】 headings written in the instructions. The longest one lists, for each expense category, \"rules used in past cases\" with worked examples."
      }
    >
      <div className="space-y-1.5">
        <div className={row}>
          <span className="text-xs leading-snug text-foreground">
            <Labelled icon="config" small>
              {ja ? "ベースライン（全文）" : "Baseline (whole text)"}
            </Labelled>
          </span>
          {bar(baseline, FILL.stone, `${ja ? "ベースライン" : "Baseline"}: ${num(lang, baseline)}`)}
        </div>
        {sections.map((section, index) => (
          <div key={section.heading ?? `opening-${index}`} className={row}>
            <span className="text-xs leading-snug text-foreground">{name(section.heading)}</span>
            {bar(section.chars, FILL.coral, `${name(section.heading)}: ${num(lang, section.chars)}`)}
          </div>
        ))}
        <div className="sm:grid sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-x-3">
          <div aria-hidden className="hidden sm:block" />
          <Axis ticks={ticks} max={max} format={(tick) => num(lang, tick)} />
        </div>
      </div>
    </Figure>
  );
}

/* ── 7.3 Tool descriptions ──────────────────────────────── */

function ToolDescriptions({ lang }: { lang: Lang }) {
  const ja = lang === "ja";
  const { tools, schema_changed: schemaChanged } = figures.run_a.tool_descriptions;
  const max = 560;
  const ticks = [0, 100, 200, 300, 400, 500];
  const line = (label: string, parts: { function: number; parameters: number }) => {
    const total = parts.function + parts.parameters;
    return (
      <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-x-2">
        <span className="text-[11px] text-muted-foreground">{label}</span>
        <div
          className="relative h-3"
          title={`${label}: ${ja ? "関数" : "function"} ${num(lang, parts.function)} + ${ja ? "パラメーター" : "parameters"} ${num(lang, parts.parameters)}`}
        >
          <Gridlines ticks={ticks} max={max} />
          <span className={`absolute inset-y-0 left-0 ${FILL.blue}`} style={{ width: `max(2px, ${at(parts.function, max)})` }} />
          <span className={`absolute inset-y-0 ${FILL.sand}`} style={{ left: at(parts.function, max), width: at(parts.parameters, max) }} />
          <EndLabel value={total} max={max}>
            {num(lang, total)}
          </EndLabel>
        </div>
      </div>
    );
  };

  return (
    <Figure
      caption={ja ? "ツールの説明の長さ（Run A、文字数）" : "Length of each tool's descriptions (run A, characters)"}
      legend={[
        { label: ja ? "関数の説明" : "Function description", icon: "tool", swatch: square(FILL.blue) },
        { label: ja ? "パラメーターの説明" : "Parameter descriptions", icon: "tool", swatch: square(FILL.sand) },
      ]}
      note={
        schemaChanged
          ? ja
            ? "スキーマが変わったラウンドがある。"
            : "Some round changed a schema."
          : ja
            ? "型、必須の指定、enum は、どのラウンドでも変わっていない。ベースラインはエージェントが受け取った設定の値で、get_common_rules の説明には Agent Optimizer の側で足された「(no parameters)」の 16 文字が含まれる。"
            : "No round changed a type, a required flag, or an enum. The baseline is the configuration the agent received; get_common_rules includes the 16 characters of \"(no parameters)\" that Agent Optimizer added."
      }
    >
      <Rows wide>
        {tools.map((tool) => (
          <Row key={tool.tool} icon="tool" label={<code className="text-[13px]">{tool.tool}</code>}>
            <div className="space-y-1">
              {line(ja ? "ベースライン" : "Baseline", tool.baseline)}
              {tool.rewrites.map((rewrite) => (
                <Fragment key={rewrite.round}>{line(ja ? `ラウンド ${rewrite.round}` : `Round ${rewrite.round}`, rewrite)}</Fragment>
              ))}
            </div>
          </Row>
        ))}
      </Rows>
    </Figure>
  );
}

/* ── 8.1 Tokens per call ────────────────────────────────── */

function TokensPerCall({ lang }: { lang: Lang }) {
  const ja = lang === "ja";
  const { assumed, measured, model_calls_per_run: perRun } = figures.run_a.tokens_per_call;
  const roles: {
    key: string;
    icon: DiagramIconName;
    label: string;
    assumed: Tokens | null;
    measured: PerCall;
  }[] = [
    { key: "agent", icon: "agent", label: ja ? "エージェントの実行" : "Agent run", assumed: assumed.agent, measured: measured.agent },
    {
      key: "adherence",
      icon: "judge",
      label: ja ? "採点（task_adherence）" : "Judge (task_adherence)",
      assumed: assumed.evaluation,
      measured: measured.task_adherence,
    },
    { key: "criteria", icon: "judge", label: ja ? "採点（事例ごとの基準）" : "Judge (row criteria)", assumed: null, measured: measured.criteria },
    {
      key: "reflection",
      icon: "reflector",
      label: ja ? "反省" : "Reflection",
      assumed: assumed.optimization,
      measured: measured.optimization,
    },
  ];
  const panels = [
    { key: "input" as const, title: ja ? "入力トークン" : "Input tokens", max: 15000, ticks: [0, 5000, 10000, 15000] },
    { key: "output" as const, title: ja ? "出力トークン" : "Output tokens", max: 2200, ticks: [0, 500, 1000, 1500, 2000] },
  ];
  const calls = (value: PerCall) =>
    ja ? `${num(lang, value.calls)} 回${value.calls_assumed ? "と仮定" : ""}` : `${num(lang, value.calls)} calls${value.calls_assumed ? " (assumed)" : ""}`;
  const bar = (value: number | null, max: number, ticks: number[], color: string, label: string) => (
    <div className="grid grid-cols-[2.5rem_minmax(0,1fr)] items-center gap-x-2">
      <span className="text-[11px] text-muted-foreground">{label}</span>
      <div className="relative h-3">
        <Gridlines ticks={ticks} max={max} />
        {value === null ? (
          <span className="absolute top-1/2 -translate-y-1/2 text-[11px] text-muted-foreground">{ja ? "想定なし" : "none"}</span>
        ) : (
          <>
            <span className={`absolute inset-y-0 left-0 rounded-r-[3px] ${color}`} style={{ width: `max(2px, ${at(value, max)})` }} />
            <EndLabel value={value} max={max}>
              {num(lang, value)}
            </EndLabel>
          </>
        )}
      </div>
    </div>
  );

  return (
    <Figure
      caption={ja ? "1 回の呼び出しあたりのトークン：費用のページの想定と実測（Run A）" : "Tokens per call: the cost page's assumptions and run A's measurements"}
      legend={[
        { label: ja ? "費用のページの想定" : "Cost page assumption", icon: "calc", swatch: square(FILL.stone) },
        { label: ja ? "実測" : "Measured", icon: "records", swatch: square(FILL.coral) },
      ]}
      note={
        ja
          ? `実測は、ジョブの結果のトークン数を呼び出し回数で割った値。基準の採点は評価した事例ごとに 4 回、反省は 1 ラウンドに 1 回と仮定した。エージェントは 1 回の実行でモデルを平均 ${num(lang, perRun.mean, 1)} 回（${span(lang, num(lang, perRun.min), num(lang, perRun.max))} 回）呼び、入力の ${percent(lang, measured.agent.cached_share ?? 0, 0)} はキャッシュに当たっていた。`
          : `Measured values divide the job's token counts by the number of calls, assuming four criteria calls per evaluated row and one reflection call per round. An agent run called the model ${num(lang, perRun.mean, 1)} times on average (${span(lang, num(lang, perRun.min), num(lang, perRun.max))}), and ${percent(lang, measured.agent.cached_share ?? 0, 0)} of its input hit the prompt cache.`
      }
    >
      <Rows wide>
        {panels.map((panel) => (
          <Fragment key={panel.key}>
            <GroupHeading>{ja ? `${panel.title}（1 回あたり）` : `${panel.title} per call`}</GroupHeading>
            {roles.map((role) => (
              <Row
                key={`${panel.key}-${role.key}`}
                icon={role.icon}
                label={role.label}
                sub={panel.key === "input" ? calls(role.measured) : undefined}
              >
                <div className="space-y-1">
                  {bar(role.assumed ? role.assumed[panel.key] : null, panel.max, panel.ticks, FILL.stone, ja ? "想定" : "Assumed")}
                  {bar(role.measured[panel.key], panel.max, panel.ticks, FILL.coral, ja ? "実測" : "Measured")}
                </div>
              </Row>
            ))}
            <AxisRow ticks={panel.ticks} max={panel.max} format={(tick) => num(lang, tick)} inset="2.5rem" />
          </Fragment>
        ))}
      </Rows>
    </Figure>
  );
}

/* ── Registry ───────────────────────────────────────────── */

const RunATimeline = ({ lang }: { lang: Lang }) => <RunTimeline lang={lang} run="run_a" />;
const RunBTimeline = ({ lang }: { lang: Lang }) => <RunTimeline lang={lang} run="run_b" />;

const CHARTS = {
  "cost-formula": CostFormula,
  "baseline-errors": BaselineErrors,
  "run-a-timeline": RunATimeline,
  "row-coverage": RowCoverage,
  "agent-runs": AgentRuns,
  "run-b-timeline": RunBTimeline,
  "round-sessions": RoundSessions,
  "draft-accumulation": DraftAccumulation,
  "row-scores": RowScores,
  "judge-agreement": JudgeAgreement,
  "screening-verdicts": ScreeningVerdicts,
  "component-lengths": ComponentLengths,
  "instruction-sections": InstructionSections,
  "tool-descriptions": ToolDescriptions,
  "tokens-per-call": TokensPerCall,
  "cost-breakdown": CostBreakdown,
  holdout: Holdout,
  canaries: Canaries,
} satisfies Record<string, (props: { lang: Lang }) => ReactNode>;

export const AGENT_OPTIMIZER_CHARTS = Object.keys(CHARTS);

export function AgentOptimizerChart({ name, locale }: { name: string; locale: string }) {
  const Chart = CHARTS[name as keyof typeof CHARTS];
  if (!Chart) {
    throw new Error(`Unknown AgentOptimizerChart "${name}". Known charts: ${AGENT_OPTIMIZER_CHARTS.join(", ")}`);
  }
  return <Chart lang={locale === "en" ? "en" : "ja"} />;
}
