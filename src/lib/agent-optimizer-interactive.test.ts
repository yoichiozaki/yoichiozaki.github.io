import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ANIMATIONS, GEPA_STEPS, GepaFigure, GepaStep, GepaWalkthrough, paretoFrontier } from "@/components/GepaWalkthrough";
import { beatParts } from "@/components/figure-motion";
import { AgentOptimizerBaselineFiles, baselineEntries } from "@/components/AgentOptimizerBaselineFiles";
import { leftOutByPosition, skipCases } from "@/components/AgentOptimizerSkipRule";
import { AgentOptimizerSkipRuleView, skipPlan } from "@/components/AgentOptimizerSkipRuleView";
import { AgentOptimizerVersionFlow, FLOW_STEPS, flowPlan } from "@/components/AgentOptimizerVersionFlow";

const LOCALES = ["ja", "en"] as const;
const article = (locale: string) =>
  fs.readFileSync(path.join(process.cwd(), "content", "blog", locale, "agent-optimizer-anatomy.mdx"), "utf8");

describe("GepaWalkthrough", () => {
  it("has one step per figure state, in the same order in both languages", () => {
    for (const locale of LOCALES) {
      const text = article(locale);
      expect(text.match(/<GepaWalkthrough>/g)).toHaveLength(1);
      expect([...text.matchAll(/<GepaStep id="([^"]+)">/g)].map((m) => m[1])).toEqual([...GEPA_STEPS]);
    }
  });

  it("keeps the candidates GEPA would keep on the Pareto frontier", () => {
    const pool = [
      { key: "baseline", solves: [0, 1, 0, 0, 0] },
      { key: "c1", solves: [0, 1, 1, 1, 0] },
      { key: "c2", solves: [1, 0, 0, 0, 1] },
    ];
    expect([...paretoFrontier(pool)].sort()).toEqual(["c1", "c2"]);
    expect([...paretoFrontier([...pool, { key: "c3", solves: [1, 0, 1, 1, 1] }])].sort()).toEqual(["c1", "c3"]);
  });

  it("renders the steps' prose next to the figure", () => {
    const html = renderToStaticMarkup(
      createElement(GepaWalkthrough, { locale: "ja" }, createElement(GepaStep, { id: "split" }, "本文")),
    );
    expect(html).toContain('data-walkthrough-step="split"');
    expect(html).toContain("本文");
    expect(html).toContain('role="img"');
  });

  it("acts each step out with elements the figure draws at that step, and reveals everything it hides", () => {
    for (const [id, plan] of Object.entries(ANIMATIONS)) {
      const step = GEPA_STEPS.indexOf(id as (typeof GEPA_STEPS)[number]);
      const html = renderToStaticMarkup(createElement(GepaFigure, { lang: "ja", step }));
      const parts = (plan?.beats ?? []).map(beatParts);
      for (const beat of plan?.beats ?? []) {
        if (beat.kind === "fly") expect(beat.to, id).toHaveLength(beat.from.length);
        if (beat.kind === "run") expect(beat.reveal, id).toHaveLength(beat.on.length);
      }
      for (const el of parts.flatMap((p) => p.named)) expect(html, `${id}: ${el}`).toContain(`data-motion-el="${el}"`);
      expect([...new Set(parts.flatMap((p) => p.revealed))].sort(), id).toEqual([...(plan?.hide ?? [])].sort());
      // The animation's first state changes must not run inside the effect that starts it.
      expect(plan?.beats[0]?.kind, id).toBe("wait");
    }
  });
});

describe("AgentOptimizerSkipRule", () => {
  it("explains every row a full evaluation left out by the positions its screening solved", () => {
    const cases = skipCases();
    expect(cases.map((c) => `${c.run}${c.candidate}`)).toEqual(["A1", "A2", "A3", "B1"]);
    for (const c of cases) expect(leftOutByPosition(c.screening, c.evalSize), c.id).toEqual(c.skipped);
  });

  it("plays each case with elements the figure draws for it, and reveals everything it hides", () => {
    for (const c of skipCases()) {
      const plan = skipPlan(c);
      const html = renderToStaticMarkup(createElement(AgentOptimizerSkipRuleView, { lang: "ja", cases: [c] }));
      const parts = plan.beats.map(beatParts);
      for (const el of parts.flatMap((p) => p.named)) expect(html, `${c.id}: ${el}`).toContain(`data-motion-el="${el}"`);
      expect([...new Set(parts.flatMap((p) => p.revealed))].sort(), c.id).toEqual([...plan.hide].sort());
      expect(plan.beats[0]?.kind, c.id).toBe("wait");
    }
    for (const locale of LOCALES) expect(article(locale)).toContain("<AgentOptimizerSkipRule />");
  });
});

describe("AgentOptimizerBaselineFiles", () => {
  it("shows the five files as written, with the counts the article quotes", () => {
    for (const locale of LOCALES) {
      const files = baselineEntries(locale).filter((entry) => entry.kind === "file");
      expect(files.map((entry) => entry.kind === "file" && entry.path)).toEqual([
        "metadata.yaml",
        "instructions.md",
        "tools.json",
        "skills/foreign-currency/SKILL.md",
        "skills/per-person-check/SKILL.md",
      ]);
      const meta = files.map((entry) => (entry.kind === "file" ? entry.meta : "")).join(" ");
      for (const count of ["262", "128", "39", "53"]) expect(meta).toContain(count);
    }
    const html = renderToStaticMarkup(createElement(AgentOptimizerBaselineFiles, { locale: "ja" }));
    expect(html).toContain("申請 ID を受け取ったら");
    expect(article("ja")).toContain("<AgentOptimizerBaselineFiles />");
    expect(article("en")).toContain("<AgentOptimizerBaselineFiles />");
  });

  it("keeps the temperature line that azd later removed", () => {
    const metadata = baselineEntries("ja").find((entry) => entry.kind === "file" && entry.path === "metadata.yaml");
    expect(metadata?.kind === "file" && metadata.content).toContain("temperature: 0");
  });
});

describe("AgentOptimizerVersionFlow", () => {
  it("acts out each step with rows the figure draws at that step, and reveals every change it holds back", () => {
    FLOW_STEPS.forEach((step, index) => {
      const plan = flowPlan(index);
      const html = renderToStaticMarkup(createElement(AgentOptimizerVersionFlow, { locale: "ja", initialStep: index }));
      const parts = plan.beats.map(beatParts);
      for (const beat of plan.beats) if (beat.kind === "fly") expect(beat.to, step.id).toHaveLength(beat.from.length);
      for (const el of parts.flatMap((p) => p.named)) expect(html, `${step.id}: ${el}`).toContain(`data-motion-el="${el}"`);
      expect([...new Set(parts.flatMap((p) => p.revealed))].sort(), step.id).toEqual([...plan.hide].sort());
      expect(plan.beats[0]?.kind, step.id).toBe("wait");
      // A row appears once per step, and a changed row says what it looked like before.
      expect(new Set(step.rows.map((row) => row.id)).size, step.id).toBe(step.rows.length);
      for (const row of step.rows) if (row.change === "changed") expect(row.before, `${step.id}: ${row.id}`).toBeDefined();
    });
  });

  it("marks only the submission and the deploy before it as observed", () => {
    const observed = FLOW_STEPS.filter((step) => step.evidence.includes("observed")).map((step) => step.id);
    expect(observed).toEqual(["before", "submit"]);
    for (const locale of LOCALES) expect(article(locale)).toContain("<AgentOptimizerVersionFlow />");
  });
});
