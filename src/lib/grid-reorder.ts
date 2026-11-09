/**
 * Models behind the interactive figures in the "instagram-grid-reordering"
 * article.
 *
 * 1. Three ways to store a user-defined order, simulated side by side on the
 *    same 12-post grid: dense ranks, gapped integer keys seeded by creation
 *    order, and variable-length fractional keys (decimal digit strings).
 * 2. A scroll scenario comparing offset and keyset pagination while the
 *    owner reorders the grid between page loads.
 *
 * The grid shows larger keys first, as with time-ordered post IDs.
 */

export type StrategyId = "dense" | "gap" | "fraction";

export const STRATEGIES: readonly StrategyId[] = ["dense", "gap", "fraction"];

/** Post IDs A (newest) … L (oldest). */
export const LAB_POSTS: readonly string[] = "ABCDEFGHIJKL".split("");

/** Spacing between neighbouring gap keys at the start (stands in for the time between posts). */
export const GAP_STEP = 1000;

/** Spacing left between neighbours after a relabel (stands in for minGap). */
export const MIN_GAP = 64;

export type MoveCost = { writes: number; relabeled: boolean };

export type LabState = {
  /** Display order, top of the grid first. The same for every strategy. */
  order: string[];
  /** Dense ranks: 1 is the top of the grid. */
  rank: Record<string, number>;
  /** Gapped integer keys: larger is higher. */
  gap: Record<string, number>;
  /** Fractional keys: digit strings, lexicographically larger is higher. */
  fraction: Record<string, string>;
  /** Next "freshly issued ID" used as the ceiling when moving to the top. */
  ceiling: number;
  totals: Record<StrategyId, { writes: number; relabels: number }>;
  last: Record<StrategyId, MoveCost> | null;
  moves: number;
};

const DIGITS = "0123456789";

/**
 * Returns a digit string strictly between a and b, read as decimal fractions
 * 0.a and 0.b. a = "" means 0 and b = null means 1. Neither may end in "0",
 * which keeps a midpoint available for every pair. This is the midpoint step
 * of David Greenspan's fractional indexing, specialised to base 10.
 */
export function fractionBetween(a: string, b: string | null): string {
  if (b !== null && a >= b) {
    throw new Error(`fractionBetween: ${a} >= ${b}`);
  }
  if (a.endsWith("0") || (b !== null && b.endsWith("0"))) {
    throw new Error("fractionBetween: trailing zero");
  }
  if (b !== null) {
    let n = 0;
    while ((a[n] ?? "0") === b[n]) n++;
    if (n > 0) {
      return b.slice(0, n) + fractionBetween(a.slice(n), b.slice(n));
    }
  }
  const da = a.length > 0 ? DIGITS.indexOf(a[0]) : 0;
  const db = b !== null ? DIGITS.indexOf(b[0]) : DIGITS.length;
  if (db - da > 1) {
    return DIGITS[Math.round((da + db) / 2)];
  }
  if (b !== null && b.length > 1) {
    return b.slice(0, 1);
  }
  return DIGITS[da] + fractionBetween(a.slice(1), null);
}

/** One post with its gap key; lists of these are kept in ascending key order. */
export type GapEntry = { id: string; key: number };

function bounds(es: GapEntry[], from: number, to: number, ceiling: number) {
  return {
    lo: from > 0 ? es[from - 1].key : 0,
    hi: to < es.length ? es[to].key : ceiling,
  };
}

/**
 * Puts `post` into the gap below es[g] and above es[g - 1] (es ascending,
 * without `post`). Returns the entries whose keys must be written. This is
 * the same procedure as the Go `place` function in the article.
 */
export function placeGapKey(
  es: GapEntry[],
  g: number,
  post: string,
  ceiling: number,
  minGap: number = MIN_GAP,
): GapEntry[] {
  const first = bounds(es, g, g, ceiling);
  if (first.hi - first.lo >= 2) {
    return [{ id: post, key: first.lo + Math.floor((first.hi - first.lo) / 2) }];
  }
  for (let size = 2; ; size *= 2) {
    const from = Math.max(g - size / 2, 0);
    const to = Math.min(g + size / 2, es.length);
    const { lo, hi } = bounds(es, from, to, ceiling);
    const n = to - from + 1;
    const whole = from === 0 && to === es.length;
    if (Math.floor((hi - lo) / (n + 1)) < minGap && !whole) continue;
    const step = Math.floor((hi - lo) / (n + 1));
    if (step < 1) throw new Error("placeGapKey: key space exhausted");
    const ids = [...es.slice(from, g).map((e) => e.id), post, ...es.slice(g, to).map((e) => e.id)];
    return ids.map((id, i) => ({ id, key: lo + step * (i + 1) }));
  }
}

