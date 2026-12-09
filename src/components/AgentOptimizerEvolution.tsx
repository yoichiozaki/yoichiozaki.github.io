import rawEvolution from "@/data/agent-optimizer-anatomy-evolution.json";
import rawFigures from "@/data/agent-optimizer-anatomy-figures.json";
import {
  AgentOptimizerEvolutionView,
  type ComponentKey,
  type EvolutionChip,
  type EvolutionDoc,
  type EvolutionFile,
  type EvolutionMark,
  type EvolutionStep,
  type EvolutionViewProps,
} from "./AgentOptimizerEvolutionView";

/**
 * Scroll-driven figure for the agent-optimizer-anatomy post: how run A's configuration
 * changed over the nine rounds, shown with the text the agent actually received.
 *
 * The data is src/data/agent-optimizer-anatomy-evolution.json, a copy of
 * data/derived/evolution.json in https://github.com/yoichiozaki/agent-optimizer-anatomy
 * (`uv run python -m analysis.evolution`). Regenerate it there; do not edit it by hand.
 *
 * Usage in MDX: <AgentOptimizerEvolution />
 */

type Lang = "ja" | "en";
type Highlight = { text: string; kind: "report_id" | "receipt" | "amount"; rows: string[] };
type Round = {
  round: number;
  parent: string;
  rows: string[];
  component: ComponentKey;
  chars: { before: number; after: number };
  sizes: Record<ComponentKey, number>;
  origins: Record<ComponentKey, number>;
  doc: EvolutionDoc;
  highlights: Highlight[];
  exact: { parent: number; child: number };
  task_adherence: { parent: number; child: number };
  accepted: boolean;
  candidate: number | null;
  score: number | null;
};
type Evolution = {
  components: ComponentKey[];
  files: Record<ComponentKey, string>;
  baseline: { sizes: Record<ComponentKey, number>; docs: Record<ComponentKey, EvolutionDoc>; score: number };
  rounds: Round[];
};

const evolution = rawEvolution as unknown as Evolution;
const holdout = (rawFigures as unknown as { holdout: { run_a_holdout: { base: { mean: number }; candidate: { mean: number } } } })
  .holdout.run_a_holdout;

/** Lines of the round-3 skill that contradict the policy (section 4.4 of the post). */
export const CONTRADICTIONS: Record<number, string[]> = {
  3: [
    "税込22,002円、2人参加 → 税抜20,001円 → 10,000.5円/人相当なので上限超過として違反",
    "したがって2人参加の交際費なら 10,000円/人ちょうどではなく、実質上限超過として扱うべきケースがある。",
  ],
};

const NAMES: Record<Lang, Record<ComponentKey, { object: string; title: string; chip: string }>> = {
  ja: {
    instructions: { object: "指示文", title: "指示文を書き換えた", chip: "指示文" },
    "skill:foreign-currency": {
      object: "スキル foreign-currency の本文",
      title: "スキル foreign-currency を書き換えた",
      chip: "スキル foreign-currency",
    },
    "skill:per-person-check": {
      object: "スキル per-person-check の本文",
      title: "スキル per-person-check を書き換えた",
      chip: "スキル per-person-check",
    },
    tools: { object: "ツール 5 つの説明", title: "ツール 5 つの説明を書き換えた", chip: "ツール 5 つの説明" },
  },
  en: {
    instructions: { object: "the instructions", title: "Rewrote the instructions", chip: "instructions" },
    "skill:foreign-currency": {
      object: "the body of skill foreign-currency",
      title: "Rewrote skill foreign-currency",
      chip: "skill foreign-currency",
    },
    "skill:per-person-check": {
      object: "the body of skill per-person-check",
      title: "Rewrote skill per-person-check",
      chip: "skill per-person-check",
    },
    tools: { object: "the five tool descriptions", title: "Rewrote the five tool descriptions", chip: "five tool descriptions" },
  },
};

