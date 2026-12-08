import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AGENT_OPTIMIZER_CHARTS, AgentOptimizerChart } from "@/components/AgentOptimizerChart";

const root = resolve(__dirname, "..", "..");
const TAG = /<AgentOptimizerChart\s+name="([^"]+)"\s*\/>/g;

function chartsIn(locale: "ja" | "en") {
  const source = readFileSync(resolve(root, "content", "blog", locale, "agent-optimizer-anatomy.mdx"), "utf8");
  return Array.from(source.matchAll(TAG), (match) => match[1]);
}

const render = (name: string, locale: string) => renderToStaticMarkup(createElement(AgentOptimizerChart, { name, locale }));

describe("AgentOptimizerChart", () => {
  it("is used once per chart, in the same order in both languages", () => {
    const ja = chartsIn("ja");
    expect(chartsIn("en")).toEqual(ja);
    expect([...ja].sort()).toEqual([...AGENT_OPTIMIZER_CHARTS].sort());
  });

  it("renders every chart in both languages with the article's numbers", () => {
    for (const name of AGENT_OPTIMIZER_CHARTS) {
      for (const locale of ["ja", "en"]) {
        expect(render(name, locale), `${name} (${locale})`).toContain("<figcaption");
      }
    }
    expect(render("agent-runs", "ja")).toContain("98 回");
    expect(render("cost-breakdown", "ja")).toContain("277 円");
    expect(render("cost-breakdown", "en")).toContain("¥277");
    expect(render("judge-agreement", "en")).toContain("38.8%");
    expect(render("holdout", "ja")).toContain("+8.0（−5.3〜+22.7）");
  });

  it("rejects an unknown chart name", () => {
    expect(() => render("no-such-chart", "ja")).toThrow(/Unknown AgentOptimizerChart/);
  });
});
