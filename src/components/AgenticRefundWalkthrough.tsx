"use client";

import { Fragment, type ReactNode } from "react";
import { DiagramIcon, type DiagramIconName } from "./DiagramIcon";
import { FADE, PenIcon, ResultIcon } from "./figure-icons";
import { names, useStepMotion, type Beat, type Plan } from "./figure-motion";
import { Walkthrough } from "./scroll-walkthrough";

/**
 * Scroll-driven figure of section 1.2 of what-is-agentic: one refund request goes to a workflow and to an agent, and
 * then the tool that finds the order breaks. A tile is one step of handling the request; its colour says who decided
 * the step and when: a person at design time (blue) or the machine at run time (purple).
 *
 * The prose stays in the MDX, one <WalkthroughStep id="..."> per paragraph.
 */

export const REFUND_STEPS = ["request", "design", "run", "break", "fix", "mix"] as const;
export type RefundStepId = (typeof REFUND_STEPS)[number];

type Lang = "ja" | "en";
type Lane = "workflow" | "agent";
type Decider = "person" | "machine";
type TileId = "search" | "policy" | "amount" | "refund" | "end" | "ask" | "parcel" | "judge" | "fixed";
type Tile = {
  id: TileId;
  by: Decider;
  mark?: "done" | "broken";
  /** Written into the second version of the workflow. */
  added?: boolean;
  /** Behind the step where the workflow stopped. */
  unreached?: boolean;
  /** What the tile was before the animation of the step changes it. */
  was?: { id: TileId; by: Decider };
};

const SLOTS = 6;
const steps = (by: Decider, ids: TileId[], extra: Partial<Tile> = {}): Tile[] => ids.map((id) => ({ id, by, ...extra }));

const DETOUR: Tile[] = [
  { id: "search", by: "machine", mark: "broken" },
  ...steps("machine", ["ask", "parcel", "policy", "refund", "end"], { mark: "done" }),
];

/** The steps in each lane as each paragraph ends. Exported for tests. */
export const LANES: Record<RefundStepId, Record<Lane, Tile[]>> = {
  request: { workflow: [], agent: [] },
  design: { workflow: steps("person", ["search", "policy", "amount", "refund", "end"]), agent: [] },
  run: {
    workflow: steps("person", ["search", "policy", "amount", "refund", "end"], { mark: "done" }),
    agent: steps("machine", ["search", "policy", "refund", "end"], { mark: "done" }),
  },
  break: {
    workflow: [
      { id: "search", by: "person", mark: "broken" },
      ...steps("person", ["policy", "amount", "refund", "end"], { unreached: true }),
    ],
    agent: DETOUR,
  },
  fix: {
    workflow: [
      { id: "search", by: "person", mark: "broken" },
      { id: "parcel", by: "person", mark: "done", added: true },
      ...steps("person", ["policy", "amount", "refund", "end"], { mark: "done" }),
    ],
    agent: DETOUR,
  },
  mix: {
    workflow: [
      { id: "search", by: "person" },
      { id: "judge", by: "machine", was: { id: "policy", by: "person" } },
      ...steps("person", ["amount", "refund", "end"]),
    ],
    agent: [
      ...steps("machine", ["search", "ask", "parcel", "policy"]),
      { id: "fixed", by: "person", was: { id: "refund", by: "machine" } },
      { id: "end", by: "machine" },
    ],
  },
};

const ICONS: Record<TileId, DiagramIconName> = {
  search: "search",
  policy: "criteria",
  amount: "calc",
  refund: "cost",
  end: "stop",
  ask: "query",
  parcel: "parcel",
  judge: "judge",
  fixed: "calc",
};
const TOOLS: TileId[] = ["search", "policy", "ask", "parcel", "refund"];

