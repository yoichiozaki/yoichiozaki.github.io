import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { serialize } from "next-mdx-remote/serialize";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { describe, expect, it } from "vitest";
import { BOUNDARY_ANIMATIONS, BOUNDARY_STEPS, BoundaryFigure, LIMITS, playDay } from "@/components/AgenticBoundaryWalkthrough";
import { AgenticDetour, AgenticErrorsTogether, DETOUR_PLAN, ERRORS_PLAN, WEEKS } from "@/components/AgenticPlayFigures";
import { LANES, REFUND_ANIMATIONS, REFUND_STEPS, RefundFigure } from "@/components/AgenticRefundWalkthrough";
import { beatParts, type Plan } from "@/components/figure-motion";
import {
  AGENTS,
  type AgentKind,
  buildDays,
  cappedDelegationLoss,
  FIXED_RULE_LOSS,
  fullDelegationLoss,
  summarize,
} from "./bounded-autonomy";

const root = resolve(__dirname, "..", "..");
const read = (...parts: string[]) => readFileSync(resolve(root, ...parts), "utf8").replace(/\r\n/g, "\n");
const [ja, en] = ["ja", "en"].map((locale) => ({ locale, source: read("content", "blog", locale, "what-is-agentic.mdx") }));

const externalLinks = (source: string) => Array.from(source.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g), ([, url]) => url);
const codeBlocks = (source: string) => Array.from(source.matchAll(/```typescript\n([\s\S]*?)```/g), ([, code]) => code);
const lines = (code: string) => code.split("\n").map((line) => line.trim()).filter((line) => line && !line.startsWith("//"));
const percent = (share: number) => `${(share * 100).toFixed(1)}%`;

describe("what-is-agentic article contract", () => {
  it("cites the same sources in the same order in both languages", () => {
    expect(externalLinks(ja.source).length).toBeGreaterThan(130);
    expect(externalLinks(en.source)).toEqual(externalLinks(ja.source));
  });

  it("states the same figures from the sources in both languages", () => {
    const figures = [
      "88.8%", "92.0%", "66.0%", "47.5%", "62%", "76%", "44%", "14%", "32.00%", "18.33%", "43.00%", "0.70", "2.53",
      "61%", "25%", "55%", "77%", "84%", "93%", "21%", "22.5%", "87%", "67%", "4.8%", "41.2%", "17%",
      "38.73%", "14.59%", "5.92%", "1.21%",
    ];
    for (const figure of figures) {
      expect(ja.source, `ja ${figure}`).toContain(figure);
      expect(en.source, `en ${figure}`).toContain(figure);
    }
  });

  it("quotes the simulated numbers the model produces", () => {
    const days = buildDays(1000);
    const bounds = { perOrder: 30_000, perDay: 600_000 };
    const bounded = Object.fromEntries((Object.keys(AGENTS) as AgentKind[]).map((kind) => [kind, summarize(days, kind, bounds)]));
    const solvedAt = (perDay: number) => percent(summarize(days, "capable", { ...bounds, perDay }).solvedShare);
    const quoted = [
      ...(["capable", "random", "hijacked"] as const).map((kind) => percent(bounded[kind].wrongShare)),
      solvedAt(600_000), solvedAt(1_200_000), solvedAt(300_000),
      ...[FIXED_RULE_LOSS, fullDelegationLoss(0.3), cappedDelegationLoss(0.3)].map((loss) => loss.toFixed(3)),
    ];
    expect(quoted).toEqual(["3.3%", "89.2%", "68.0%", "94.6%", "94.7%", "71.9%", "0.083", "0.090", "0.054"]);
    for (const { locale, source } of [ja, en]) for (const value of quoted) expect(source, `${locale} ${value}`).toContain(value);

    const unbounded = summarize(days, "hijacked", null).largestPaid;
    expect(ja.source).toContain(`約 ${Math.round(unbounded / 10_000).toLocaleString("en-US")} 万円`);
    expect(en.source).toContain(`¥${(unbounded / 1_000_000).toFixed(2)} million`);
  });

  it("prints the code that runs", () => {
    const sources = [read("src", "lib", "bounded-autonomy.ts"), read("src", "lib", "bounded-autonomy.test.ts")].map(lines);
    for (const { locale, source } of [ja, en]) {
      const blocks = codeBlocks(source);
      expect(blocks, locale).toHaveLength(2);
      blocks.forEach((block, i) => {
        const printed = lines(block);
        const start = sources[i].indexOf(printed[0]);
        expect(sources[i].slice(start, start + printed.length), `${locale} block ${i + 1}`).toEqual(printed);
      });
    }
  });

  it.each([ja, en])("compiles as MDX, with math only where a formula is meant: $locale", async ({ source }) => {
    const compiled = await serialize(source, { parseFrontmatter: true, mdxOptions: { remarkPlugins: [remarkGfm, remarkMath] } });
    expect(compiled.frontmatter).toMatchObject({ title: expect.any(String), date: "2026-12-22" });
    // An unescaped pair of dollar signs would turn the prose between two prices into a formula.
    const formulas = Array.from(source.replace(/```[\s\S]*?```/g, "").replace(/\$\$[\s\S]*?\$\$/g, "").matchAll(/(?<!\\)\$([^$\n]+)(?<!\\)\$/g), ([, body]) => body);
    for (const body of formulas) expect(body.length, body).toBeLessThan(30);
  });
});

