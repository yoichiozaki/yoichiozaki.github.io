"use client";

import { useState } from "react";
import { InteractiveDemo } from "@/components/interactive";
import {
  cappedDelegationLoss,
  FIXED_RULE_LOSS,
  fullDelegationLoss,
  optimalCap,
} from "@/lib/bounded-autonomy";

type Props = { locale?: string };

const FIXED = "#8e8b82";
const FULL = "#cc785c";
const CAPPED = "#5db8a6";
const MAX_BIAS = 0.6;
const MAX_LOSS = 0.2;
const CURVE = Array.from({ length: 61 }, (_, i) => (i / 60) * MAX_BIAS);
/** Below this bias full delegation beats the fixed rule: b² < 1/12. */
const FULL_BEATS_FIXED = Math.sqrt(FIXED_RULE_LOSS);

const SIZE = { width: 280, height: 242 };
const M = { left: 36, right: 10, top: 24, bottom: 34 };
const W = SIZE.width - M.left - M.right;
const H = SIZE.height - M.top - M.bottom;

export function DelegationWidthLab({ locale = "ja" }: Props) {
  const isJa = locale === "ja";
  const [bias, setBias] = useState(0.3);
  const cap = optimalCap(bias);

  const rows = [
    { name: isJa ? "前もって 1 つに決める" : "Fixed in advance", loss: FIXED_RULE_LOSS, color: FIXED },
    { name: isJa ? "丸ごと任せる" : "Full delegation", loss: fullDelegationLoss(bias), color: FULL },
    { name: isJa ? "上限をつけて任せる" : "Delegation with a cap", loss: cappedDelegationLoss(bias), color: CAPPED },
  ];

  const reading =
    bias === 0
      ? isJa
        ? "ずれがなければ、上限をつける理由はありません。丸ごと任せるのが最善です。"
        : "With no bias there is no reason for a cap: full delegation is best."
      : bias < FULL_BEATS_FIXED
        ? isJa
          ? "丸ごと任せても前もって決めるより損失は小さく、上限をつければさらに小さくなります。"
          : "Full delegation already beats a fixed action, and a cap lowers the loss further."
        : bias < 0.5
          ? isJa
            ? "丸ごと任せると前もって決めるより損失が大きくなりますが、上限をつければ前もって決めるより小さくなります。"
            : "Full delegation is worse than a fixed action, yet delegation with a cap is still better than both."
          : isJa
            ? "ずれが大きすぎて、任せる利点がなくなりました。最善の上限は、前もって決める値と同じです。"
            : "The bias is too large for delegation to help: the best cap equals the fixed action.";

  return (
    <InteractiveDemo
      title={isJa ? "判断のずれと、任せる幅" : "Bias and how much to delegate"}
      description={
        isJa
          ? "状況は実行時にエージェントだけが知り、エージェントは望ましい行動より b だけ大きく動きます。b を変えて、3 つの任せ方の損失を比べてください。"
          : "Only the agent learns the situation at run time, and it acts b higher than you would want. Change b to compare the loss of three ways to delegate."
      }
    >
      <div className="flex flex-col gap-5">
        <label className="block text-sm">
          <span className="mb-1 flex items-center justify-between gap-2">
            <span className="text-foreground">{isJa ? "エージェントの判断のずれ b" : "Bias of the agent, b"}</span>
            <span className="font-mono text-accent">{bias.toFixed(2)}</span>
          </span>
          <input
            type="range"
            min={0}
            max={MAX_BIAS}
            step={0.05}
            value={bias}
            onChange={(e) => setBias(Number(e.target.value))}
            className="w-full"
          />
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <Plot
            title={isJa ? "状況ごとの行動" : "Action in each situation"}
            xLabel={isJa ? "状況 θ" : "situation θ"}
            yLabel={isJa ? "行動" : "action"}
            xTicks={[0, 0.5, 1]}
            yTicks={[0, 0.5, 1]}
            xMax={1}
            yMax={1.6}
            label={
              isJa
                ? `状況 θ に対する行動。望ましい行動は θ、エージェントの行動は θ + ${bias.toFixed(2)}、上限をつけると ${cap.toFixed(2)} で止まる。`
                : `Action against situation θ. The wanted action is θ, the agent's is θ + ${bias.toFixed(2)}, and with the cap it stops at ${cap.toFixed(2)}.`
            }
          >
            {(x, y) => (
              <>
                <Line points={[[0, 0], [1, 1]]} x={x} y={y} className="stroke-foreground" dash="2 3" />
                <Line points={[[0, 0.5], [1, 0.5]]} x={x} y={y} color={FIXED} />
                <Line points={[[0, bias], [1, 1 + bias]]} x={x} y={y} color={FULL} />
                <Line
                  points={[[0, Math.min(bias, cap)], [Math.max(0, cap - bias), cap], [1, cap]]}
                  x={x}
                  y={y}
                  color={CAPPED}
                  strokeWidth={3}
                />
              </>
            )}
          </Plot>
          <Plot
            title={isJa ? "ずれごとの損失" : "Loss for each bias"}
            xLabel={isJa ? "ずれ b" : "bias b"}
            yLabel={isJa ? "損失" : "loss"}
            xTicks={[0, 0.2, 0.4, 0.6]}
            yTicks={[0, 0.1, 0.2]}
            xMax={MAX_BIAS}
            yMax={MAX_LOSS}
            label={
              isJa
                ? "ずれ b に対する損失。上限をつけて任せる線は、前もって決める線と丸ごと任せる線のどちらよりも下にある。"
                : "Loss against bias b. The line for delegation with a cap lies below both the fixed action and full delegation."
            }
          >
            {(x, y) => (
              <>
                <Line points={CURVE.map((b) => [b, FIXED_RULE_LOSS])} x={x} y={y} color={FIXED} />
                <Line
                  points={CURVE.filter((b) => fullDelegationLoss(b) <= MAX_LOSS).map((b) => [b, fullDelegationLoss(b)])}
                  x={x}
                  y={y}
                  color={FULL}
                />
                <Line points={CURVE.map((b) => [b, cappedDelegationLoss(b)])} x={x} y={y} color={CAPPED} strokeWidth={3} />
                <line x1={x(bias)} x2={x(bias)} y1={M.top} y2={M.top + H} className="stroke-muted-foreground" strokeDasharray="4 3" />
                {rows
                  .filter((r) => r.loss <= MAX_LOSS)
                  .map((r) => (
                    <circle key={r.name} cx={x(bias)} cy={y(r.loss)} r={4} fill={r.color} />
                  ))}
              </>
            )}
          </Plot>
        </div>

        <ul className="flex flex-col gap-1.5 text-sm">
          {rows.map((r) => (
            <li key={r.name} className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-foreground">
                <span className="inline-block h-1 w-5 rounded" style={{ backgroundColor: r.color }} />
                {r.name}
              </span>
              <span className="font-mono text-foreground">{r.loss.toFixed(3)}</span>
            </li>
          ))}
          <li className="flex items-center gap-2 text-muted-foreground">
            <span className="inline-block w-5 shrink-0 border-t-2 border-dotted border-foreground" />
            {isJa ? "望ましい行動（1 つ目の図の点線）" : "The wanted action (dotted line in the first chart)"}
          </li>
        </ul>

        <p className="rounded-lg border border-border bg-background p-3 text-sm leading-relaxed text-muted-foreground">
          {reading}
        </p>

        <p className="text-xs leading-relaxed text-muted-foreground">
          {isJa
            ? "前提: 状況 θ は 0 から 1 の一様分布で、望ましい行動は θ。損失は行動と θ の差の 2 乗の期待値です。前もって決めるなら 1/2 が最善で損失は 1/12、丸ごと任せると b²、上限を 1 − b に置いて任せると b² − 4b³/3 になります（b < 1/2）。"
            : "Assumptions: the situation θ is uniform between 0 and 1 and the wanted action is θ. The loss is the expected squared distance between the action and θ. The best fixed action is 1/2, with a loss of 1/12; full delegation loses b²; delegation with a cap at 1 − b loses b² − 4b³/3 (for b < 1/2)."}
        </p>
      </div>
    </InteractiveDemo>
  );
}

