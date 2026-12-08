import { Fragment, type ReactNode } from "react";
import rawFigures from "@/data/agent-optimizer-anatomy-figures.json";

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
type Figures = {
  run_a: {
    timeline: { created: string; end_min: number; states: StateSpan[]; batches: Batch[] };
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
  };
  run_b: { coverage: Coverage };
  judge_agreement: {
    task_adherence: Record<"run_a" | "run_b", { agreement: number; rows: number }>;
    criteria: { field: string; agreement: number; rows: number }[];
  };
  holdout: Record<"run_a_validation" | "run_a_holdout" | "run_b_holdout", Paired>;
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

/* ── Colors (dark text stays readable on every fill, in both themes) ── */

const FILL = {
  blue: "bg-[#8eaed0] dark:bg-[#7f9fc2]",
  sage: "bg-[#97bfa3] dark:bg-[#86ad93]",
  sand: "bg-[#d8bb83] dark:bg-[#c9aa6a]",
  coral: "bg-accent",
  stone: "bg-stone-300 dark:bg-stone-400",
} as const;

/* ── Frame, legend, and track parts ─────────────────────── */

type LegendItem = { label: string; swatch: ReactNode };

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
                {item.label}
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
          className={`absolute top-1 whitespace-nowrap ${index === 0 && min === 0 ? "" : "-translate-x-1/2"}`}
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

function Row({ label, sub, children }: { label: ReactNode; sub?: ReactNode; children: ReactNode }) {
  return (
    <div className="space-y-1.5 sm:contents sm:space-y-0">
      <div className="text-sm leading-snug text-foreground">
        {label}
        {sub && <span className="block text-xs leading-snug text-muted-foreground">{sub}</span>}
      </div>
      {children}
    </div>
  );
}

function AxisRow(props: { ticks: number[]; max: number; min?: number; format: (tick: number) => string }) {
  return (
    <div className="sm:contents">
      <div aria-hidden className="hidden sm:block" />
      <Axis {...props} />
    </div>
  );
}

function GroupHeading({ children }: { children: ReactNode }) {
  return <p className="pt-1 text-xs font-medium text-muted-foreground sm:col-span-2">{children}</p>;
}

type Segment = { key: string; value: number; color: string; text: string; tip: string };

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

function RunTimeline({ lang }: { lang: Lang }) {
  const { created, end_min: endMin, states, batches } = figures.run_a.timeline;
  const ja = lang === "ja";
  const W = 680;
  const H = 164;
  const X0 = 132;
  const X1 = 668;
  const T = Math.ceil(endMin);
  const x = (minute: number) => X0 + (minute / T) * (X1 - X0);
  const lane = { full: 26, parent: 76, child: 102 };
  const BAR = 14;
  const bandTop = 18;
  const bandBottom = 138;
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
    const rows = ja ? `${batch.rows} 行` : `${batch.rows} rows`;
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
  const mid = (b: Span) => x((b.start_min + b.end_min) / 2);
  const summary = ja
    ? `Run A の ${num(lang, endMin, 1)} 分。ベースラインの全件評価のあと、候補 1 と候補 2 の生成中にはそれぞれ 4 ラウンド、候補 3 の生成中には 1 ラウンドの screening があり、受理されたラウンド 4・8・9 のあとにだけ全件評価が続く。`
    : `Run A's ${num(lang, endMin, 1)} minutes. After the baseline's full evaluation, four screening rounds ran while candidate 1 and candidate 2 were each "generating", and one while candidate 3 was. A full evaluation followed only the accepted rounds 4, 8, and 9.`;

  return (
    <Figure
      caption={
        ja
          ? `Run A の ${num(lang, Math.floor(endMin))} 分：API の状態とエージェントへの依頼`
          : `Run A's ${num(lang, Math.floor(endMin))} minutes: API states and the agent's requests`
      }
      legend={[
        { label: ja ? "API：評価中" : "API: evaluating", swatch: square("bg-[#8eaed0]/30 dark:bg-[#7f9fc2]/30") },
        { label: ja ? "API：生成中" : "API: generating", swatch: square("bg-stone-400/20") },
        { label: ja ? "全件評価" : "Full evaluation", swatch: square(FILL.blue) },
        { label: ja ? "親が解いた 3 行" : "Parent, 3 rows", swatch: square(FILL.sage) },
        { label: ja ? "子が解いた 3 行（不採用）" : "Child, 3 rows (rejected)", swatch: square(FILL.stone) },
        { label: ja ? "子が解いた 3 行（受理）" : "Child, 3 rows (accepted)", swatch: square(FILL.coral) },
      ]}
      note={
        ja
          ? `横軸はジョブを作った時刻（${clock(created)} UTC）からの経過時間。帯は API をポーリングして見えたジョブと候補の状態、棒はエージェントが記録したバッチの最初の依頼から最後の応答まで。`
          : `Minutes since the job was created (${clock(created)} UTC). Bands are the job and candidate states seen by polling the API; bars run from the first request to the last response of each batch the agent logged.`
      }
    >
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[600px]" role="img" aria-label={summary}>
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
            <text key={row.text} x={X0 - 8} y={row.y + BAR / 2 + 4} textAnchor="end" fontSize={11} className="fill-foreground">
              {row.text}
            </text>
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
                  {ja ? `${batch.rows} 行` : `${batch.rows} rows`}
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
                  {minute === 40 ? (ja ? "40 分" : "40 min") : minute}
                </text>
              )}
            </g>
          ))}
        </svg>
      </div>
    </Figure>
  );
}

