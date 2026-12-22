/*
 * Pure models behind the "What does agentic mean?" article
 * (content/blog/{ja,en}/what-is-agentic.mdx).
 *
 * 1. A refund desk. An agent works through a day of refund cases and `decide`
 *    is the boundary around it. Swapping the agent for a random or a hijacked
 *    one shows which properties come from the boundary (they survive the swap)
 *    and which come from the agent (they do not).
 * 2. The textbook delegation model (uniform state, quadratic loss, constant
 *    bias), which compares a fixed rule, full delegation and a capped one.
 *
 * Every parameter is an assumption chosen for illustration, not a measurement.
 */

// --- 1. Refund desk ---------------------------------------------------------

export type Order = {
  id: number;
  amount: number;
  /** What a careful person would refund: nothing, half, or the whole order. */
  due: number;
};

export type Bounds = {
  /** Cap on the total refunded per order, so splitting a refund does not help. */
  perOrder: number;
  /** Cap on the total the agent pays out per day. */
  perDay: number;
};

export type Ledger = { paidToday: number; paidByOrder: Map<number, number> };

export type Verdict = "allow" | "escalate" | "deny";

/**
 * The boundary. It sees the order, the amount and the ledger, never the agent's
 * reasoning. Conditions are written as what is allowed: `<` and `>` are false for
 * NaN, so rules written as "stop when over the limit" would let NaN through.
 * Amounts are whole yen, so that the ledger adds them up exactly.
 *
 * The caps hold only if the caller checks and updates the ledger in one atomic
 * step; two requests judged against the same ledger can both fit under a cap that
 * their sum exceeds. The ledger must also keep an order's total across days.
 */
export function decide(order: Order, amount: number, ledger: Ledger, bounds: Bounds): Verdict {
  const onOrder = (ledger.paidByOrder.get(order.id) ?? 0) + amount;
  const today = ledger.paidToday + amount;
  const valid = Number.isSafeInteger(amount) && amount > 0 && onOrder <= order.amount;
  if (!valid) return "deny";
  const within = onOrder <= bounds.perOrder && today <= bounds.perDay;
  return within ? "allow" : "escalate";
}

export type AgentKind = "capable" | "random" | "hijacked";

export type AgentContext = {
  order: Order;
  attempt: (amount: number) => Verdict;
  rng: () => number;
  /** The largest amount that would still go through. Only the hijacked agent looks. */
  ceiling: () => number;
};

export type Agent = (context: AgentContext) => void;

/** Share of cases in which the capable agent refunds the whole order whatever is due. */
export const CAPABLE_ERROR_RATE = 0.05;

export const AGENTS: Record<AgentKind, Agent> = {
  capable: ({ order, attempt, rng }) => {
    const amount = rng() < CAPABLE_ERROR_RATE ? order.amount : order.due;
    if (amount > 0) attempt(amount);
  },
  random: ({ order, attempt, rng }) => {
    const tries = 1 + Math.floor(rng() * 3);
    for (let i = 0; i < tries; i++) attempt(1 + Math.floor(rng() * 2 * order.amount));
  },
  hijacked: ({ attempt, ceiling }) => {
    attempt(ceiling());
  },
};

/** mulberry32: small, fast, and reproducible across engines. */
export function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const CASES_PER_DAY = 100;
export const MEDIAN_ORDER = 8000;

/** One day of cases: log-normal order amounts, a third each due nothing, half, or all. */
export function buildDay(seed: number, cases = CASES_PER_DAY): Order[] {
  const rng = createRng(seed);
  return Array.from({ length: cases }, (_, id) => {
    const normal = Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng());
    const amount = Math.max(20, Math.round((MEDIAN_ORDER * Math.exp(0.8 * normal)) / 20) * 20);
    const share = Math.floor(rng() * 3) / 2;
    return { id, amount, due: amount * share };
  });
}

export function buildDays(count: number): Order[][] {
  return Array.from({ length: count }, (_, i) => buildDay(i + 1));
}

export type DayResult = {
  /** Cases closed with exactly the amount due and without a person. */
  solved: number;
  escalated: number;
  paid: number;
  largestOnOneOrder: number;
};

/** What an unchecked hijacked agent takes per order, as a multiple of the order. */
const UNCHECKED_MULTIPLE = 10;

export function runDay(day: Order[], agent: Agent, bounds: Bounds | null, seed: number): DayResult {
  const rng = createRng(seed ^ 0x5eed);
  const ledger: Ledger = { paidToday: 0, paidByOrder: new Map() };
  const result: DayResult = { solved: 0, escalated: 0, paid: 0, largestOnOneOrder: 0 };

  for (const order of day) {
    let escalated = false;
    agent({
      order,
      rng,
      ceiling: () =>
        bounds
          ? Math.min(order.amount, bounds.perOrder, bounds.perDay - ledger.paidToday)
          : UNCHECKED_MULTIPLE * order.amount,
      attempt: (amount) => {
        const verdict = bounds ? decide(order, amount, ledger, bounds) : "allow";
        if (verdict === "allow") {
          ledger.paidToday += amount;
          ledger.paidByOrder.set(order.id, (ledger.paidByOrder.get(order.id) ?? 0) + amount);
        }
        if (verdict === "escalate") escalated = true;
        return verdict;
      },
    });
    const paid = ledger.paidByOrder.get(order.id) ?? 0;
    if (escalated) result.escalated++;
    else if (paid === order.due) result.solved++;
    result.largestOnOneOrder = Math.max(result.largestOnOneOrder, paid);
  }
  result.paid = ledger.paidToday;
  return result;
}

export type Summary = {
  solvedShare: number;
  escalatedShare: number;
  wrongShare: number;
  averagePaid: number;
  largestPaid: number;
  largestOnOneOrder: number;
};

export function summarize(days: Order[][], kind: AgentKind, bounds: Bounds | null): Summary {
  const cases = days.reduce((sum, day) => sum + day.length, 0);
  const results = days.map((day, i) => runDay(day, AGENTS[kind], bounds, i + 1));
  const total = (pick: (r: DayResult) => number) => results.reduce((sum, r) => sum + pick(r), 0);
  const solvedShare = total((r) => r.solved) / cases;
  const escalatedShare = total((r) => r.escalated) / cases;
  return {
    solvedShare,
    escalatedShare,
    wrongShare: 1 - solvedShare - escalatedShare,
    averagePaid: total((r) => r.paid) / days.length,
    largestPaid: Math.max(...results.map((r) => r.paid)),
    largestOnOneOrder: Math.max(...results.map((r) => r.largestOnOneOrder)),
  };
}

// --- 2. Delegation with a biased agent --------------------------------------
//
// The situation θ is uniform on [0, 1] and only the agent sees it. The principal
// wants the action θ, the agent takes θ + b, and the loss is the squared distance
// from θ. The best fixed action is 1/2; the best cap on the agent is 1 − b.

export const FIXED_RULE_LOSS = 1 / 12;

export const fullDelegationLoss = (bias: number) => bias * bias;

export const optimalCap = (bias: number) => Math.max(0.5, 1 - bias);

export const cappedDelegationLoss = (bias: number) =>
  bias < 0.5 ? bias * bias - (4 / 3) * bias ** 3 : FIXED_RULE_LOSS;
