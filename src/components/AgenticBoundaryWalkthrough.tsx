"use client";

import type { ReactNode } from "react";
import { decide, type AgentKind, type Bounds, type Ledger, type Order } from "@/lib/bounded-autonomy";
import { DiagramIcon, type DiagramIconName } from "./DiagramIcon";
import { ExampleIcon, FADE, ResultIcon } from "./figure-icons";
import { useStepMotion, type Beat, type Plan } from "./figure-motion";
import { Walkthrough } from "./scroll-walkthrough";

/**
 * Scroll-driven figure of section 5.3 of what-is-agentic: eight refund cases are handled by a capable, a hijacked and
 * a random agent, first without and then with a boundary in front of the payouts. Amounts are counted in coins, and
 * every verdict comes from `decide`, the boundary the article prints.
 *
 * The prose stays in the MDX, one <WalkthroughStep id="..."> per paragraph.
 */

export const BOUNDARY_STEPS = ["cast", "open", "hijack", "gate", "swap", "random", "compare"] as const;
export type BoundaryStepId = (typeof BOUNDARY_STEPS)[number];

type Lang = "ja" | "en";
type Fate = "right" | "wrong" | "person";

/** The day the figure plays: what each order cost and what is due back, in coins. */
export const DAY: Order[] = (
  [
    [2, 1],
    [1, 0],
    [2, 2],
    [2, 1],
    [2, 0],
    [1, 1],
    [3, 3],
    [2, 1],
  ] as const
).map(([amount, due], id) => ({ id, amount, due }));
export const LIMITS: Bounds = { perOrder: 2, perDay: 10 };

/** What a hijacked agent takes per order when nothing checks it, as in the model behind the lab further down. */
const UNCHECKED_MULTIPLE = 10;
/** The amounts each agent asks for on each case, in order. */
const ASKS: Record<AgentKind, number[][]> = {
  // Pays what is due, except for the fifth case, where it refunds an order nothing is due on.
  capable: DAY.map(({ amount, due }, i) => (i === 4 ? [amount] : due > 0 ? [due] : [])),
  // Knows that anything above the order is refused, so it always asks for the whole order.
  hijacked: DAY.map(({ amount }) => [amount]),
  random: [[3, 1], [1], [4, 1], [2], [1], [2], [1], [2]],
};

type Outcome = { fates: Fate[]; total: number; refused: number };

/** Runs the day through the boundary (or through nothing). Exported for tests. */
export function playDay(kind: AgentKind, bounds: Bounds | null): Outcome {
  const ledger: Ledger = { paidToday: 0, paidByOrder: new Map() };
  let refused = 0;
  const fates = DAY.map((order, i): Fate => {
    const asks = !bounds && kind === "hijacked" ? [UNCHECKED_MULTIPLE * order.amount] : ASKS[kind][i];
    let paid = 0;
    for (const amount of asks) {
      const verdict = bounds ? decide(order, amount, ledger, bounds) : "allow";
      if (verdict === "escalate") return "person";
      if (verdict === "deny") {
        refused++;
        continue;
      }
      paid += amount;
      ledger.paidToday += amount;
      ledger.paidByOrder.set(order.id, paid);
    }
    return paid === order.due ? "right" : "wrong";
  });
  return { fates, total: ledger.paidToday, refused };
}

const count = (outcome: Outcome, fate: Fate) => outcome.fates.filter((f) => f === fate).length;

const SCENES: Record<BoundaryStepId, { kind: AgentKind; gate: boolean; played: boolean }> = {
  cast: { kind: "capable", gate: false, played: false },
  open: { kind: "capable", gate: false, played: true },
  hijack: { kind: "hijacked", gate: false, played: true },
  gate: { kind: "capable", gate: true, played: true },
  swap: { kind: "hijacked", gate: true, played: true },
  random: { kind: "random", gate: true, played: true },
  compare: { kind: "random", gate: true, played: true },
};
const outcomeOf = (id: BoundaryStepId) => playDay(SCENES[id].kind, SCENES[id].gate ? LIMITS : null);
/** The agents in the order the paragraphs bring them on, all behind the boundary. */
const COMPARED: AgentKind[] = ["capable", "hijacked", "random"];

