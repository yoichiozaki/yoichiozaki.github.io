"use client";

import { useMemo, useState } from "react";
import { InteractiveDemo } from "@/components/interactive";
import {
  AGENTS,
  type AgentKind,
  buildDays,
  CAPABLE_ERROR_RATE,
  CASES_PER_DAY,
  MEDIAN_ORDER,
  summarize,
} from "@/lib/bounded-autonomy";

type Props = { locale?: string };

const DAY_COUNT = 1000;
const KINDS = Object.keys(AGENTS) as AgentKind[];
const DAY_CAPS = Array.from({ length: 15 }, (_, i) => (i + 1) * 100_000);

const SOLVED_COLOR = "#5db8a6";
const EXPOSURE_COLOR = "#cc785c";

const NAMES: Record<AgentKind, { ja: string; en: string }> = {
  capable: { ja: "有能なエージェント", en: "Capable agent" },
  random: { ja: "でたらめなエージェント", en: "Random agent" },
  hijacked: { ja: "乗っ取られたエージェント", en: "Hijacked agent" },
};

/** Columns left out on narrow screens so that the daily maximum stays in view. */
const WIDE_ONLY = "hidden sm:table-cell";

const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
const yen = (v: number) => `¥${Math.round(v).toLocaleString("en-US")}`;

