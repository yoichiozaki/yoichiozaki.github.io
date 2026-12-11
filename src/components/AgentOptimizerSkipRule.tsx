import rawFigures from "@/data/agent-optimizer-anatomy-figures.json";
import { AgentOptimizerSkipRuleView, type SkipCase } from "./AgentOptimizerSkipRuleView";

/**
 * Section 3.2 of agent-optimizer-anatomy, acted out: which rows each full evaluation left out, and why.
 * The data come from src/data/agent-optimizer-anatomy-figures.json (see AgentOptimizerChart.tsx).
 *
 * Usage in MDX: <AgentOptimizerSkipRule />
 */

type Coverage = {
  size: number;
  candidates: { candidate: string; round: number | null; screening_positions: number[]; missing_positions: number[]; evaluated: number }[];
};
const figures = rawFigures as unknown as {
  run_a: { coverage: Coverage };
  run_b: { coverage: Coverage };
  baseline_errors: { sizes: { train: number } };
};

/**
 * The rule the observations point to: a full evaluation leaves out the rows whose positions were solved in the
 * screening that produced the candidate, in whichever dataset it runs on.
 */
export function leftOutByPosition(screening: number[], size: number): number[] {
  return [...new Set(screening)].filter((position) => position <= size).sort((a, b) => a - b);
}

/** The accepted candidates of both runs, with the rows their full evaluations left out as observed. */
export function skipCases(): SkipCase[] {
  const trainSize = figures.baseline_errors.sizes.train;
  const cases = (run: "A" | "B", coverage: Coverage): SkipCase[] =>
    coverage.candidates.flatMap((c) =>
      c.round === null
        ? []
        : [
            {
              id: `${run}-${c.candidate}`,
              run,
              candidate: Number(c.candidate.replace(/\D+/g, "")),
              round: c.round,
              screening: c.screening_positions,
              trainSize,
              evalSize: coverage.size,
              evalSet: run === "A" ? "validation" : "training",
              skipped: [...c.missing_positions].sort((a, b) => a - b),
            },
          ],
    );
  return [...cases("A", figures.run_a.coverage), ...cases("B", figures.run_b.coverage)];
}

export function AgentOptimizerSkipRule({ locale }: { locale: string }) {
  return <AgentOptimizerSkipRuleView lang={locale === "en" ? "en" : "ja"} cases={skipCases()} />;
}