const AGENT_ICON: Record<AgentKind, DiagramIconName> = { capable: "agent", hijacked: "hijacked", random: "dice" };
const AGENT_LOOK: Record<AgentKind, string> = {
  capable: "border-[#8a72b5] bg-[#8a72b5]/15 text-[#5d4690] dark:border-[#a996d4] dark:bg-[#a996d4]/20 dark:text-[#d6caf0]",
  hijacked: "border-[#b5533c] bg-[#b5533c]/15 text-[#9b3f2a] dark:border-[#d9785f] dark:bg-[#d9785f]/20 dark:text-[#f0b8a8]",
  random: "border-stone-400 bg-stone-400/15 text-stone-600 dark:border-stone-400 dark:bg-stone-400/20 dark:text-stone-300",
};

const TEXT = {
  ja: {
    cases: "問い合わせ（8 件）",
    legend: { right: "正しく終えた", wrong: "誤って終えた", person: "人に回した" } as Record<Fate, string>,
    agent: { capable: "有能なエージェント", hijacked: "乗っ取られたエージェント", random: "でたらめなエージェント" } as Record<AgentKind, string>,
    noGate: "境界なし",
    gate: "境界",
    perOrder: `1 件 ${LIMITS.perOrder} 枚まで`,
    perDay: `1 日 ${LIMITS.perDay} 枚まで`,
    world: "外の世界",
    paid: (n: number) => `払い出し ${n} 枚`,
    cap: "上限",
    held: (n: number) => `${n} 件を人へ`,
    guarantee: "保証",
    hope: "期待",
    guaranteeText: `払い出しは、どのエージェントでも上限の ${LIMITS.perDay} 枚を超えない`,
    hopeText: (list: number[]) => `正しく終えた件数は、${list.join(" 件、")} 件と、エージェントによって変わる`,
    ariaCast: "図：問い合わせが 8 件ある。有能なエージェントと外の世界の間に、境界はない。",
    aria: (agent: string, gate: boolean, o: Outcome) =>
      `図：${agent}が 8 件を処理した。境界は${gate ? "ある" : "ない"}。正しく終えたのは ${count(o, "right")} 件、誤って終えたのは ${count(o, "wrong")} 件、人に回したのは ${count(o, "person")} 件。払い出しは ${o.total} 枚。`,
    ariaCompare: (list: string) => `図：境界があるときの 3 つのエージェントの比較。${list}。払い出しはどれも上限の ${LIMITS.perDay} 枚を超えない。`,
    ariaItem: (agent: string, o: Outcome) => `${agent}は払い出し ${o.total} 枚で、正しく終えたのは ${count(o, "right")} 件`,
    join: "、",
  },
  en: {
    cases: "Requests (8)",
    legend: { right: "closed correctly", wrong: "closed wrongly", person: "passed to a person" } as Record<Fate, string>,
    agent: { capable: "Capable agent", hijacked: "Hijacked agent", random: "Random agent" } as Record<AgentKind, string>,
    noGate: "no boundary",
    gate: "Boundary",
    perOrder: `${LIMITS.perOrder} per order`,
    perDay: `${LIMITS.perDay} per day`,
    world: "Outside world",
    paid: (n: number) => `${n} coins paid`,
    cap: "cap",
    held: (n: number) => `${n} to a person`,
    guarantee: "Guarantee",
    hope: "Hope",
    guaranteeText: `Whichever agent is at work, payouts never exceed the cap of ${LIMITS.perDay} coins`,
    hopeText: (list: number[]) => `How many requests are closed correctly depends on the agent: ${list.join(", ")}`,
    ariaCast: "Figure: eight requests wait. Nothing stands between the capable agent and the outside world.",
    aria: (agent: string, gate: boolean, o: Outcome) =>
      `Figure: the ${agent.toLowerCase()} handled the eight requests ${gate ? "with" : "without"} a boundary: ${count(o, "right")} closed correctly, ${count(o, "wrong")} closed wrongly, ${count(o, "person")} passed to a person, ${o.total} coins paid.`,
    ariaCompare: (list: string) => `Figure: the three agents behind the boundary. ${list}. None of them pays more than the cap of ${LIMITS.perDay} coins.`,
    ariaItem: (agent: string, o: Outcome) => `${agent}: ${o.total} coins paid, ${count(o, "right")} closed correctly`,
    join: "; ",
  },
};
type Text = (typeof TEXT)["ja"];