/** What the article says about particular rounds, next to the numbers that come from the data. */
const NOTES: Record<Lang, Record<number, string>> = {
  ja: {
    3: "赤で示した 2 か所は、規程と違う規則である。規程では 1 人あたりの金額の 1 円未満を切り捨てるので、10,000.5 円は 10,000 円で、違反にならない（4.4 節）。",
    4: "書き換わったのは説明だけで、型、必須の指定、enum は変わっていない（4.3 節）。",
    5: "task_adherence では子が 3 件とも合格したが、手元の採点では 3 件とも不正解だった（5.4 節）。",
    9: "親は候補 2 なので、ラウンド 8 で書き換えたツールの説明を引き継いでいる。task_adherence では子が 3 件とも不合格だったが、受理された（5.4 節）。",
  },
  en: {
    3: "The two passages marked in red contradict the policy. The policy truncates per-person amounts to whole yen, so JPY 10,000.5 is JPY 10,000 and not a violation (section 4.4).",
    4: "Only the descriptions changed; types, required fields, and enums stayed the same (section 4.3).",
    5: "task_adherence passed the child on all three rows, but by my scoring it got all three wrong (section 5.4).",
    9: "The parent was candidate 2, so the tool descriptions rewritten in round 8 carried over. task_adherence failed the child on all three rows, yet it was accepted (section 5.4).",
  },
};

const LABELS: Record<Lang, EvolutionViewProps["labels"]> = {
  ja: {
    caption: "Run A の設定の移り変わり",
    hint: "スクロールすると、ラウンドごとに、書き換えられた部品の本文と、親と子を比べた結果が順に表示される。ラウンドの番号を押すと、そのラウンドに移る。",
    unit: "文字",
    jump: "ラウンドへ移動",
    files: "設定ファイル",
    changed: "ここで書き換え",
    pane: { before: "", after: " の本文" },
    legendValue: "screening の 3 件にあった ID・外貨の金額",
    legendRule: "規程と違う規則",
    legendAccepted: "受理された試行",
    note: null,
  },
  en: {
    caption: "How run A's configuration changed",
    hint: "As you scroll, each round shows the text of the rewritten component and how the parent and the child compared. Select a round number to jump to it.",
    unit: "characters",
    jump: "Jump to a round",
    files: "Configuration files",
    changed: "rewritten here",
    pane: { before: "Text of ", after: "" },
    legendValue: "IDs and foreign amounts from the three screening rows",
    legendRule: "Rules that contradict the policy",
    legendAccepted: "Accepted attempt",
    note: "The text is in Japanese, as the agent received it.",
  },
};

const MAX_CHARS = 3500;

function formatters(lang: Lang) {
  const number = new Intl.NumberFormat(lang === "ja" ? "ja-JP" : "en-US");
  const n = (value: number) => number.format(value);
  const rows = (names: string[]) =>
    names.map((name, i) => (i === 0 ? name : name.replace(/^(train|val)-/, ""))).join(lang === "ja" ? "、" : ", ");
  const percent = (value: number) => `${(value * 100).toFixed(1)}%`;
  return { n, rows, percent };
}

function valueSentences(lang: Lang, highlights: Highlight[]): string[] {
  const ids = highlights.filter((h) => h.kind === "report_id").map((h) => h.text);
  const receipts = highlights.filter((h) => h.kind === "receipt").map((h) => h.text);
  const amounts = highlights.filter((h) => h.kind === "amount").map((h) => h.text);
  const sentences: string[] = [];
  if (lang === "ja") {
    const query = [ids.length ? `申請 ID ${ids.join("、")}` : "", receipts.length ? `受付番号 ${receipts.join("、")}` : ""]
      .filter(Boolean)
      .join(" と");
    if (query) sentences.push(`${query} は、この 3 件の依頼文にあったものである。`);
    if (amounts.length) sentences.push(`${amounts.join(" と ")} は、この 3 件の申請の明細にあった金額である。`);
    if (!sentences.length) sentences.push("子の本文には、この 3 件の申請 ID、受付番号、外貨の金額は入らなかった。");
    return sentences;
  }
  const plural = (word: string, count: number) => (count > 1 ? `${word}s` : word);
  const query = [
    ids.length ? `${plural("Report ID", ids.length)} ${ids.join(", ")}` : "",
    receipts.length ? `${plural("receipt number", receipts.length)} ${receipts.join(", ")}` : "",
  ]
    .filter(Boolean)
    .join(" and ");
  if (query) {
    const verb = ids.length + receipts.length > 1 ? "come" : "comes";
    sentences.push(`${query.charAt(0).toUpperCase()}${query.slice(1)} ${verb} from these three rows' queries.`);
  }
  if (amounts.length)
    sentences.push(`${amounts.join(" and ")} ${amounts.length > 1 ? "are amounts" : "is an amount"} from the lines of these three reports.`);
  if (!sentences.length) sentences.push("The child's text contains none of these three rows' report IDs, receipt numbers, or foreign amounts.");
  return sentences;
}

