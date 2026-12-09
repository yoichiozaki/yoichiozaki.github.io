import fs from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AgentOptimizerEvolution, buildEvolutionView } from "@/components/AgentOptimizerEvolution";
import type { EvolutionDoc } from "@/components/AgentOptimizerEvolutionView";

const LOCALES = ["ja", "en"] as const;
const article = (locale: string) =>
  fs.readFileSync(path.join(process.cwd(), "content", "blog", locale, "agent-optimizer-anatomy.mdx"), "utf8");
const textOf = (doc: EvolutionDoc) =>
  "text" in doc ? doc.text : doc.tools.flatMap((tool) => [tool.description, ...tool.parameters.map((p) => p.description)]).join("\n");

describe("AgentOptimizerEvolution", () => {
  it("opens chapter 4 in both languages", () => {
    for (const locale of LOCALES) {
      const text = article(locale);
      expect(text.match(/<AgentOptimizerEvolution \/>/g)).toHaveLength(1);
      expect(text).toMatch(/<AgentOptimizerEvolution \/>\n\n### 4\.1 /);
    }
  });

  it("marks only text that occurs in the document it marks", () => {
    for (const lang of LOCALES) {
      const view = buildEvolutionView(lang);
      const marked = Object.entries(view.marks).flatMap(([id, marks]) => marks.map((mark) => ({ id, mark })));
      expect(marked.some(({ mark }) => mark.kind === "rule")).toBe(true);
      for (const { id, mark } of marked) expect(textOf(view.docs[id])).toContain(mark.text);
    }
  });

  it("renders every step, and every step's files resolve to documents", () => {
    for (const locale of LOCALES) {
      const view = buildEvolutionView(locale);
      for (const step of view.steps) {
        for (const id of Object.values(step.docs)) expect(view.docs[id]).toBeDefined();
        if (step.before) expect(view.docs[step.before.docId]).toBeDefined();
      }
      const html = renderToStaticMarkup(createElement(AgentOptimizerEvolution, { locale }));
      expect(html.match(/<section/g)).toHaveLength(view.steps.length);
    }
  });
});