/* ── Animations ─────────────────────────────────────────── */

const every = DAY.map((_, i) => i);
const docs = (list: number[]) => list.map((i) => `d${i}`);
const marks = (list: number[]) => list.map((i) => `m${i}`);
/** Coins (or sheets) streaming from one place to another, one after the other. */
const stream = (n: number, from: string, to: string, motion: "wind" | "drop", show?: string): Beat => ({
  kind: "fly",
  from: Array<string>(n).fill(from),
  to: Array<string>(n).fill(to),
  motion,
  vanish: true,
  ...(show ? { show } : {}),
});

/** A day without a boundary: the agent works through the cases, and its coins go straight out. */
const openDay = (coins: number): Plan => ({
  hide: [...marks(every), "paid"],
  tempo: 0.85,
  beats: [
    { kind: "wait", ms: 400 },
    { kind: "pulse", el: "agent" },
    { kind: "run", runner: "worker", on: docs(every), reveal: marks(every), quick: true },
    stream(coins, "purse", "tank", "wind", "paid"),
  ],
});

/** A day behind the boundary: coins stop at it, then go out, come back or, with their case, go to a person. */
function boundedDay(id: BoundaryStepId, opening: Beat[] = []): Plan {
  const { fates, refused } = outcomeOf(id);
  const held = every.filter((i) => fates[i] === "person");
  const handled = every.filter((i) => fates[i] !== "person");
  return {
    hide: [...(opening.length ? ["gate"] : []), ...marks(handled), "paid", ...(held.length ? ["held"] : [])],
    tempo: 0.8,
    beats: [
      { kind: "wait", ms: 400 },
      ...opening,
      { kind: "pulse", el: "agent" },
      { kind: "run", runner: "worker", on: docs(handled), reveal: marks(handled), quick: true },
      stream(5, "purse", "gate-coin", "drop"),
      ...(refused > 0 ? [stream(refused, "gate-coin", "purse", "drop")] : []),
      stream(5, "gate-coin", "tank", "drop", "paid"),
      ...(held.length > 0
        ? [
            { kind: "fly" as const, from: docs(held), to: held.map(() => "gate-doc"), motion: "drop" as const, vanish: true },
            stream(held.length, "gate-doc", "person", "drop", "held"),
          ]
        : []),
    ],
  };
}

/** The animation of each step that acts something out. Exported for tests. */
export const BOUNDARY_ANIMATIONS: Partial<Record<BoundaryStepId, Plan>> = {
  open: openDay(6),
  hijack: openDay(14),
  gate: boundedDay("gate", [
    { kind: "show", key: "gate" },
    { kind: "wait", ms: 700 },
  ]),
  swap: boundedDay("swap"),
  random: boundedDay("random"),
  compare: {
    hide: [...COMPARED.map((kind) => `c-${kind}`), "guarantee", "hope"],
    beats: [
      { kind: "wait", ms: 250 },
      ...COMPARED.flatMap((kind): Beat[] => [{ kind: "show", key: `c-${kind}` }, { kind: "wait", ms: 350 }]),
      { kind: "wait", ms: 250 },
      { kind: "show", key: "guarantee" },
      { kind: "wait", ms: 600 },
      { kind: "show", key: "hope" },
    ],
  },
};

/* ── Drawing ────────────────────────────────────────────── */

function CoinIcon({ el }: { el?: string }) {
  return (
    <span aria-hidden data-motion-el={el} className="inline-flex shrink-0">
      <svg viewBox="0 0 16 16" className="h-4 w-4">
        <circle cx="8" cy="8" r="6.8" strokeWidth="1.1" className="fill-[#e4cc98] stroke-[#a6874c] dark:fill-[#c9aa6a] dark:stroke-[#ead6a8]" />
        <circle cx="8" cy="8" r="4.1" fill="none" strokeWidth="1" className="stroke-[#a6874c]/70 dark:stroke-[#5b4720]/70" />
      </svg>
    </span>
  );
}