const TEXT = {
  ja: {
    legend: { person: "設計時に人が決めた手順", machine: "実行時に機械が決めた手順", open: "まだ決まっていない" },
    request: "依頼：割れて届いた皿の代金を返してほしい",
    developer: "開発者",
    lane: { workflow: "ワークフロー", agent: "エージェント" },
    goal: "目標：返金対応を終える",
    tools: "ツール",
    version: "第 2 版",
    // A label breaks only between its parts: where needed in Japanese, always in English.
    tiles: {
      search: ["注文を", "探す"],
      policy: ["規程を", "見る"],
      amount: ["額を", "計算する"],
      refund: ["返金", "する"],
      end: ["終える"],
      ask: ["客に", "尋ねる"],
      parcel: ["配送記録を", "見る"],
      judge: ["可否を", "判断する"],
      fixed: ["額は", "規則で固定"],
    } as Record<TileId, string[]>,
    status: {
      request: { workflow: "手順はまだない", agent: "手順はまだない" },
      design: { workflow: "開発者が手順を最後まで書いた", agent: "渡したのは目標とツールだけ" },
      run: { workflow: "書いてある手順をなぞる", agent: "次の手順を 1 つずつ決める" },
      break: { workflow: "1 つ目の手順で止まる", agent: "別の手順を選んで進む" },
      fix: { workflow: "開発者が手順を書き足した", agent: "誰も書き換えていない" },
      mix: { workflow: "1 か所だけ機械に任せる", agent: "1 か所だけ規則で固定する" },
    } as Record<RefundStepId, Record<Lane, string>>,
    aria: [
      "図：返金の依頼が届いた。ワークフローにもエージェントにも、手順はまだない。",
      "図：開発者がワークフローに 5 つの手順を書いた。注文を探す、規程を見る、額を計算する、返金する、終える。エージェントに渡したのは目標とツールだけで、手順の欄は空いている。",
      "図：ワークフローは 5 つの手順を順に終えた。エージェントは、注文を探す、規程を見る、返金する、終える、の 4 つをその場で決めて終えた。",
      "図：注文を探すツールが壊れた。ワークフローは 1 つ目の手順で止まった。エージェントは、客に尋ね、配送記録を見て、規程を見て、返金して終えた。",
      "図：開発者がワークフローに「配送記録を見る」を書き足し、最後まで進むようになった。エージェントの側は、誰も書き換えていない。",
      "図：ワークフローでは、返金の可否を判断する 1 か所だけが機械の決定に変わった。エージェントでは、返金の額を決める 1 か所だけが規則に変わった。",
    ],
  },
  en: {
    legend: { person: "decided by a person at design time", machine: "decided by the machine at run time", open: "still open" },
    request: "Request: refund a plate that arrived broken",
    developer: "Developer",
    lane: { workflow: "Workflow", agent: "Agent" },
    goal: "Goal: settle the refund request",
    tools: "Tools",
    version: "v2",
    tiles: {
      search: ["Find the", "order"],
      policy: ["Check the", "policy"],
      amount: ["Compute", "amount"],
      refund: ["Send the", "refund"],
      end: ["Finish"],
      ask: ["Ask the", "customer"],
      parcel: ["Check the", "shipment"],
      judge: ["Judge the", "claim"],
      fixed: ["Amount", "by rule"],
    } as Record<TileId, string[]>,
    status: {
      request: { workflow: "no steps yet", agent: "no steps yet" },
      design: { workflow: "the developer wrote every step", agent: "given only a goal and tools" },
      run: { workflow: "follows the written steps", agent: "decides each next step" },
      break: { workflow: "stops at the first step", agent: "picks other steps and goes on" },
      fix: { workflow: "the developer added a step", agent: "nobody rewrote anything" },
      mix: { workflow: "one step left to the machine", agent: "one step fixed by a rule" },
    } as Record<RefundStepId, Record<Lane, string>>,
    aria: [
      "Figure: a refund request has arrived. Neither the workflow nor the agent has any steps yet.",
      "Figure: the developer wrote five steps into the workflow: find the order, check the policy, compute the amount, send the refund, finish. The agent was given only a goal and tools; its step slots are empty.",
      "Figure: the workflow completed its five steps in order. The agent decided on four as it went: find the order, check the policy, send the refund, finish.",
      "Figure: the tool that finds orders is broken. The workflow stopped at its first step. The agent asked the customer, checked the shipment, checked the policy, sent the refund and finished.",
      "Figure: the developer added the step of checking the shipment to the workflow, which now runs to the end. On the agent's side nobody rewrote anything.",
      "Figure: in the workflow, one step, judging the claim, is now decided by the machine. In the agent, one step, the amount, is now set by a rule.",
    ],
  },
};
type Text = (typeof TEXT)["ja"];