type Scale = (v: number) => number;

function Plot({
  title,
  xLabel,
  yLabel,
  xTicks,
  yTicks,
  xMax,
  yMax,
  label,
  children,
}: {
  title: string;
  xLabel: string;
  yLabel: string;
  xTicks: number[];
  yTicks: number[];
  xMax: number;
  yMax: number;
  label: string;
  children: (x: Scale, y: Scale) => React.ReactNode;
}) {
  const x: Scale = (v) => M.left + (v / xMax) * W;
  const y: Scale = (v) => M.top + (1 - v / yMax) * H;
  return (
    <figure className="m-0">
      <figcaption className="mb-1 text-xs text-muted-foreground">{title}</figcaption>
      <svg viewBox={`0 0 ${SIZE.width} ${SIZE.height}`} className="h-auto w-full" role="img" aria-label={label}>
        {yTicks.map((t) => (
          <g key={t}>
            <line x1={M.left} x2={M.left + W} y1={y(t)} y2={y(t)} className="stroke-border" />
            <text x={M.left - 5} y={y(t) + 3.5} textAnchor="end" className="fill-muted-foreground" fontSize={10}>
              {t}
            </text>
          </g>
        ))}
        {xTicks.map((t) => (
          <text key={t} x={x(t)} y={M.top + H + 14} textAnchor="middle" className="fill-muted-foreground" fontSize={10}>
            {t}
          </text>
        ))}
        <text x={M.left + W / 2} y={SIZE.height - 5} textAnchor="middle" className="fill-muted-foreground" fontSize={10}>
          {xLabel}
        </text>
        <text x={M.left - 5} y={11} textAnchor="end" className="fill-muted-foreground" fontSize={10}>
          {yLabel}
        </text>
        {children(x, y)}
      </svg>
    </figure>
  );
}

function Line({
  points,
  x,
  y,
  color,
  className,
  dash,
  strokeWidth = 2,
}: {
  points: Array<[number, number]>;
  x: Scale;
  y: Scale;
  color?: string;
  className?: string;
  dash?: string;
  strokeWidth?: number;
}) {
  return (
    <path
      d={points.map(([px, py], i) => `${i ? "L" : "M"}${x(px).toFixed(1)},${y(py).toFixed(1)}`).join(" ")}
      fill="none"
      stroke={color}
      className={className}
      strokeWidth={strokeWidth}
      strokeDasharray={dash}
    />
  );
}