function markLabel(lang: Lang, highlight: Highlight): string {
  const rows = highlight.rows.join(lang === "ja" ? "、" : ", ");
  if (lang === "ja") {
    const kind = { report_id: "申請 ID", receipt: "受付番号", amount: "金額" }[highlight.kind];
    const source = highlight.kind === "amount" ? "申請の明細" : "依頼文";
    return `${kind}。${rows} の${source}にあった値`;
  }
  const kind = { report_id: "Report ID", receipt: "Receipt number", amount: "Amount" }[highlight.kind];
  return highlight.kind === "amount" ? `${kind} from a line of ${rows}'s report` : `${kind} from the query of ${rows}`;
}

/** Everything the client view needs, localized. Exported for tests. */
export function buildEvolutionView(lang: Lang): EvolutionViewProps {
  const { n, rows, percent } = formatters(lang);
  const ja = lang === "ja";
  const names = NAMES[lang];
  const keys = evolution.components;

  const docs: Record<string, EvolutionDoc> = {};
  const marks: Record<string, EvolutionMark[]> = {};
  const baseDocs = Object.fromEntries(keys.map((key) => [key, `base:${key}`])) as Record<ComponentKey, string>;
  for (const key of keys) docs[`base:${key}`] = evolution.baseline.docs[key];

  const files = (sizes: Record<ComponentKey, number>, origins: Record<ComponentKey, number>, changed: ComponentKey | null) =>
    keys.map<EvolutionFile>((key) => ({
      key,
      path: evolution.files[key],
      chars: sizes[key],
      origin: origins[key] === 0 ? (ja ? "ベースライン" : "baseline") : ja ? `ラウンド ${origins[key]}` : `round ${origins[key]}`,
      changed: key === changed,
    }));
  const zero = Object.fromEntries(keys.map((key) => [key, 0])) as Record<ComponentKey, number>;

  const steps: EvolutionStep[] = [
    {
      id: "baseline",
      heading: ja ? "ベースライン" : "Baseline",
      title: ja ? "最適化にかける前の設定" : "The configuration before optimization",
      paragraphs: ja
        ? [
            `指示文は ${n(evolution.baseline.sizes.instructions)} 文字、スキル 2 つの本文は ${n(evolution.baseline.sizes["skill:foreign-currency"])} 文字と ${n(evolution.baseline.sizes["skill:per-person-check"])} 文字、ツール 5 つの説明は合わせて ${n(evolution.baseline.sizes.tools)} 文字しかない。Agent Optimizer の点数は ${evolution.baseline.score.toFixed(3)} だった。`,
            "ここから Agent Optimizer は 9 回のラウンドで、毎回 1 つの部品を書き換えた子を作った。スクロールすると、ラウンドごとに設定が差し替わっていく。",
          ]
        : [
            `The instructions are ${n(evolution.baseline.sizes.instructions)} characters, the two skill bodies ${n(evolution.baseline.sizes["skill:foreign-currency"])} and ${n(evolution.baseline.sizes["skill:per-person-check"])}, and the five tool descriptions ${n(evolution.baseline.sizes.tools)} in total. The Agent Optimizer score was ${evolution.baseline.score.toFixed(3)}.`,
            "From here, Agent Optimizer made a child with one component rewritten in each of nine rounds. As you scroll, the configuration is replaced round by round.",
          ],
      context: ja ? "ベースラインの設定" : "The baseline configuration",
      files: files(evolution.baseline.sizes, zero, null),
      docs: baseDocs,
      focus: "instructions",
      before: null,
      stats: [ja ? `Agent Optimizer の点数 ${evolution.baseline.score.toFixed(3)}` : `Agent Optimizer score ${evolution.baseline.score.toFixed(3)}`],
      verdict: null,
    },
  ];

  const docsOf = new Map<string, Record<ComponentKey, string>>([["baseline", baseDocs]]);
  const chips: EvolutionChip[] = [{ step: 0, text: "B", label: ja ? "ベースライン" : "Baseline", component: null, accepted: false }];

  for (const round of evolution.rounds) {
    const id = `r${round.round}`;
    docs[id] = round.doc;
    marks[id] = [
      ...round.highlights.map<EvolutionMark>((h) => ({ text: h.text, kind: "value", label: markLabel(lang, h) })),
      ...(CONTRADICTIONS[round.round] ?? []).map<EvolutionMark>((text) => ({
        text,
        kind: "rule",
        label: ja ? "規程と違う規則（4.4 節）" : "Contradicts the policy (section 4.4)",
      })),
    ];
    const parentDocs = docsOf.get(round.parent);
    if (!parentDocs) throw new Error(`Round ${round.round}: unknown parent ${round.parent}`);
    const ownDocs = { ...parentDocs, [round.component]: id };
    docsOf.set(round.candidate ? `candidate_${round.candidate}` : `round_${round.round}`, ownDocs);

    const name = names[round.component];
    const parent = round.parent === "baseline" ? (ja ? "ベースライン" : "the baseline") : ja ? `候補 ${round.parent.split("_")[1]}` : `candidate ${round.parent.split("_")[1]}`;
    const verdict = round.accepted
      ? { accepted: true, label: ja ? `受理 → 候補 ${round.candidate}` : `Accepted → candidate ${round.candidate}` }
      : { accepted: false, label: ja ? "不採用" : "Rejected" };
    const result = ja
      ? `同じ 3 件で、手元の採点の正解は親が ${round.exact.parent} 件、子が ${round.exact.child} 件だった。` +
        (round.accepted
          ? `子は受理されて全件評価に進み、候補 ${round.candidate} になった（Agent Optimizer の点数 ${round.score?.toFixed(3)}）。`
          : "子は不採用になった。")
      : `On the same three rows, my scoring found ${round.exact.parent} correct for the parent and ${round.exact.child} for the child. ` +
        (round.accepted
          ? `The child was accepted, went on to a full evaluation, and became candidate ${round.candidate} (Agent Optimizer score ${round.score?.toFixed(3)}).`
          : "The child was rejected.");

    steps.push({
      id,
      heading: ja ? `ラウンド ${round.round}` : `Round ${round.round}`,
      title: name.title,
      paragraphs: [
        ja
          ? `親（${parent}）が訓練用の 3 件（${rows(round.rows)}）を解いたあと、反省役が${name.object}を書き換えた子を作った。${n(round.chars.before)} 文字が ${n(round.chars.after)} 文字になった。`
          : `The parent (${parent}) solved three training rows (${rows(round.rows)}), and then the reflector made a child with ${name.object} rewritten. ${n(round.chars.before)} characters became ${n(round.chars.after)}.`,
        ...valueSentences(lang, round.highlights),
        result,
        ...(NOTES[lang][round.round] ? [NOTES[lang][round.round]] : []),
      ],
      context: ja ? `ラウンド ${round.round} の子の設定` : `Round ${round.round}: the child's configuration`,
      files: files(round.sizes, round.origins, round.component),
      docs: ownDocs,
      focus: round.component,
      before: { docId: parentDocs[round.component], chars: round.chars.before },
      stats: ja
        ? [`screening: ${rows(round.rows)}`, `手元の正解 ${round.exact.parent} → ${round.exact.child}`, `task_adherence 合格 ${round.task_adherence.parent} → ${round.task_adherence.child}`]
        : [`Screening: ${rows(round.rows)}`, `My scoring ${round.exact.parent} → ${round.exact.child}`, `task_adherence passes ${round.task_adherence.parent} → ${round.task_adherence.child}`],
      verdict,
    });
    chips.push({
      step: steps.length - 1,
      text: String(round.round),
      label: ja ? `ラウンド ${round.round}：${name.chip}（${verdict.label}）` : `Round ${round.round}: ${name.chip} (${verdict.label})`,
      component: round.component,
      accepted: round.accepted,
    });
  }

  const winner = evolution.rounds
    .filter((round) => round.accepted)
    .reduce((best, round) => ((round.score ?? 0) > (best.score ?? 0) ? round : best));
  const origins = winner.origins;
  if (origins["skill:foreign-currency"] !== 0 || origins["skill:per-person-check"] !== 0) {
    throw new Error("The winner's skills changed; update the winner step's text.");
  }
  steps.push({
    id: "winner",
    heading: ja ? "勝者" : "Winner",
    title: ja ? `候補 ${winner.candidate}` : `Candidate ${winner.candidate}`,
    paragraphs: ja
      ? [
          `Agent Optimizer の点数がいちばん高かった候補 ${winner.candidate} が勝者になった。指示文はラウンド ${origins.instructions}、ツールの説明はラウンド ${origins.tools} で書き換えたもので、スキル 2 つはベースラインのままである。`,
          `Agent Optimizer の点数は ${evolution.baseline.score.toFixed(3)} から ${winner.score?.toFixed(3)} に上がった。最適化に使っていないホールドアウトでは、正解率が ${percent(holdout.base.mean)} から ${percent(holdout.candidate.mean)} に上がったが、この件数では誤差と区別できない（第 8 章）。`,
        ]
      : [
          `Candidate ${winner.candidate}, which had the highest Agent Optimizer score, was the winner. Its instructions come from round ${origins.instructions} and its tool descriptions from round ${origins.tools}; both skills are still the baseline's.`,
          `The Agent Optimizer score rose from ${evolution.baseline.score.toFixed(3)} to ${winner.score?.toFixed(3)}. On the holdout, which the optimization never used, accuracy rose from ${percent(holdout.base.mean)} to ${percent(holdout.candidate.mean)}, but with this many rows the gain cannot be told apart from noise (chapter 8).`,
        ],
    context: ja ? `候補 ${winner.candidate} の設定` : `Candidate ${winner.candidate}'s configuration`,
    files: files(winner.sizes, origins, null),
    docs: docsOf.get(`candidate_${winner.candidate}`) ?? baseDocs,
    focus: "instructions",
    before: null,
    stats: ja
      ? [`Agent Optimizer の点数 ${evolution.baseline.score.toFixed(3)} → ${winner.score?.toFixed(3)}`, `ホールドアウトの正解率 ${percent(holdout.base.mean)} → ${percent(holdout.candidate.mean)}`]
      : [`Agent Optimizer score ${evolution.baseline.score.toFixed(3)} → ${winner.score?.toFixed(3)}`, `Holdout accuracy ${percent(holdout.base.mean)} → ${percent(holdout.candidate.mean)}`],
    verdict: null,
  });
  chips.push({ step: steps.length - 1, text: "★", label: ja ? `勝者：候補 ${winner.candidate}` : `Winner: candidate ${winner.candidate}`, component: null, accepted: false });

  return { lang, steps, docs, marks, chips, labels: LABELS[lang], maxChars: MAX_CHARS };
}

export function AgentOptimizerEvolution({ locale }: { locale: string }) {
  return <AgentOptimizerEvolutionView {...buildEvolutionView(locale === "en" ? "en" : "ja")} />;
}