function emptyTotals(): LabState["totals"] {
  return {
    dense: { writes: 0, relabels: 0 },
    gap: { writes: 0, relabels: 0 },
    fraction: { writes: 0, relabels: 0 },
  };
}

/** Evenly spaced two-digit fractional keys, none ending in 0, largest first. */
function initialFractions(n: number): string[] {
  const keys: string[] = [];
  for (let i = n; i >= 1; i--) {
    let v = Math.floor((i * 100) / (n + 1));
    if (v % 10 === 0) v += 1;
    keys.push(String(v).padStart(2, "0"));
  }
  return keys;
}

export function initialLabState(): LabState {
  const order = [...LAB_POSTS];
  const n = order.length;
  const fr = initialFractions(n);
  const rank: Record<string, number> = {};
  const gap: Record<string, number> = {};
  const fraction: Record<string, string> = {};
  order.forEach((id, i) => {
    rank[id] = i + 1;
    gap[id] = (n - i) * GAP_STEP;
    fraction[id] = fr[i];
  });
  return {
    order,
    rank,
    gap,
    fraction,
    ceiling: (n + 1) * GAP_STEP,
    totals: emptyTotals(),
    last: null,
    moves: 0,
  };
}

/**
 * Moves `postId` so that it ends up at display position `toIndex`
 * (0 = top) and applies the change to every strategy.
 */
export function moveInLab(state: LabState, postId: string, toIndex: number): LabState {
  const from = state.order.indexOf(postId);
  if (from < 0) throw new Error(`moveInLab: unknown post ${postId}`);
  const others = state.order.filter((id) => id !== postId);
  const to = Math.max(0, Math.min(toIndex, others.length));
  if (to === from) return state;
  const order = [...others.slice(0, to), postId, ...others.slice(to)];

  // Dense ranks: every post whose position changed is rewritten.
  const rank: Record<string, number> = {};
  let denseWrites = 0;
  order.forEach((id, i) => {
    rank[id] = i + 1;
    if (state.rank[id] !== i + 1) denseWrites++;
  });

  // Gapped integer keys: one write, or a relabelled window when the gap is used up.
  const asc: GapEntry[] = [...others].reverse().map((id) => ({ id, key: state.gap[id] }));
  const g = others.length - to;
  const changed = placeGapKey(asc, g, postId, state.ceiling);
  const gap = { ...state.gap };
  for (const c of changed) gap[c.id] = c.key;
  const relabeled = changed.length > 1;

  // Fractional keys: always one write; the key may get longer.
  const above = to > 0 ? state.fraction[others[to - 1]] : null;
  const below = to < others.length ? state.fraction[others[to]] : "";
  const fraction = { ...state.fraction, [postId]: fractionBetween(below, above) };

  const last: Record<StrategyId, MoveCost> = {
    dense: { writes: denseWrites, relabeled: false },
    gap: { writes: changed.length, relabeled },
    fraction: { writes: 1, relabeled: false },
  };
  const totals = emptyTotals();
  for (const s of STRATEGIES) {
    totals[s] = {
      writes: state.totals[s].writes + last[s].writes,
      relabels: state.totals[s].relabels + (last[s].relabeled ? 1 : 0),
    };
  }
  return {
    order,
    rank,
    gap,
    fraction,
    // Moving to the top consumes a fresh ID; later IDs are larger.
    ceiling: Math.max(state.ceiling, ...Object.values(gap)) + GAP_STEP,
    totals,
    last,
    moves: state.moves + 1,
  };
}

/**
 * The adversarial pattern from the article: keep inserting into the same gap
 * by moving the third post to the second position `times` times.
 */
export function hammerSameGap(state: LabState, times: number): LabState {
  let s = state;
  let lastSum: Record<StrategyId, MoveCost> | null = null;
  for (let i = 0; i < times; i++) {
    s = moveInLab(s, s.order[2], 1);
    if (s.last) {
      lastSum = lastSum
        ? {
            dense: { writes: lastSum.dense.writes + s.last.dense.writes, relabeled: false },
            gap: {
              writes: lastSum.gap.writes + s.last.gap.writes,
              relabeled: lastSum.gap.relabeled || s.last.gap.relabeled,
            },
            fraction: { writes: lastSum.fraction.writes + 1, relabeled: false },
          }
        : s.last;
    }
  }
  return { ...s, last: lastSum };
}