const LOOK: Record<Decider, string> = {
  person:
    "border-[#5b80a8] bg-[#a9c3df]/30 text-[#33557c] dark:border-[#7f9fc2] dark:bg-[#7f9fc2]/20 dark:text-[#c5d8ec]",
  machine:
    "border-[#8a72b5] bg-[#8a72b5]/15 text-[#5d4690] dark:border-[#a996d4] dark:bg-[#a996d4]/20 dark:text-[#d6caf0]",
};

/* ── Animations ─────────────────────────────────────────── */

const written = (count: number) => names("w", count);
const marks = (prefix: string, count: number) => names(prefix, count).map((name) => `${name}m`);
/** The agent thinks, takes a tool (or decides to finish) and puts it in its next slot. */
const pick = (slot: number, from: string): Beat[] => [
  { kind: "pulse", el: "agent" },
  { kind: "fly", from: [from], to: [`a${slot}`], motion: "drop", shrink: 1, show: `a${slot}` },
  { kind: "show", key: `a${slot}m` },
];
const picks = (sources: string[]): Beat[] => sources.flatMap((from, slot) => pick(slot, from));

/** The animation of each step that acts something out. Exported for tests. */
export const REFUND_ANIMATIONS: Partial<Record<RefundStepId, Plan>> = {
  // The pen writes the workflow's steps one by one; the agent gets a goal and tools.
  design: {
    hide: [...written(5), "kit"],
    beats: [
      { kind: "wait", ms: 350 },
      { kind: "run", runner: "pen", on: written(5), reveal: written(5), quick: true },
      { kind: "wait", ms: 250 },
      { kind: "run", runner: "pen", on: ["kit"], reveal: ["kit"], quick: true },
    ],
  },
  // The request passes through the written steps, then the agent decides its steps one at a time.
  run: {
    hide: [...marks("w", 5), ...names("a", 4), ...marks("a", 4)],
    tempo: 0.8,
    beats: [
      { kind: "wait", ms: 300 },
      { kind: "run", runner: "mail", on: written(5), reveal: marks("w", 5), quick: true },
      { kind: "wait", ms: 300 },
      ...picks(["tool-search", "tool-policy", "tool-refund", "agent"]),
    ],
  },
  break: {
    hide: ["w0m", "halt", ...names("a", 6), ...marks("a", 6)],
    tempo: 0.75,
    beats: [
      { kind: "wait", ms: 400 },
      { kind: "run", runner: "mail", on: ["w0"], reveal: ["w0m"] },
      { kind: "show", key: "halt" },
      { kind: "wait", ms: 500 },
      ...picks(["tool-search", "tool-ask", "tool-parcel", "tool-policy", "tool-refund", "agent"]),
    ],
  },
  fix: {
    hide: ["w1", ...marks("w", 6).slice(1)],
    beats: [
      { kind: "wait", ms: 400 },
      { kind: "run", runner: "pen", on: ["w1"], reveal: ["w1"] },
      { kind: "wait", ms: 250 },
      { kind: "run", runner: "mail", on: written(6).slice(1), reveal: marks("w", 6).slice(1), quick: true },
    ],
  },
  mix: {
    hide: ["w1x", "a4x"],
    beats: [
      { kind: "wait", ms: 400 },
      { kind: "run", runner: "pen", on: ["w1"], reveal: ["w1x"] },
      { kind: "wait", ms: 300 },
      { kind: "run", runner: "pen", on: ["a4"], reveal: ["a4x"] },
    ],
  },
};

