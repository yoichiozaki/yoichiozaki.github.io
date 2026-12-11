import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { LEGEND_ICONS } from "@/components/AgentOptimizerIconLegend";

const root = path.join(__dirname, "..", "..");

describe("AgentOptimizerIconLegend", () => {
  it("explains every icon the post's diagrams use", () => {
    const file = path.join(root, "diagrams", "agent-optimizer-anatomy", "icons.json");
    const mapping: Record<string, Record<string, string>> = JSON.parse(fs.readFileSync(file, "utf8"));
    const used = new Set(Object.values(mapping).flatMap((nodes) => Object.values(nodes)));
    expect([...used].filter((icon) => !(LEGEND_ICONS as string[]).includes(icon))).toEqual([]);
  });
});