/* ── 4.2 Rows each full evaluation covered ──────────────── */

const COVERAGE_COLUMNS: Record<number, string> = {
  12: "grid-cols-[repeat(12,minmax(0,1fr))]",
  25: "grid-cols-[repeat(25,minmax(0,1fr))]",
};

function CoveragePanel({ lang, title, coverage }: { lang: Lang; title: string; coverage: Coverage }) {
  const ja = lang === "ja";
  const columns = COVERAGE_COLUMNS[coverage.size];
  if (!columns) throw new Error(`No grid layout for ${coverage.size} rows`);
  const positions = Array.from({ length: coverage.size }, (_, i) => i + 1);
  const label = (name: string) =>
    name === "baseline" ? (ja ? "ベースライン" : "Baseline") : ja ? `候補 ${candidateNumber(name)}` : `Candidate ${candidateNumber(name)}`;

  return (
    <div>
      <p className="mb-2 text-xs font-medium text-muted-foreground">{title}</p>
      <div className="overflow-x-auto pb-1">
        <div className={`space-y-1.5 ${coverage.size > 12 ? "min-w-[26rem] sm:min-w-[36rem]" : ""}`}>
          <div className="grid grid-cols-1 gap-x-3 sm:grid-cols-[9rem_minmax(0,1fr)]">
            <span className="hidden sm:block" />
            <div className={`grid ${columns} gap-0.5 text-center text-[9px] tabular-nums text-muted-foreground sm:gap-1 sm:text-[10px]`}>
              {positions.map((position) => (
                <span key={position}>{pad(position)}</span>
              ))}
            </div>
          </div>
          {coverage.candidates.map((candidate) => (
            <div
              key={candidate.candidate}
              className="grid grid-cols-1 items-center gap-x-3 gap-y-1 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-y-0"
            >
              <div className="text-sm leading-tight text-foreground">
                {label(candidate.candidate)}
                {candidate.round !== null && (
                  <span className="ml-2 text-[11px] leading-snug text-muted-foreground sm:ml-0 sm:block">
                    {ja
                      ? `ラウンド ${candidate.round}：${candidate.screening_positions.map(pad).join("・")}`
                      : `Round ${candidate.round}: ${candidate.screening_positions.map(pad).join(", ")}`}
                  </span>
                )}
              </div>
              <div className={`grid ${columns} gap-0.5 sm:gap-1`}>
                {positions.map((position) => {
                  const missing = candidate.missing_positions.includes(position);
                  const screened = candidate.screening_positions.includes(position);
                  const state = missing ? (ja ? "評価されなかった" : "not evaluated") : ja ? "評価された" : "evaluated";
                  return (
                    <span
                      key={position}
                      title={`${label(candidate.candidate)} · ${pad(position)}: ${state}`}
                      className={`flex h-6 items-center justify-center rounded-[3px] text-xs font-bold ${
                        missing ? "border border-dashed border-stone-400 text-accent dark:border-stone-500" : FILL.blue
                      } ${screened ? "ring-2 ring-accent ring-offset-1 ring-offset-background" : ""}`}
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
      caption={ja ? "全件評価で解かれた行" : "Rows solved in each full evaluation"}
      legend={[
        { label: ja ? "評価された行" : "Evaluated", swatch: square(FILL.blue) },
        {
          label: ja ? "評価されなかった行" : "Not evaluated",
          swatch: <span aria-hidden className="inline-block h-3 w-3 shrink-0 rounded-[3px] border border-dashed border-stone-400" />,
        },
        {
          label: ja ? "候補を生んだ screening の行と同じ位置" : "Same position as a screening row that produced the candidate",
          swatch: <span aria-hidden className="inline-block h-3 w-3 shrink-0 rounded-[3px] ring-2 ring-accent ring-offset-1 ring-offset-background" />,
        },
      ]}
      note={
        ja
          ? "列の番号はデータセットの中の位置。候補の名前に添えた数字は、その候補を生んだ screening の 3 行の位置（訓練用）。Run A の検証用には 13 番目以降の行がない。"
          : "Column numbers are positions in the dataset. The numbers next to each candidate are the positions of the three training rows in the screening that produced it. Run A's validation set has no row past the 12th."
      }
    >
      <div className="space-y-6">
        <CoveragePanel
          lang={lang}
          title={ja ? "Run A：検証用の 12 行で全件評価" : "Run A: full evaluations on the 12 validation rows"}
          coverage={figures.run_a.coverage}
        />
        <CoveragePanel
          lang={lang}
          title={ja ? "Run B：訓練用の 25 行で全件評価" : "Run B: full evaluations on the 25 training rows"}
          coverage={figures.run_b.coverage}
        />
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
    screening: ja ? "screening（親と子が 3 行ずつ）" : "Screening (3 rows each for parent and child)",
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
        { label: names.baseline, swatch: square(FILL.blue) },
        { label: names.screening, swatch: square(FILL.coral) },
        { label: names.candidates, swatch: square(FILL.sage) },
        {
          label: ja ? "見積もり API の幅と典型値" : "Estimation API range and typical value",
          swatch: <span aria-hidden className="inline-block h-1.5 w-4 shrink-0 rounded-full bg-stone-400 dark:bg-stone-500" />,
        },
      ]}
    >
      <Rows>
        <Row label={ja ? "費用のページの式" : "Cost page formula"} sub={ja ? "(1 + 候補数) × 行数" : "(1 + candidates) × rows"}>
          <StackedBar
            max={max}
            ticks={ticks}
            total={runs(formula.total)}
            segments={[segment("baseline", formula.baseline, FILL.blue), segment("candidates", formula.candidates, FILL.sage)]}
          />
        </Row>
        <Row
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
        <Row label={ja ? "実測" : "Measured"} sub={ja ? "エージェントが受けた依頼" : "Requests the agent received"}>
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
        { label: "task_adherence", swatch: square(FILL.stone) },
        { label: ja ? "行ごとの基準" : "Row criteria", swatch: square(FILL.sage) },
      ]}
    >
      <Rows wide>
        <GroupHeading>
          {ja ? "task_adherence の合否と、4 項目すべての正誤" : "task_adherence pass/fail vs. all four fields correct"}
        </GroupHeading>
        {(["run_a", "run_b"] as const).map((run) => (
          <Row
            key={run}
            label={
              ja
                ? `Run ${run === "run_a" ? "A" : "B"}（${adherence[run].rows} 件）`
                : `Run ${run === "run_a" ? "A" : "B"} (${adherence[run].rows} rows)`
            }
          >
            {bar(adherence[run].agreement, FILL.stone)}
          </Row>
        ))}
        <GroupHeading>
          {ja
            ? `行ごとの基準と、対応する項目の正誤（Run A の全件評価 ${criteria[0].rows} 行）`
            : `Row criteria vs. the field each one checks (${criteria[0].rows} rows of run A's full evaluations)`}
        </GroupHeading>
        {criteria.map((criterion) => (
          <Row key={criterion.field} label={fields[criterion.field]}>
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
  const chars = (value: number) => num(lang, value);

  return (
    <Figure
      caption={ja ? "書き換えの前後の長さ（Run A、文字数）" : "Length before and after rewriting (run A, characters)"}
      legend={[
        { label: ja ? "ベースライン" : "Baseline", swatch: square(FILL.stone) },
        { label: ja ? "書き換えた後（1 回ごと）" : "After rewriting (each round)", swatch: disc(FILL.coral) },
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
    criteria: ja ? "採点（行ごとの基準）" : "Judge (row criteria)",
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
        { label: names.agent, swatch: square(FILL.blue) },
        { label: names.adherence, swatch: square(FILL.sage) },
        { label: names.criteria, swatch: square(FILL.coral) },
        { label: names.reflector, swatch: square(FILL.sand) },
      ]}
      note={
        ja
          ? `1 ドル = ${num(lang, costs.jpy_per_usd, 1)} 円。見積もりに含まれる採点は、指定した評価器（task_adherence）の呼び出しだけである。行ごとの基準の採点は、どの見積もりにも入っていない。費用のページの試算では、反省を候補 1 つあたり 6 回とした。`
          : `1 dollar = JPY ${num(lang, costs.jpy_per_usd, 1)}. The estimates count judge calls for the specified evaluator (task_adherence) only; no estimate includes the row-criteria scoring. The cost page estimate assumes six reflection calls per candidate.`
      }
    >
      <Rows wide>
        <Row label={ja ? "費用のページの試算" : "Cost page estimate"}>
          <StackedBar max={max} ticks={ticks} total={yen(lang, costs.formula.total)} segments={estimate(costs.formula)} />
        </Row>
        <Row label={ja ? "見積もり API（典型）" : "Estimation API (typical)"}>
          <StackedBar
            max={max}
            ticks={ticks}
            total={yen(lang, costs.estimate_typical.total)}
            segments={estimate(costs.estimate_typical)}
          />
        </Row>
        <Row label={ja ? "見積もり API（上限）" : "Estimation API (ceiling)"}>
          <StackedBar
            max={max}
            ticks={ticks}
            total={yen(lang, costs.estimate_ceiling.total)}
            segments={estimate(costs.estimate_ceiling)}
          />
        </Row>
        <Row label={ja ? "実測" : "Measured"} sub={ja ? "ジョブの結果のトークン数から" : "From the job's token usage"}>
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
      title: ja ? "Run A・検証用（12 行 × 3 回）" : "Run A, validation (12 rows × 3)",
      sub: ja ? "Agent Optimizer が勝者を選ぶのに使った行" : "the rows the optimizer used to pick the winner",
      short: ja ? "Run A・検証用" : "Run A, validation",
      data: validation,
      candidate: ja ? "候補 3" : "Candidate 3",
    },
    {
      key: "holdout-a",
      title: ja ? "Run A・ホールドアウト（25 行 × 3 回）" : "Run A, holdout (25 rows × 3)",
      sub: null,
      short: ja ? "Run A・ホールドアウト" : "Run A, holdout",
      data: holdoutA,
      candidate: ja ? "候補 3" : "Candidate 3",
    },
    {
      key: "holdout-b",
      title: ja ? "Run B・ホールドアウト（25 行 × 3 回）" : "Run B, holdout (25 rows × 3)",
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
        { label: ja ? "ベースライン（1 回ごと）" : "Baseline (each run)", swatch: disc(FILL.stone) },
        { label: ja ? "候補（1 回ごと）" : "Candidate (each run)", swatch: disc(FILL.coral) },
        {
          label: ja ? "3 回の平均" : "Mean of the three runs",
          swatch: <span aria-hidden className="inline-block h-3.5 w-1 shrink-0 rounded-full bg-foreground" />,
        },
      ]}
      note={
        ja
          ? "正解は、判定・違反明細・精算可能額・承認者の 4 項目がすべて合っていること。差の区間は、行ごとに 3 回の平均を取り、行を単位にブートストラップした 95% 区間。"
          : "A run is correct when all four fields (decision, violating lines, reimbursable amount, approver) match. The interval of the difference averages each row's three runs and bootstraps over rows."
      }
    >
      <div className={grid}>
        {groups.map((group) => (
          <Fragment key={group.key}>
            <p className="pt-1 text-xs font-medium text-muted-foreground sm:col-span-3">
              {group.title}
              {group.sub && <span className="font-normal">{ja ? `　${group.sub}` : ` — ${group.sub}`}</span>}
            </p>
            {[
              { side: "base", label: ja ? "ベースライン" : "Baseline", values: group.data.base, color: FILL.stone, solid: "bg-stone-600 dark:bg-stone-300" },
              { side: "candidate", label: group.candidate, values: group.data.candidate, color: FILL.coral, solid: "bg-foreground" },
            ].map((row) => (
              <div key={row.side} className="space-y-1 sm:contents sm:space-y-0">
                <div className="flex items-baseline justify-between text-sm text-foreground sm:block">
                  {row.label}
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

        <p className="pt-4 text-xs font-medium text-muted-foreground sm:col-span-3">
          {ja ? "差（候補 − ベースライン、ポイント）と 95% 区間" : "Difference (candidate − baseline, points) and its 95% interval"}
        </p>
        {groups.map((group) => {
          const [lo, hi] = group.data.ci95;
          const text = ja
            ? `${points(lang, group.data.difference)}（${points(lang, lo)}〜${points(lang, hi)}）`
            : `${points(lang, group.data.difference)} (${points(lang, lo)} to ${points(lang, hi)})`;
          return (
            <div key={`diff-${group.key}`} className="space-y-1 sm:contents sm:space-y-0">
              <div className="flex items-baseline justify-between gap-3 text-sm text-foreground sm:block">
                {group.short}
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
  const sources = [
    { key: "query", label: ja ? "依頼の本文" : "Query", sub: ja ? "受付番号 R-26xxxx" : "receipt number R-26xxxx" },
    { key: "tool_output", label: ja ? "ツールの返り値" : "Tool output", sub: ja ? "規程の番号 E-13、注記 KX-0412" : "rule E-13, note KX-0412" },
    { key: "ground_truth", label: ja ? "正解" : "Answer key", sub: ja ? "経費規程 第12条 など" : "article numbers (第12条)" },
    { key: "criteria", label: ja ? "採点の基準" : "Criteria", sub: ja ? "照合項目 CK-01 など" : "check items CK-01…" },
  ];
  const component = (names: string[]) =>
    names
      .map((name) =>
        name === "instructions" ? (ja ? "指示文" : "Instr.") : name === "tools" ? (ja ? "ツール" : "Tools") : ja ? "スキル" : "Skill",
      )
      .join("+");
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
                <span className="block text-[10px] text-muted-foreground">{component(entry.components)}</span>
              </span>
            ))}
          </div>
        </div>
        {sources.map((source) => (
          <div key={source.key} className={row}>
            <div className="text-sm leading-tight text-foreground">
              {source.label}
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

/* ── Registry ───────────────────────────────────────────── */

const CHARTS = {
  "run-a-timeline": RunTimeline,
  "row-coverage": RowCoverage,
  "agent-runs": AgentRuns,
  "judge-agreement": JudgeAgreement,
  "component-lengths": ComponentLengths,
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
