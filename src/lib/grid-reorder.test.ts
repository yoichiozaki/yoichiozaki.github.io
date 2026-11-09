import { describe, expect, it } from "vitest";
import {
  type GapEntry,
  LAB_POSTS,
  dedupe,
  fractionBetween,
  hammerSameGap,
  initialLabState,
  longestFraction,
  moveInLab,
  placeGapKey,
  scrollScenario,
  summarizeViewer,
} from "./grid-reorder";

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

describe("fractionBetween", () => {
  it("returns a key strictly between its neighbours without a trailing zero", () => {
    const rand = rng(1);
    for (let trial = 0; trial < 200; trial++) {
      const keys = ["5"];
      for (let i = 0; i < 60; i++) {
        const sorted = [...keys].sort();
        const g = Math.floor(rand() * (sorted.length + 1));
        const a = g > 0 ? sorted[g - 1] : "";
        const b = g < sorted.length ? sorted[g] : null;
        const m = fractionBetween(a, b);
        expect(m > a).toBe(true);
        if (b !== null) expect(m < b).toBe(true);
        expect(m.endsWith("0")).toBe(false);
        keys.push(m);
      }
    }
  });

  it("grows by about one digit per three inserts into the same gap", () => {
    let hi = "2";
    for (let i = 0; i < 30; i++) hi = fractionBetween("1", hi);
    expect(hi.length).toBeGreaterThanOrEqual(9);
    expect(hi.length).toBeLessThanOrEqual(12);
  });
});

describe("placeGapKey", () => {
  it("keeps keys strictly increasing, below the ceiling, and in the reference order under random moves", () => {
    const rand = rng(7);
    let es: GapEntry[] = Array.from({ length: 30 }, (_, i) => ({ id: `p${i}`, key: (i + 1) * 1000 }));
    let ref = es.map((e) => e.id);
    let ceiling = 31_000;
    let relabels = 0;
    for (let step = 0; step < 5000; step++) {
      const p = Math.floor(rand() * es.length);
      const post = es[p].id;
      const rest = es.filter((_, i) => i !== p);
      const refRest = ref.filter((id) => id !== post);
      // Bias towards one gap so that relabels actually happen.
      const g = rand() < 0.7 ? Math.min(10, rest.length) : Math.floor(rand() * (rest.length + 1));
      const changed = placeGapKey(rest, g, post, ceiling, 4);
      if (changed.length > 1) relabels++;
      for (const c of changed) expect(c.key).toBeLessThan(ceiling);
      const m = new Map(changed.map((c) => [c.id, c.key]));
      const next = rest.map((e) => ({ id: e.id, key: m.get(e.id) ?? e.key }));
      next.splice(g, 0, { id: post, key: m.get(post)! });
      es = next;
      ref = [...refRest.slice(0, g), post, ...refRest.slice(g)];
      ceiling = Math.max(ceiling, ...es.map((e) => e.key)) + 1000;
      for (let i = 1; i < es.length; i++) expect(es[i - 1].key).toBeLessThan(es[i].key);
      expect(es.map((e) => e.id)).toEqual(ref);
    }
    expect(relabels).toBeGreaterThan(0);
  });

  it("writes one row while the gap has room", () => {
    const es = [
      { id: "a", key: 100 },
      { id: "b", key: 200 },
    ];
    expect(placeGapKey(es, 1, "x", 300)).toEqual([{ id: "x", key: 150 }]);
  });
});

describe("strategy lab", () => {
  it("moving the oldest post to the top rewrites every rank but one gap or fractional key", () => {
    const s = moveInLab(initialLabState(), "L", 0);
    expect(s.order).toEqual(["L", ..."ABCDEFGHIJK".split("")]);
    expect(s.last).toEqual({
      dense: { writes: 12, relabeled: false },
      gap: { writes: 1, relabeled: false },
      fraction: { writes: 1, relabeled: false },
    });
  });

  it("moving a post one step writes two ranks", () => {
    const s = moveInLab(initialLabState(), "E", 3);
    expect(s.order.slice(0, 5)).toEqual(["A", "B", "C", "E", "D"]);
    expect(s.last?.dense.writes).toBe(2);
  });

  it("hammering one gap forces a relabel for gap keys and lengthens fractional keys", () => {
    const s = hammerSameGap(initialLabState(), 12);
    expect(s.order.slice(0, 1)).toEqual(["A"]);
    expect(s.totals.gap.relabels).toBeGreaterThanOrEqual(1);
    expect(s.totals.dense.writes).toBe(24);
    expect(s.totals.fraction.writes).toBe(12);
    expect(longestFraction(s)).toBeGreaterThan(4);
    // The display order is identical for every strategy.
    const byGap = [...s.order].sort((a, b) => s.gap[b] - s.gap[a]);
    const byFraction = [...s.order].sort((a, b) => (s.fraction[a] < s.fraction[b] ? 1 : -1));
    const byRank = [...s.order].sort((a, b) => s.rank[a] - s.rank[b]);
    expect(byGap).toEqual(s.order);
    expect(byFraction).toEqual(s.order);
    expect(byRank).toEqual(s.order);
  });
});

describe("scroll scenario", () => {
  const steps = scrollScenario();
  const final = steps[steps.length - 1];
  const moved = ["J", "B"];

  it("follows the order described in the article", () => {
    expect(steps.map((s) => s.kind)).toEqual([
      "start",
      "load",
      "move",
      "load",
      "move",
      "load",
      "load",
      "summary",
    ]);
    expect(final.order).toEqual(["J", "A", "C", "D", "E", "F", "G", "H", "I", "B", "K", "L"]);
    expect(final.version).toBe(2);
  });

  it("offset pagination duplicates and drops posts nobody moved", () => {
    expect(final.offset.pages).toEqual([
      ["A", "B", "C"],
      ["C", "D", "E"],
      ["G", "H", "I"],
      ["B", "K", "L"],
    ]);
    const s = summarizeViewer(final.offset, final.order, moved);
    expect(s.duplicates).toEqual(["C", "B"]);
    expect(s.missing).toEqual(["J", "F"]);
    expect(s.unrelated).toEqual(["C", "F"]);
  });

  it("keyset pagination only affects the moved posts", () => {
    expect(final.keyset.pages).toEqual([
      ["A", "B", "C"],
      ["D", "E", "F"],
      ["G", "H", "I"],
      ["B", "K", "L"],
    ]);
    const s = summarizeViewer(final.keyset, final.order, moved);
    expect(s.duplicates).toEqual(["B"]);
    expect(s.missing).toEqual(["J"]);
    expect(s.unrelated).toEqual([]);
    expect(dedupe(s.received)).toEqual(LAB_POSTS.filter((id) => id !== "J"));
  });
});