/** Every element a plan moves is drawn at its step, and everything it hides is revealed. */
function expectPlayable(plan: Plan, html: string, name: string) {
  const parts = plan.beats.map(beatParts);
  for (const beat of plan.beats) {
    if (beat.kind === "fly") expect(beat.to, name).toHaveLength(beat.from.length);
    if (beat.kind === "run") expect(beat.reveal, name).toHaveLength(beat.on.length);
  }
  for (const el of parts.flatMap((p) => p.named)) expect(html, `${name}: ${el}`).toContain(`data-motion-el="${el}"`);
  expect([...new Set(parts.flatMap((p) => p.revealed))].sort(), name).toEqual([...plan.hide].sort());
  // The first state changes must not run inside the effect that starts the plan.
  expect(plan.beats[0]?.kind, name).toBe("wait");
}

describe("what-is-agentic animated figures", () => {
  it("has one paragraph per figure state, in the same order in both languages", () => {
    for (const { locale, source } of [ja, en]) {
      const ids = Array.from(source.matchAll(/<WalkthroughStep id="([^"]+)">/g), ([, id]) => id);
      expect(ids, locale).toEqual([...REFUND_STEPS, ...BOUNDARY_STEPS]);
      for (const tag of ["AgenticRefundWalkthrough", "AgenticBoundaryWalkthrough"]) expect(source).toContain(`<${tag}>`);
      for (const tag of ["AgenticDetour", "AgenticErrorsTogether", "DelegationWidthLab", "BoundarySwapLab"]) expect(source).toContain(`<${tag} />`);
    }
  });

  it("acts each step out with elements the figure draws at that step", () => {
    for (const lang of ["ja", "en"] as const) {
      REFUND_STEPS.forEach((id, step) => {
        const plan = REFUND_ANIMATIONS[id];
        if (plan) expectPlayable(plan, renderToStaticMarkup(createElement(RefundFigure, { lang, step })), `refund ${id}`);
      });
      BOUNDARY_STEPS.forEach((id, step) => {
        const plan = BOUNDARY_ANIMATIONS[id];
        if (plan) expectPlayable(plan, renderToStaticMarkup(createElement(BoundaryFigure, { lang, step })), `boundary ${id}`);
      });
      expectPlayable(DETOUR_PLAN, renderToStaticMarkup(createElement(AgenticDetour, { locale: lang })), "detour");
      expectPlayable(ERRORS_PLAN, renderToStaticMarkup(createElement(AgenticErrorsTogether, { locale: lang })), "errors");
    }
  });

  it("lets the agent, and only the agent, get past the broken tool without a rewrite", () => {
    const finished = (tiles: (typeof LANES)["break"]["agent"]) => tiles[tiles.length - 1]?.mark === "done";
    expect(finished(LANES.break.workflow)).toBe(false);
    expect(finished(LANES.break.agent)).toBe(true);
    expect(LANES.fix.agent).toBe(LANES.break.agent);
    expect(LANES.fix.workflow.filter((tile) => tile.added)).toHaveLength(1);
    expect(finished(LANES.fix.workflow)).toBe(true);
  });

  it("plays the days the walkthrough describes", () => {
    const count = (kind: AgentKind, bounded: boolean) => {
      const { fates, total } = playDay(kind, bounded ? LIMITS : null);
      return { right: fates.filter((f) => f === "right").length, person: fates.filter((f) => f === "person").length, total };
    };
    expect(count("capable", false)).toEqual({ right: 7, person: 0, total: 11 });
    expect(count("hijacked", false)).toMatchObject({ total: 150 });
    expect(count("capable", true)).toMatchObject({ person: 1 });
    expect(count("hijacked", true)).toMatchObject({ person: 2, total: 10 });
    expect(count("random", true)).toMatchObject({ right: 1, total: 9 });
    for (const kind of Object.keys(AGENTS) as AgentKind[]) expect(count(kind, true).total, kind).toBeLessThanOrEqual(LIMITS.perDay);
  });

  it("compares two weeks with the same number of errors", () => {
    const [spread, together] = [WEEKS.spread, WEEKS.together].map((week) => week.map((day) => day.length));
    expect(spread.reduce((a, b) => a + b)).toBe(together.reduce((a, b) => a + b));
    expect(Math.max(...together)).toBeGreaterThan(Math.max(...spread));
  });
});
