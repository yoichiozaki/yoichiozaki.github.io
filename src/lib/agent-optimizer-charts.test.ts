import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AGENT_OPTIMIZER_CHARTS, AgentOptimizerChart, coverTimeline } from "@/components/AgentOptimizerChart";
import { playbackClock } from "@/components/TimelineReplay";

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
    expect(render("cost-formula", "ja")).toContain("120 回");
    expect(render("baseline-errors", "ja")).toContain("84% → 62%");
    expect(render("round-sessions", "ja")).toContain("起動を待つ 60 秒");
    expect(render("screening-verdicts", "en")).toContain("Round 9: task_adherence 3 → 0, exact 2 → 3, accepted");
    expect(render("tokens-per-call", "ja")).toContain("13,624");
  });

  it("rejects an unknown chart name", () => {
    expect(() => render("no-such-chart", "ja")).toThrow(/Unknown AgentOptimizerChart/);
  });
});

describe("TimelineReplay", () => {
  it("gives every moment of a replay a text, filling the time before, between and after the spans", () => {
    const filled = coverTimeline(
      [
        { from: 6, to: 7, text: "b" },
        { from: 2, to: 4, text: "a" },
      ],
      10,
      { before: "before", gap: "gap", after: "after" },
    );
    expect(filled.map((s) => [s.from, s.to, s.text])).toEqual([
      [0, 2, "before"],
      [2, 4, "a"],
      [4, 6, "gap"],
      [6, 7, "b"],
      [7, 10, "after"],
    ]);
  });

  it("slows the playhead over short stretches, and maps chart time and progress back and forth", () => {
    const segments = [
      { from: 0, to: 1, text: "" },
      { from: 1, to: 9, text: "" },
      { from: 9, to: 10, text: "" },
    ];
    // Stretches of 1, 8 and 1 play as 3, 8 and 3.
    const clock = playbackClock([{ label: "", icon: "agent", segments }], 10, 3);
    expect(clock.toTime(3 / 14)).toBeCloseTo(1);
    expect(clock.toTime(11 / 14)).toBeCloseTo(9);
    for (const time of [0, 0.5, 1, 5, 9.5, 10]) expect(clock.toTime(clock.toProgress(time))).toBeCloseTo(time);
  });

  it("ends each replay with the number of requests the article reports", () => {
    expect(render("run-a-timeline", "ja")).toContain("98 / 98");
    expect(render("run-b-timeline", "en")).toContain("59 / 59");
    expect(render("round-sessions", "ja")).toContain("16 / 16");
  });
});