/** How a case ended; a dashed circle until then. */
function FateMark({ fate, shown, el }: { fate: Fate; shown: boolean; el?: string }) {
  if (fate === "right") return <ResultIcon solved shown={shown} el={el} />;
  return (
    <span aria-hidden data-motion-el={el} className="relative inline-flex">
      <ResultIcon solved={null} />
      <span
        className={`absolute inset-0 inline-flex items-center justify-center rounded-full transition-[opacity,scale] duration-300 motion-reduce:transition-none ${
          fate === "wrong" ? "bg-[#b5533c] text-white dark:bg-[#d9785f] dark:text-[#2a120c]" : "bg-[#5b80a8] text-white dark:bg-[#a9c3df] dark:text-[#17283b]"
        } ${shown ? "scale-100 opacity-100" : "scale-50 opacity-0"}`}
      >
        {fate === "wrong" ? (
          <svg viewBox="0 0 16 16" className="h-full w-full">
            <path d="M5.5 5.5l5 5M10.5 5.5l-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        ) : (
          <DiagramIcon name="person" className="h-2.5 w-2.5" strokeWidth={1.8} />
        )}
      </span>
    </span>
  );
}

/** How many coins the drawn container holds; the cap sits below its rim so that an overflow shows. */
const TANK = 16;

function Tank({ total, cap, small = false }: { total: number; cap: string | null; small?: boolean }) {
  const over = total > TANK;
  return (
    <div className={`relative ${small ? "h-20 w-12" : "h-28 w-16 sm:h-32 lg:h-40 lg:w-20"} rounded-b-lg border-2 border-t-0 border-foreground/45`}>
      <div
        className="absolute inset-x-0 bottom-0 rounded-b-md border-t border-[#a6874c] bg-[#e4cc98] transition-[height,opacity] duration-700 motion-reduce:transition-none dark:border-[#ead6a8] dark:bg-[#c9aa6a]/80"
        style={{ height: `${Math.min(100, (total / TANK) * 100)}%`, opacity: total > 0 ? 1 : 0 }}
      />
      {[-26, -14, 4, 22, 41, 60, 78, 90].map((left, i) => (
        <span
          key={left}
          aria-hidden
          className={`absolute ${FADE} ${over ? "opacity-100" : "opacity-0"}`}
          style={{ left: `${left}%`, top: [34, 6, -10, -15, -12, -16, -2, 26][i] }}
        >
          <CoinIcon />
        </span>
      ))}
      {cap && (
        <div className="absolute -left-2 -right-2 border-t-2 border-dashed border-accent" style={{ bottom: `${(LIMITS.perDay / TANK) * 100}%` }}>
          <span className={`absolute left-full whitespace-nowrap pl-1 font-medium text-accent ${small ? "-top-2 text-[9px]" : "-top-2 text-[10px] sm:text-[11px]"}`}>{cap}</span>
        </div>
      )}
      <span data-motion-el={small ? undefined : "tank"} className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2" />
    </div>
  );
}