export function labKey(state: LabState, strategy: StrategyId, id: string): string {
  if (strategy === "dense") return String(state.rank[id]);
  if (strategy === "gap") return String(state.gap[id]);
  return `0.${state.fraction[id]}`;
}

export function longestFraction(state: LabState): number {
  return Math.max(...Object.values(state.fraction).map((k) => k.length));
}

/* ──────────────────────────────────────────────────────────────────
 * Pagination while the owner reorders
 * ────────────────────────────────────────────────────────────────── */

/** One page is one row of the three-column grid. */
export const PAGE_SIZE = 3;

export type ViewerState = {
  /** Posts received on each page, in the order the server returned them. */
  pages: string[][];
  /** Offset viewer: next OFFSET. Keyset viewer: key of the last post received. */
  cursor: number | null;
};

export type ScrollStep = {
  kind: "start" | "load" | "move" | "summary";
  /** The owner's grid after this step, top first. */
  order: string[];
  keys: Record<string, number>;
  offset: ViewerState;
  keyset: ViewerState;
  /** For "move": the post that moved. For "load": the page number (1-based). */
  moved?: string;
  page?: number;
  version: number;
};

export type ViewerSummary = {
  received: string[];
  duplicates: string[];
  missing: string[];
  /** Duplicates or missing posts that the owner did not move. */
  unrelated: string[];
};

function loadOffset(v: ViewerState, order: string[]): ViewerState {
  const offset = v.cursor ?? 0;
  const page = order.slice(offset, offset + PAGE_SIZE);
  return { pages: [...v.pages, page], cursor: offset + PAGE_SIZE };
}

function loadKeyset(v: ViewerState, order: string[], keys: Record<string, number>): ViewerState {
  const page = order.filter((id) => v.cursor === null || keys[id] < v.cursor).slice(0, PAGE_SIZE);
  const lastId = page[page.length - 1];
  return { pages: [...v.pages, page], cursor: lastId === undefined ? v.cursor : keys[lastId] };
}

function moveTo(order: string[], keys: Record<string, number>, id: string, to: number) {
  const others = order.filter((x) => x !== id);
  const next = [...others.slice(0, to), id, ...others.slice(to)];
  const above = to > 0 ? keys[others[to - 1]] : null;
  const below = to < others.length ? keys[others[to]] : 0;
  const key = above === null ? Math.max(...Object.values(keys)) + 100 : below + Math.floor((above - below) / 2);
  return { order: next, keys: { ...keys, [id]: key } };
}

/**
 * The scenario shown in the article: 12 posts, 3 per page.
 * The viewer loads page 1, the owner moves J to the top, the viewer loads
 * page 2, the owner moves B to just after I, and the viewer loads pages 3 and 4.
 */
export function scrollScenario(): ScrollStep[] {
  let order = [...LAB_POSTS];
  let keys: Record<string, number> = {};
  order.forEach((id, i) => (keys[id] = (order.length - i) * 100));
  let offset: ViewerState = { pages: [], cursor: null };
  let keyset: ViewerState = { pages: [], cursor: null };
  let version = 0;
  const steps: ScrollStep[] = [];
  const snap = (kind: ScrollStep["kind"], extra: Partial<ScrollStep> = {}) =>
    steps.push({ kind, order: [...order], keys: { ...keys }, offset, keyset, version, ...extra });

  snap("start");
  const load = (page: number) => {
    offset = loadOffset(offset, order);
    keyset = loadKeyset(keyset, order, keys);
    snap("load", { page });
  };
  const move = (id: string, to: number) => {
    ({ order, keys } = moveTo(order, keys, id, to));
    version++;
    snap("move", { moved: id });
  };

  load(1);
  move("J", 0);
  load(2);
  move("B", order.indexOf("I")); // lands directly after I
  load(3);
  load(4);
  snap("summary");
  return steps;
}

export function summarizeViewer(v: ViewerState, finalOrder: string[], moved: string[]): ViewerSummary {
  const received = v.pages.flat();
  const seen = new Set<string>();
  const duplicates: string[] = [];
  for (const id of received) {
    if (seen.has(id) && !duplicates.includes(id)) duplicates.push(id);
    seen.add(id);
  }
  const missing = finalOrder.filter((id) => !seen.has(id));
  const unrelated = [...duplicates, ...missing].filter((id) => !moved.includes(id));
  return { received, duplicates, missing, unrelated };
}

/** What a client shows after dropping posts it already has (deduplication by post ID). */
export function dedupe(received: string[]): string[] {
  const seen = new Set<string>();
  return received.filter((id) => (seen.has(id) ? false : (seen.add(id), true)));
}
