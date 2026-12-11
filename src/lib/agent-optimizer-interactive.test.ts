import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ANIMATIONS, GEPA_STEPS, GepaFigure, GepaStep, GepaWalkthrough, paretoFrontier } from "@/components/GepaWalkthrough";
import { AgentOptimizerBaselineFiles, baselineEntries } from "@/components/AgentOptimizerBaselineFiles";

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
    expect(html).toContain('data-gepa-step="split"');
    expect(html).toContain("本文");
    expect(html).toContain('role="img"');
  });

  it("acts each step out with elements the figure draws at that step, and reveals everything it hides", () => {
    for (const [id, plan] of Object.entries(ANIMATIONS)) {
      const step = GEPA_STEPS.indexOf(id as (typeof GEPA_STEPS)[number]);
      const html = renderToStaticMarkup(createElement(GepaFigure, { lang: "ja", step }));
      const named: string[] = [];
      const revealed = new Set<string>();
      for (const beat of plan?.beats ?? []) {
        if (beat.kind === "fly") {
          expect(beat.to, id).toHaveLength(beat.from.length);
          named.push(...beat.from, ...beat.to);
          if (beat.show) revealed.add(beat.show);
        } else if (beat.kind === "run") {
          expect(beat.reveal, id).toHaveLength(beat.on.length);
          named.push(beat.runner, ...beat.on, ...beat.reveal);
          for (const key of beat.reveal) revealed.add(key);
        } else if (beat.kind === "rewrite") {
          named.push(beat.pen, beat.from, beat.to);
          revealed.add(beat.reveal);
        } else if (beat.kind === "pulse") {
          named.push(beat.el);
        } else if (beat.kind === "show") {
          revealed.add(beat.key);
        }
      }
      for (const el of named) expect(html, `${id}: ${el}`).toContain(`data-gepa-el="${el}"`);
      expect([...revealed].sort(), id).toEqual([...(plan?.hide ?? [])].sort());
      // The animation's first state changes must not run inside the effect that starts it.
      expect(plan?.beats[0]?.kind, id).toBe("wait");
    }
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