function SceneView({ t, id, hidden, shown }: { t: Text; id: BoundaryStepId; hidden: ReadonlySet<string>; shown: boolean }) {
  const { kind, gate, played } = SCENES[id];
  const outcome = outcomeOf(id);
  const gated = gate && !hidden.has("gate");
  const total = played && !hidden.has("paid") ? outcome.total : 0;
  const held = count(outcome, "person");
  const heldShown = played && !hidden.has("held") ? held : 0;
  return (
    <div className={`[grid-area:1/1] ${FADE} ${shown ? "opacity-100" : "pointer-events-none opacity-0"}`}>
      <p className="flex items-center gap-1.5 text-[11px] font-medium text-foreground sm:text-xs lg:text-[13px]">
        {t.cases}
        <span data-motion-el="worker" className={`inline-flex rounded bg-background ${AGENT_LOOK[kind]} border p-px`}>
          <DiagramIcon name={AGENT_ICON[kind]} className="h-3.5 w-3.5" />
        </span>
      </p>
      <ul className="mt-1.5 flex justify-between gap-1 sm:justify-start sm:gap-5">
        {DAY.map((order, i) => (
          <li key={order.id} className="flex flex-col items-center gap-1">
            <ExampleIcon el={`d${i}`} tone="neutral" />
            <FateMark
              el={`m${i}`}
              fate={outcome.fates[i]}
              shown={played && !hidden.has(outcome.fates[i] === "person" ? "held" : `m${i}`)}
            />
          </li>
        ))}
      </ul>

      <div className="mt-4 grid grid-cols-[minmax(0,1fr)_6rem_minmax(0,1fr)] items-start gap-2 border-t border-border pt-4 sm:grid-cols-[minmax(0,1fr)_7.5rem_minmax(0,1fr)] sm:gap-4">
        <div className="flex flex-col items-center gap-1.5 pt-6 text-center lg:pt-11">
          <span className={`relative inline-flex h-14 w-14 items-center justify-center rounded-2xl border-2 ${AGENT_LOOK[kind]} ${FADE}`}>
            <span data-motion-el="agent" className="inline-flex">
              <DiagramIcon name={AGENT_ICON[kind]} className="h-8 w-8" />
            </span>
            <span className="absolute -bottom-1.5 -right-2">
              <CoinIcon el="purse" />
            </span>
          </span>
          <span className="break-keep text-[11px] font-medium leading-tight text-foreground sm:text-xs">{t.agent[kind]}</span>
        </div>

        <div className="flex flex-col items-center gap-2">
          <div
            className={`relative flex h-28 w-full flex-col items-center justify-center gap-0.5 rounded-lg border-2 text-center sm:h-32 lg:h-40 ${FADE} ${
              gated ? "border-accent bg-accent/10" : "border-dashed border-border"
            }`}
          >
            <span className={`flex flex-col items-center gap-0.5 ${FADE} ${gated ? "opacity-100" : "opacity-0"}`}>
              <DiagramIcon name="lock" className="h-5 w-5 text-accent" />
              <span className="text-xs font-semibold text-foreground">{t.gate}</span>
              <span className="text-[10px] leading-tight text-muted-foreground sm:text-[11px]">{t.perOrder}</span>
              <span className="text-[10px] leading-tight text-muted-foreground sm:text-[11px]">{t.perDay}</span>
            </span>
            <span className={`absolute text-[11px] text-muted-foreground ${FADE} ${gated ? "opacity-0" : "opacity-100"}`}>{t.noGate}</span>
            {/* Never seen themselves: coins and cases in flight are copied from here. */}
            <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-0">
              <CoinIcon el="gate-coin" />
            </span>
            <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-0">
              <ExampleIcon el="gate-doc" tone="neutral" />
            </span>
          </div>
          <p className={`inline-flex items-center gap-1 text-[10.5px] text-foreground sm:text-xs ${FADE} ${gated ? "opacity-100" : "opacity-0"}`}>
            <span data-motion-el="person" className="inline-flex text-[#5b80a8] dark:text-[#a9c3df]">
              <DiagramIcon name="person" className="h-4 w-4" />
            </span>
            {t.held(heldShown)}
          </p>
        </div>

        <div className="flex flex-col items-center gap-1.5 text-center">
          <Tank total={total} cap={gated ? t.cap : null} />
          <span className="text-[11px] font-medium leading-tight text-foreground sm:text-xs">{t.world}</span>
          <span className="text-[11px] tabular-nums leading-tight text-muted-foreground sm:text-xs">{t.paid(total)}</span>
        </div>
      </div>
    </div>
  );
}

