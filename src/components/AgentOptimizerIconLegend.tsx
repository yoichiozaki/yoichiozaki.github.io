import { DiagramIcon, type DiagramIconName } from "./DiagramIcon";

/**
 * The icons the agent-optimizer-anatomy post uses in its figures, with what each one stands for.
 * Archify diagrams carry them in each box's corner (diagrams/agent-optimizer-anatomy/icons.json);
 * the React figures use DiagramIcon with the same meanings.
 *
 * Usage in MDX: <AgentOptimizerIconLegend />
 */

type Lang = "ja" | "en";
type Group = { title: Record<Lang, string>; items: [DiagramIconName, Record<Lang, string>][] };

const GROUPS: Group[] = [
  {
    title: { ja: "役割", en: "Roles" },
    items: [
      ["agent", { ja: "エージェント", en: "Agent" }],
      ["optimizer", { ja: "Agent Optimizer", en: "Agent Optimizer" }],
      ["reflector", { ja: "反省役", en: "Reflector" }],
      ["judge", { ja: "採点役・採点", en: "Judge, scoring" }],
      ["model", { ja: "モデル", en: "Model" }],
    ],
  },
  {
    title: { ja: "データ", en: "Data" },
    items: [
      ["query", { ja: "依頼文", en: "Query" }],
      ["answer", { ja: "回答", en: "Answer" }],
      ["example", { ja: "事例（1 件）", en: "Example (one row)" }],
      ["dataset", { ja: "データセット", en: "Dataset" }],
      ["answerkey", { ja: "正解", en: "Ground truth" }],
      ["criteria", { ja: "採点の基準", en: "Criteria" }],
      ["score", { ja: "点数", en: "Score" }],
      ["records", { ja: "記録", en: "Records" }],
    ],
  },
  {
    title: { ja: "設定とコード", en: "Configuration and code" },
    items: [
      ["config", { ja: "設定", en: "Configuration" }],
      ["instructions", { ja: "指示文", en: "Instructions" }],
      ["skill", { ja: "スキル", en: "Skill" }],
      ["tool", { ja: "ツール", en: "Tool" }],
      ["file", { ja: "ファイル", en: "File" }],
      ["folder", { ja: "フォルダー", en: "Folder" }],
      ["code", { ja: "コード・関数", en: "Code, function" }],
      ["env", { ja: "環境変数", en: "Environment variable" }],
      ["version", { ja: "エージェントのバージョン", en: "Agent version" }],
      ["commit", { ja: "コミット", en: "Commit" }],
    ],
  },
  {
    title: { ja: "操作とその他", en: "Actions and more" },
    items: [
      ["cli", { ja: "azd のコマンド", en: "azd command" }],
      ["api", { ja: "API", en: "API" }],
      ["copy", { ja: "写す", en: "Copy" }],
      ["search", { ja: "探す", en: "Search" }],
      ["calc", { ja: "計算", en: "Calculation" }],
      ["cost", { ja: "費用", en: "Cost" }],
      ["chart", { ja: "集計", en: "Aggregation" }],
      ["article", { ja: "記事", en: "Article" }],
    ],
  },
  {
    title: { ja: "状態と判定", en: "States and outcomes" },
    items: [
      ["decision", { ja: "条件で分かれる", en: "Branch on a condition" }],
      ["active", { ja: "進行中", en: "In progress" }],
      ["success", { ja: "うまくいく", en: "Works" }],
      ["failure", { ja: "うまくいかない", en: "Does not work" }],
      ["stop", { ja: "終わる", en: "Ends" }],
    ],
  },
];

const CAPTION: Record<Lang, string> = {
  ja: "この記事の図で使うアイコン。四角の左上や項目名の前のアイコンが、それが何かを表す。",
  en: "The icons used in this article's figures. The icon in a box's top-left corner or before a label shows what it is.",
};

/** Icon names the legend explains. Exported for tests. */
export const LEGEND_ICONS: DiagramIconName[] = GROUPS.flatMap((group) => group.items.map(([name]) => name));

export function AgentOptimizerIconLegend({ locale }: { locale: string }) {
  const lang: Lang = locale === "en" ? "en" : "ja";
  return (
    <figure className="not-prose my-8">
      <div className="rounded-xl border border-border bg-background px-4 py-4 sm:px-5">
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[auto_minmax(0,1fr)]">
          {GROUPS.map((group) => (
            <div key={group.title.en} className="contents">
              <dt className="text-xs font-medium text-foreground sm:pt-0.5">{group.title[lang]}</dt>
              <dd>
                <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-foreground/85">
                  {group.items.map(([name, label]) => (
                    <li key={name} className="inline-flex items-center gap-1.5">
                      <DiagramIcon name={name} className="h-4 w-4 text-[#5b80a8] dark:text-[#a9c3df]" />
                      {label[lang]}
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <figcaption className="mt-2 px-1 text-sm text-muted-foreground">{CAPTION[lang]}</figcaption>
    </figure>
  );
}
