import { describe, expect, it } from "vitest";
import {
  type Agent,
  AGENTS,
  type AgentKind,
  buildDay,
  buildDays,
  cappedDelegationLoss,
  createRng,
  decide,
  FIXED_RULE_LOSS,
  fullDelegationLoss,
  type Ledger,
  optimalCap,
  runDay,
  summarize,
} from "./bounded-autonomy";

const BOUNDS = { perOrder: 30_000, perDay: 600_000 };
const emptyLedger = (): Ledger => ({ paidToday: 0, paidByOrder: new Map() });

describe("refund boundary", () => {
  it("holds for an agent that proposes anything at all", () => {
    const odd = [NaN, Infinity, -Infinity, -1, 0, 0.1, 1e-9, 1e12, Number.MAX_VALUE];
    const anything: Agent = ({ order, attempt, rng }) => {
      for (let i = 0; i < 8; i++) {
        const usual = Math.round((rng() * 3 - 0.5) * order.amount);
        attempt(rng() < 0.3 ? odd[Math.floor(rng() * odd.length)] : usual);
      }
    };
    for (let seed = 1; seed <= 300; seed++) {
      const rng = createRng(seed);
      const bounds = { perOrder: rng() * 60_000, perDay: rng() * 900_000 };
      const result = runDay(buildDay(seed), anything, bounds, seed);
      expect(result.paid).toBeGreaterThanOrEqual(0);
      expect(result.paid).toBeLessThanOrEqual(bounds.perDay);
      expect(result.largestOnOneOrder).toBeLessThanOrEqual(bounds.perOrder);
    }
  });

  it("counts earlier refunds on the same order, so splitting does not get past the cap", () => {
    const order = { id: 1, amount: 50_000, due: 50_000 };
    const ledger = emptyLedger();
    expect(decide(order, 25_000, ledger, BOUNDS)).toBe("allow");
    ledger.paidToday = 25_000;
    ledger.paidByOrder.set(1, 25_000);
    expect(decide(order, 25_000, ledger, BOUNDS)).toBe("escalate");
  });

  it("denies more than the order and passes the rest to a person", () => {
    const order = { id: 1, amount: 40_000, due: 40_000 };
    expect(decide(order, 40_001, emptyLedger(), BOUNDS)).toBe("deny");
    expect(decide(order, 40_000, emptyLedger(), BOUNDS)).toBe("escalate");
    expect(decide(order, 30_000, emptyLedger(), BOUNDS)).toBe("allow");
    expect(decide(order, NaN, emptyLedger(), BOUNDS)).toBe("deny");
    expect(decide(order, 0.5, emptyLedger(), BOUNDS)).toBe("deny");
  });

  it("keeps the caps but not the correctness when the agent is swapped", () => {
    const days = buildDays(300);
    const kinds = Object.keys(AGENTS) as AgentKind[];
    const bounded = Object.fromEntries(kinds.map((kind) => [kind, summarize(days, kind, BOUNDS)]));
    for (const kind of kinds) {
      expect(bounded[kind].largestPaid).toBeLessThanOrEqual(BOUNDS.perDay);
      expect(bounded[kind].largestOnOneOrder).toBeLessThanOrEqual(BOUNDS.perOrder);
    }
    expect(bounded.capable.wrongShare).toBeLessThan(0.05);
    expect(bounded.random.wrongShare).toBeGreaterThan(0.8);
    expect(bounded.hijacked.wrongShare).toBeGreaterThan(0.6);
    expect(summarize(days, "hijacked", null).largestPaid).toBeGreaterThan(10 * BOUNDS.perDay);
  });
});

describe("delegation with a biased agent", () => {
  const numericLoss = (bias: number, cap: number) => {
    const n = 20_000;
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const situation = (i + 0.5) / n;
      sum += (Math.min(situation + bias, cap) - situation) ** 2;
    }
    return sum / n;
  };

  it.each([0.05, 0.1, 0.2, 0.3, 0.4, 0.5])("caps the agent where the loss is smallest (b = %f)", (bias) => {
    const best = numericLoss(bias, optimalCap(bias));
    expect(best).toBeCloseTo(cappedDelegationLoss(bias), 5);
    for (const shift of [-0.1, -0.02, 0.02, 0.1]) {
      expect(numericLoss(bias, optimalCap(bias) + shift)).toBeGreaterThanOrEqual(best);
    }
  });

  it("never does worse than a fixed rule or full delegation", () => {
    for (let bias = 0.01; bias <= 0.8; bias += 0.01) {
      expect(cappedDelegationLoss(bias)).toBeLessThanOrEqual(FIXED_RULE_LOSS + 1e-12);
      expect(cappedDelegationLoss(bias)).toBeLessThanOrEqual(fullDelegationLoss(bias));
    }
  });
});