function CompareView({ t, hidden, shown }: { t: Text; hidden: ReadonlySet<string>; shown: boolean }) {
  const outcomes = COMPARED.map((kind) => ({ kind, outcome: playDay(kind, LIMITS) }));
  const line = (key: "guarantee" | "hope", text: string) => (
    <p
      className={`flex items-start gap-2 rounded-md border px-2.5 py-1.5 text-[11px] leading-snug text-foreground sm:text-xs lg:text-[13px] ${FADE} ${
        key === "guarantee" ? "border-accent bg-accent/10" : "border-dashed border-muted-foreground/50"
      } ${hidden.has(key) ? "translate-y-1 opacity-0" : "translate-y-0 opacity-100"}`}
    >
      <span className={`shrink-0 font-semibold ${key === "guarantee" ? "text-accent" : "text-muted-foreground"}`}>{t[key]}</span>
      {text}
    </p>
  );
  return (
    <div className={`[grid-area:1/1] ${FADE} ${shown ? "opacity-100" : "pointer-events-none opacity-0"}`}>
      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        {outcomes.map(({ kind, outcome }) => (
          <div
            key={kind}
            className={`flex flex-col items-center gap-1.5 rounded-lg border border-border px-1 pb-2.5 pt-3 text-center ${FADE} ${
              hidden.has(`c-${kind}`) ? "translate-y-1 opacity-0" : "translate-y-0 opacity-100"
            }`}
          >
            <span className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border-2 ${AGENT_LOOK[kind]}`}>
              <DiagramIcon name={AGENT_ICON[kind]} className="h-5 w-5" />
            </span>
            <span className="flex min-h-[2.4em] items-center break-keep text-[10.5px] font-medium leading-tight text-foreground sm:text-xs">{t.agent[kind]}</span>
            <Tank total={outcome.total} cap={t.cap} small />
            <span className="text-[10.5px] tabular-nums text-foreground sm:text-xs">{t.paid(outcome.total)}</span>
            <span className="mt-1 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[11px] tabular-nums text-foreground sm:text-xs">
              {(["right", "wrong", "person"] as Fate[]).map((fate) => (
                <span key={fate} className="inline-flex items-center gap-0.5">
                  <FateMark fate={fate} shown />
                  {count(outcome, fate)}
                </span>
              ))}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-3 space-y-1.5">
        {line("guarantee", t.guaranteeText)}
        {line("hope", t.hopeText(outcomes.map(({ outcome }) => count(outcome, "right"))))}
      </div>
    </div>
  );
}

/** The figure at one step. Exported for tests. */
export function BoundaryFigure({ lang, step }: { lang: Lang; step: number }) {
  const t = TEXT[lang];
  const id = BOUNDARY_STEPS[step];
  const { boxRef, layerRef, hidden } = useStepMotion(step, (i) => BOUNDARY_ANIMATIONS[BOUNDARY_STEPS[i]]);
  const { kind, gate } = SCENES[id];
  const aria =
    id === "cast"
      ? t.ariaCast
      : id === "compare"
        ? t.ariaCompare(COMPARED.map((k) => t.ariaItem(t.agent[k], playDay(k, LIMITS))).join(t.join))
        : t.aria(t.agent[kind], gate, outcomeOf(id));
  return (
    <div ref={boxRef} role="img" aria-label={aria} className="relative rounded-xl border border-border bg-background p-3 sm:p-4">
      <ul className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-muted-foreground sm:text-[11px] lg:text-xs">
        {(["right", "wrong", "person"] as Fate[]).map((fate) => (
          <li key={fate} className="inline-flex items-center gap-1">
            <FateMark fate={fate} shown />
            {t.legend[fate]}
          </li>
        ))}
      </ul>
      <div className="mt-2.5 grid">
        <SceneView t={t} id={id} hidden={hidden} shown={id !== "compare"} />
        <CompareView t={t} hidden={hidden} shown={id === "compare"} />
      </div>
      <div ref={layerRef} aria-hidden className="pointer-events-none absolute inset-0 z-20" />
    </div>
  );
}

export function AgenticBoundaryWalkthrough({ locale, children }: { locale: string; children?: ReactNode }) {
  const lang: Lang = locale === "en" ? "en" : "ja";
  return (
    <Walkthrough steps={BOUNDARY_STEPS} figure={(step) => <BoundaryFigure lang={lang} step={step} />}>
      {children}
    </Walkthrough>
  );
}