/* ── Drawing ────────────────────────────────────────────── */

function BrokenMark() {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4">
      <circle cx="8" cy="8" r="7.2" className="fill-[#b5533c] dark:fill-[#d9785f]" />
      <path d="M5.5 5.5l5 5M10.5 5.5l-5 5" fill="none" strokeWidth="1.8" strokeLinecap="round" className="stroke-white dark:stroke-[#2a120c]" />
    </svg>
  );
}

function StepTile({ tile, name, t, hidden }: { tile: Tile | undefined; name: string; t: Text; hidden: ReadonlySet<string> }) {
  if (!tile) return null;
  const { id, by } = tile.was && hidden.has(`${name}x`) ? tile.was : tile;
  const shown = !hidden.has(name);
  const marked = tile.mark && shown && !hidden.has(`${name}m`);
  const label = t.tiles[id];
  return (
    <span
      data-motion-el={tile.was ? `${name}x` : undefined}
      className={`absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-md border px-px text-center ${LOOK[by]} ${FADE} ${
        !shown ? "opacity-0" : tile.unreached && !hidden.has("halt") ? "opacity-30" : "opacity-100"
      }`}
    >
      <span data-motion-el={name} className="inline-flex">
        <DiagramIcon name={ICONS[id]} className="h-4 w-4 lg:h-[18px] lg:w-[18px]" />
      </span>
      <span className="break-keep text-[9.5px] font-medium leading-[1.2] sm:text-[10.5px] lg:text-[11.5px]">
        {label.map((part, i) => (
          <Fragment key={part}>
            {i > 0 && (/[a-z]/i.test(part) ? <br /> : <wbr />)}
            {part}
          </Fragment>
        ))}
      </span>
      {tile.mark && (
        <span data-motion-el={`${name}m`} className={`absolute -right-1.5 -top-1.5 flex rounded-full bg-background ${FADE} ${marked ? "scale-100 opacity-100" : "scale-50 opacity-0"}`}>
          {tile.mark === "broken" ? <BrokenMark /> : <ResultIcon solved />}
        </span>
      )}
      {tile.added && (
        <span className="absolute left-0.5 -top-2 rounded bg-[#5b80a8] px-1 text-[9px] font-semibold leading-[14px] text-white dark:bg-[#a9c3df] dark:text-[#17283b]">
          {t.version}
        </span>
      )}
    </span>
  );
}