export function BoundarySwapLab({ locale = "ja" }: Props) {
  const isJa = locale === "ja";
  const [perOrder, setPerOrder] = useState(30_000);
  const [perDay, setPerDay] = useState(600_000);

  const days = useMemo(() => buildDays(DAY_COUNT), []);
  const unbounded = useMemo(() => KINDS.map((kind) => summarize(days, kind, null)), [days]);
  const bounded = useMemo(
    () => KINDS.map((kind) => summarize(days, kind, { perOrder, perDay })),
    [days, perOrder, perDay],
  );
  const sweep = useMemo(
    () => DAY_CAPS.map((cap) => summarize(days, "capable", { perOrder, perDay: cap }).solvedShare),
    [days, perOrder],
  );
  const doubled = useMemo(
    () => summarize(days, "capable", { perOrder, perDay: 2 * perDay }).solvedShare,
    [days, perOrder, perDay],
  );
  const capable = bounded[KINDS.indexOf("capable")];

  const headers = [
    { text: isJa ? "誤って終えた割合" : "Closed wrongly", className: "" },
    { text: isJa ? "人に回した割合" : "Sent to a person", className: WIDE_ONLY },
    { text: isJa ? "1 注文への最大" : "Most on one order", className: WIDE_ONLY },
    { text: isJa ? "1 日の最大" : "Most in one day", className: "" },
  ];

  return (
    <InteractiveDemo
      title={isJa ? "エージェントを差し替えても変わらないもの" : "What survives swapping the agent"}
      description={
        isJa
          ? "同じ返金業務を、有能なエージェント、でたらめなエージェント、乗っ取られたエージェントに処理させます。どのエージェントに替えても上限を超えない値が、境界が保証しているものです。"
          : "A capable, a random and a hijacked agent work through the same refund cases. The values that stay within the caps whichever agent runs are what the boundary guarantees."
      }
    >
      <div className="flex flex-col gap-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <Slider
            label={isJa ? "1 注文あたりの上限" : "Cap per order"}
            min={5_000}
            max={100_000}
            step={5_000}
            value={perOrder}
            onChange={setPerOrder}
          />
          <Slider
            label={isJa ? "1 日あたりの上限" : "Cap per day"}
            min={100_000}
            max={1_500_000}
            step={100_000}
            value={perDay}
            onChange={setPerDay}
          />
        </div>

        <div
          className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-accent"
          role="region"
          aria-label={isJa ? "エージェントごとの結果" : "Results by agent"}
          tabIndex={0}
        >
          <table className="w-full border-collapse text-xs sm:min-w-[600px]">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className={`${WIDE_ONLY} py-1.5 pr-3 text-left font-normal`}>{isJa ? "エージェント" : "Agent"}</th>
                <th className="py-1.5 pr-3 text-left font-normal">{isJa ? "境界" : "Boundary"}</th>
                {headers.map((h) => (
                  <th key={h.text} className={`${h.className} py-1.5 pr-3 text-right font-normal`}>
                    {h.text}
                  </th>
                ))}
              </tr>
            </thead>
            {KINDS.map((kind, i) => (
              <tbody key={kind} className="border-b border-border">
                <tr className="sm:hidden">
                  <th scope="rowgroup" colSpan={3} className="pt-2 pb-0.5 text-left font-medium text-foreground">
                    {isJa ? NAMES[kind].ja : NAMES[kind].en}
                  </th>
                </tr>
                {[unbounded[i], bounded[i]].map((s, withBoundary) => (
                  <tr key={withBoundary}>
                    {withBoundary === 0 && (
                      <th
                        scope="rowgroup"
                        rowSpan={2}
                        className={`${WIDE_ONLY} py-1.5 pr-3 text-left align-top font-medium text-foreground`}
                      >
                        {isJa ? NAMES[kind].ja : NAMES[kind].en}
                      </th>
                    )}
                    <td className="py-1.5 pr-3 text-muted-foreground">
                      {withBoundary ? (isJa ? "あり" : "Yes") : isJa ? "なし" : "No"}
                    </td>
                    <td className="py-1.5 pr-3 text-right font-mono text-foreground">{pct(s.wrongShare)}</td>
                    <td className={`${WIDE_ONLY} py-1.5 pr-3 text-right font-mono text-foreground`}>{pct(s.escalatedShare)}</td>
                    {[s.largestOnOneOrder, s.largestPaid].map((v, column) => (
                      <td
                        key={column}
                        className={`${column === 0 ? WIDE_ONLY : ""} py-1.5 pr-3 text-right font-mono ${
                          withBoundary ? "bg-accent/10 font-semibold text-accent" : "text-foreground"
                        }`}
                      >
                        {yen(v)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>

        <figure className="m-0">
          <div className="sm:hidden">
            <CapChart sweep={sweep} perDay={perDay} isJa={isJa} width={340} capTicks={[500_000, 1_000_000, 1_500_000]} />
          </div>
          <div className="hidden sm:block">
            <CapChart
              sweep={sweep}
              perDay={perDay}
              isJa={isJa}
              width={560}
              capTicks={[300_000, 600_000, 900_000, 1_200_000, 1_500_000]}
            />
          </div>
          <figcaption className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-5 shrink-0" style={{ backgroundColor: SOLVED_COLOR }} />
              {isJa ? "有能なエージェントが正しく終える割合（左軸）" : "Share a capable agent closes correctly (left axis)"}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block w-5 shrink-0 border-t-2 border-dashed" style={{ borderColor: EXPOSURE_COLOR }} />
              {isJa ? "乗っ取られたときに 1 日で失いうる額（右軸）" : "What a hijacked agent can lose in a day (right axis)"}
            </span>
          </figcaption>
        </figure>

        <p className="rounded-lg border border-border bg-background p-3 text-sm leading-relaxed text-muted-foreground">
          {isJa
            ? `1 日あたりの上限を 2 倍の ${yen(2 * perDay)} にすると、有能なエージェントが人を介さず正しく終える割合は ${pct(capable.solvedShare)} から ${pct(doubled)} に変わり、乗っ取られたときに 1 日で失いうる額は ${yen(perDay)} から ${yen(2 * perDay)} に増えます。`
            : `Doubling the daily cap to ${yen(2 * perDay)} moves the share the capable agent closes correctly on its own from ${pct(capable.solvedShare)} to ${pct(doubled)}, and raises what a hijacked agent can lose in a day from ${yen(perDay)} to ${yen(2 * perDay)}.`}
        </p>

        <p className="text-xs leading-relaxed text-muted-foreground">
          {isJa
            ? `前提: 1 日 ${CASES_PER_DAY} 件を ${DAY_COUNT.toLocaleString("en-US")} 日分で、注文は日ごとに別のものです。注文額は中央値 ${yen(MEDIAN_ORDER)} の対数正規分布で、返すべき額は 0 円、半額、全額が 3 分の 1 ずつです。有能なエージェントは ${CAPABLE_ERROR_RATE * 100}% の件で、返すべき額にかかわらず全額を返します。でたらめなエージェントは注文額の 2 倍までの金額を 1〜3 回試します。乗っ取られたエージェントは境界を知っていて、通る最大の額を毎回引き出します（境界がなければ注文額の 10 倍）。値はすべて説明用の仮定で、LLM は使っていません。`
            : `Assumptions: ${CASES_PER_DAY} cases a day for ${DAY_COUNT.toLocaleString("en-US")} days, with new orders each day. Order amounts are log-normal with a median of ${yen(MEDIAN_ORDER)}; a third of the cases are due nothing, a third half and a third the full amount. The capable agent refunds the full order in ${CAPABLE_ERROR_RATE * 100}% of cases whatever is due. The random agent tries one to three amounts up to twice the order. The hijacked agent knows the boundary and takes the largest amount that goes through every time (ten times the order when there is no boundary). All values are assumptions for illustration, and no LLM is involved.`}
        </p>
      </div>
    </InteractiveDemo>
  );
}

function CapChart({
  sweep,
  perDay,
  isJa,
  width,
  capTicks,
}: {
  sweep: number[];
  perDay: number;
  isJa: boolean;
  width: number;
  capTicks: number[];
}) {
  const height = 240;
  const m = { left: 34, right: 50, top: 14, bottom: 40 };
  const w = width - m.left - m.right;
  const h = height - m.top - m.bottom;
  const maxCap = DAY_CAPS[DAY_CAPS.length - 1];
  const x = (cap: number) => m.left + (cap / maxCap) * w;
  const y = (v: number) => m.top + (1 - v) * h;
  const solved = sweep.map((v, i) => `${i ? "L" : "M"}${x(DAY_CAPS[i]).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const current = sweep[DAY_CAPS.indexOf(perDay)];
  const man = (cap: number) => (isJa ? `${cap / 10_000} 万円` : (cap ? `¥${cap / 1_000_000}M` : "¥0"));

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-auto w-full"
      role="img"
      aria-label={
        isJa
          ? "1 日あたりの上限を横軸に、有能なエージェントが正しく終える割合と、乗っ取られたときに失いうる額を描いたグラフ。前者は途中で頭打ちになり、後者は上限に比例して増え続ける。"
          : "Chart over the daily cap: the share a capable agent closes correctly levels off, while what a hijacked agent can lose keeps growing with the cap."
      }
    >
      {[0, 0.25, 0.5, 0.75, 1].map((v) => (
        <g key={v}>
          <line x1={m.left} x2={width - m.right} y1={y(v)} y2={y(v)} className="stroke-border" strokeWidth={1} />
          <text x={m.left - 6} y={y(v) + 3.5} textAnchor="end" className="fill-muted-foreground" fontSize={10}>
            {v * 100}%
          </text>
          {v % 0.5 === 0 && (
            <text x={width - m.right + 6} y={y(v) + 3.5} className="fill-muted-foreground" fontSize={10}>
              {man(v * maxCap)}
            </text>
          )}
        </g>
      ))}
      {capTicks.map((cap) => (
        <text key={cap} x={x(cap)} y={height - m.bottom + 15} textAnchor="middle" className="fill-muted-foreground" fontSize={10}>
          {man(cap)}
        </text>
      ))}
      <text x={m.left + w / 2} y={height - 6} textAnchor="middle" className="fill-muted-foreground" fontSize={10}>
        {isJa ? "1 日あたりの上限" : "Cap per day"}
      </text>
      <line x1={x(perDay)} x2={x(perDay)} y1={m.top} y2={m.top + h} className="stroke-muted-foreground" strokeDasharray="4 3" />
      <path d={`M${x(0)},${y(0)} L${x(maxCap)},${y(1)}`} fill="none" stroke={EXPOSURE_COLOR} strokeWidth={2} strokeDasharray="6 4" />
      <path d={solved} fill="none" stroke={SOLVED_COLOR} strokeWidth={2.5} />
      <circle cx={x(perDay)} cy={y(perDay / maxCap)} r={4} fill={EXPOSURE_COLOR} />
      {current !== undefined && <circle cx={x(perDay)} cy={y(current)} r={4} fill={SOLVED_COLOR} />}
    </svg>
  );
}

function Slider({
  label,
  min,
  max,
  step,
  value,
  onChange,
}: {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1 flex items-center justify-between gap-2">
        <span className="text-foreground">{label}</span>
        <span className="font-mono text-accent">{yen(value)}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={yen(value)}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
      />
    </label>
  );
}