function LaneRow({
  lane,
  id,
  t,
  hidden,
  children,
}: {
  lane: Lane;
  id: RefundStepId;
  t: Text;
  hidden: ReadonlySet<string>;
  children?: ReactNode;
}) {
  const tiles = LANES[id][lane];
  const prefix = lane === "workflow" ? "w" : "a";
  return (
    <section className="mt-3 border-t border-border pt-2.5">
      <div className="flex items-center justify-between gap-2">
        <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground lg:text-[13px]">
          <span data-motion-el={lane === "agent" ? "agent" : undefined} className="inline-flex">
            <DiagramIcon name={lane === "agent" ? "agent" : "code"} className="h-[18px] w-[18px]" />
          </span>
          {t.lane[lane]}
        </p>
        <p className="text-right text-[10.5px] leading-tight text-muted-foreground lg:text-xs">{t.status[id][lane]}</p>
      </div>
      {children}
      <ol className="mt-2 grid grid-cols-6 gap-1.5 sm:gap-2.5">
        {names(prefix, SLOTS).map((name, i) => {
          const tile = tiles[i];
          // A finished path has no slots after its last step.
          const closed = tiles.length > 0 && i >= tiles.length;
          return (
            <li key={name} className={`relative h-[3.6rem] ${FADE} ${closed ? "opacity-0" : "opacity-100"}`}>
              {i > 0 && <span aria-hidden className="absolute -left-1.5 top-1/2 w-1.5 border-t border-border sm:-left-2.5 sm:w-2.5" />}
              <span aria-hidden className="absolute inset-0 rounded-md border border-dashed border-border" />
              <StepTile tile={tile} name={name} t={t} hidden={hidden} />
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Swatch({ className, children }: { className: string; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden className={`h-3 w-3 rounded-[3px] border ${className}`} />
      {children}
    </span>
  );
}

/** The figure at one step. Exported for tests. */
export function RefundFigure({ lang, step }: { lang: Lang; step: number }) {
  const t = TEXT[lang];
  const id = REFUND_STEPS[step];
  const { boxRef, layerRef, hidden } = useStepMotion(step, (i) => REFUND_ANIMATIONS[REFUND_STEPS[i]]);
  const equipped = step >= REFUND_STEPS.indexOf("design") && !hidden.has("kit");
  const toolBroken = id === "break" || id === "fix";
  return (
    <div ref={boxRef} role="img" aria-label={t.aria[step]} className="relative rounded-xl border border-border bg-background p-3 sm:p-4">
      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-muted-foreground sm:text-[11px] lg:text-xs">
        <Swatch className={LOOK.person}>{t.legend.person}</Swatch>
        <Swatch className={LOOK.machine}>{t.legend.machine}</Swatch>
        <Swatch className="border-dashed border-muted-foreground/60">{t.legend.open}</Swatch>
      </div>
      <div className="mt-2.5 flex items-center justify-between gap-2">
        <p className="inline-flex min-w-0 items-center gap-1.5 text-[11px] text-foreground sm:text-xs lg:text-[13px]">
          <span data-motion-el="mail" className="inline-flex text-[#a6874c] dark:text-[#ead6a8]">
            <DiagramIcon name="mail" className="h-[18px] w-[18px]" />
          </span>
          {t.request}
        </p>
        <p className="inline-flex shrink-0 items-center gap-1 text-[11px] text-foreground sm:text-xs">
          <DiagramIcon name="person" className="h-4 w-4 text-[#5b80a8] dark:text-[#a9c3df]" />
          <span className="hidden sm:inline">{t.developer}</span>
          <span data-motion-el="pen" className="inline-flex">
            <PenIcon />
          </span>
        </p>
      </div>
      <LaneRow lane="workflow" id={id} t={t} hidden={hidden} />
      <LaneRow lane="agent" id={id} t={t} hidden={hidden}>
        <div className={`mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-foreground/85 lg:text-xs ${FADE} ${equipped ? "opacity-100" : "opacity-0"}`}>
          <span className="inline-flex items-center gap-1">
            <span data-motion-el="kit" className="inline-flex">
              <DiagramIcon name="goal" className="h-3.5 w-3.5 text-[#5b80a8] dark:text-[#a9c3df]" />
            </span>
            {t.goal}
          </span>
          <span className="inline-flex items-center gap-1">
            {t.tools}
            {TOOLS.map((tool) => (
              <span
                key={tool}
                data-motion-el={`tool-${tool}`}
                className="relative inline-flex h-[22px] w-[22px] items-center justify-center rounded border border-border bg-background text-[#5d4690] dark:text-[#d6caf0]"
              >
                <DiagramIcon name={ICONS[tool]} className="h-3.5 w-3.5" />
                {tool === "search" && toolBroken && (
                  <span className="absolute -right-1 -top-1 scale-75">
                    <BrokenMark />
                  </span>
                )}
              </span>
            ))}
          </span>
        </div>
      </LaneRow>
      <div ref={layerRef} aria-hidden className="pointer-events-none absolute inset-0 z-20" />
    </div>
  );
}

export function AgenticRefundWalkthrough({ locale, children }: { locale: string; children?: ReactNode }) {
  const lang: Lang = locale === "en" ? "en" : "ja";
  return (
    <Walkthrough steps={REFUND_STEPS} figure={(step) => <RefundFigure lang={lang} step={step} />}>
      {children}
    </Walkthrough>
  );
}
