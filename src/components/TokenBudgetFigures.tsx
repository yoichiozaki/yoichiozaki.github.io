import { DiagramIcon } from "./DiagramIcon";

const divisions = [
  { name: "CoreAI", min: 40, median: 975, max: 16000 },
  { name: "Security", min: 58, median: 526, max: 10000 },
  { name: "Microsoft AI", min: 45, median: 490, max: 10000 },
  { name: "Cloud + AI", min: 1, median: 325, max: 15000 },
  { name: "Experiences and Devices", min: 1, median: 250, max: 3391 },
  { name: "Azure", min: 1, median: 241, max: 7500 },
  { name: "MCAPS", min: 1, median: 134, max: 28000 },
];

const ticks = [1, 10, 100, 1000, 10000];
const position = (dollars: number) => `${(Math.log10(dollars) / Math.log10(30000)) * 100}%`;

export function MicrosoftUsageRanges({ locale }: { locale: string }) {
  const ja = locale === "ja";
  return (
    <figure className="not-prose my-8 text-sm tabular-nums">
      <div className="rounded-xl border border-border bg-background p-4 sm:p-5">
        <div className="flex items-center gap-2 font-medium">
          <DiagramIcon name="chart" />
          {ja ? "Microsoft 7 部門の AI 利用額（28 日間の自己申告）" : "Microsoft AI usage by division · 28-day self-reports"}
        </div>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-2">
            <span aria-hidden className="h-0.5 w-6 bg-muted-foreground" />
            {ja ? "最小〜最大" : "Minimum to maximum"}
          </span>
          <span className="flex items-center gap-2">
            <span aria-hidden className="size-2.5 rounded-full bg-accent" />
            {ja ? "中央値" : "Median"}
          </span>
        </div>
        <div className="mt-5 grid grid-cols-[1fr_auto] items-center gap-x-3 sm:grid-cols-[10rem_1fr_3.5rem]">
          <div aria-hidden className="relative col-span-2 h-5 text-xs text-muted-foreground sm:col-span-1 sm:col-start-2 sm:mr-2">
            {ticks.map((tick) => (
              <span key={tick} className={`absolute ${tick === 1 ? "" : "-translate-x-1/2"}`} style={{ left: position(tick) }}>
                ${tick.toLocaleString("en-US")}
              </span>
            ))}
          </div>
          <ul className="col-span-full grid grid-cols-subgrid">
            {divisions.map(({ name, min, median, max }) => (
              <li key={name} className="col-span-full grid grid-cols-subgrid items-center">
                <span className="sm:py-2">{name}</span>
                <div aria-hidden className="relative col-span-full row-start-2 h-6 sm:col-span-1 sm:col-start-2 sm:row-start-1 sm:mr-2 sm:h-full">
                  {ticks.map((tick) => (
                    <span key={tick} className="absolute inset-y-0 w-px bg-border" style={{ left: position(tick) }} />
                  ))}
                  <span
                    className="absolute top-1/2 h-2 -translate-y-1/2 border-x border-muted-foreground before:absolute before:inset-x-0 before:top-1/2 before:h-0.5 before:-translate-y-1/2 before:bg-muted-foreground"
                    style={{ left: position(min), right: `calc(100% - ${position(max)})` }}
                  />
                  <span
                    className="absolute top-1/2 size-3 -translate-1/2 rounded-full border-2 border-background bg-accent"
                    style={{ left: position(median) }}
                  />
                </div>
                <span className="text-right font-medium">
                  <span className="sr-only">{ja ? `最小 ${min} ドル、最大 ${max} ドル、中央値 ` : `Minimum $${min}, maximum $${max}, median `}</span>
                  ${median}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <figcaption className="mt-2 px-1 text-muted-foreground">
        {ja
          ? "横軸は 1 目盛りごとに 10 倍。顧客・パートナー部門（MCAPS）は中央値が最も低く、最大値は最も高い。"
          : "Each tick marks a tenfold increase. Customer and Partner Solutions (MCAPS) had the lowest median and the highest maximum."}
      </figcaption>
    </figure>
  );
}

const roles = [
  { ja: "プロダクト", en: "Product", collaboration: 25, implementation: 13, understanding: 10, validation: 0.9 },
  { ja: "エンジニア・技術", en: "Engineering / technical", collaboration: 7, implementation: 10, understanding: 11, validation: 8 },
  { ja: "データ・分析", en: "Data / analytics", collaboration: 7, implementation: 1, understanding: 2, validation: 5 },
  { ja: "IT・システム", en: "IT / systems", collaboration: 15, implementation: 7, understanding: 8, validation: 0.2 },
  { ja: "プロジェクト・プログラム", en: "Project / program", collaboration: 20, implementation: 4, understanding: 0.7, validation: 0.2 },
  { ja: "営業・アカウント", en: "Sales / account", collaboration: 26, implementation: 4, understanding: 0.8, validation: 0.6 },
];

export function CodexRoleShares({ locale }: { locale: string }) {
  const ja = locale === "ja";
  const collaboration = ja ? "協働" : "Collaboration";
  const code = ja ? "コードの実装・理解・検証の合計" : "Code implementation, understanding and validation";
  return (
    <figure className="not-prose my-8 text-sm tabular-nums">
      <div className="rounded-xl border border-border bg-background p-4 sm:p-5">
        <div className="flex items-center gap-2 font-medium">
          <DiagramIcon name="code" />
          {ja ? "OpenAI の職種別に見た Codex 出力トークンの内訳" : "Share of Codex output tokens within each OpenAI role"}
        </div>
        <div className="my-4 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-2">
            <span aria-hidden className="h-2 w-4 shrink-0 rounded-sm bg-accent" />
            {collaboration}
          </span>
          <span className="flex items-center gap-2">
            <span aria-hidden className="h-2 w-4 shrink-0 rounded-sm bg-teal-700 dark:bg-teal-400" />
            {code}
          </span>
        </div>
        <ul className="space-y-3">
          {roles.map((role) => {
            const total = role.implementation + role.understanding + role.validation;
            return (
              <li key={role.en} className="grid items-center gap-x-4 sm:grid-cols-[10rem_1fr]">
                <span>{ja ? role.ja : role.en}</span>
                <div className="grid grid-cols-[1fr_3.5rem] items-center gap-x-2 text-xs leading-5">
                  <div aria-hidden className="h-2 rounded-r-sm bg-accent" style={{ width: `${(role.collaboration / 30) * 100}%` }} />
                  <span className="text-right">
                    <span className="sr-only">{collaboration} </span>{role.collaboration}%
                  </span>
                  <div aria-hidden className="h-2 rounded-r-sm bg-teal-700 dark:bg-teal-400" style={{ width: `${(total / 30) * 100}%` }} />
                  <span className="text-right">
                    <span className="sr-only">{code} </span>{Number(total.toFixed(1))}%
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <figcaption className="mt-2 px-1 text-muted-foreground">
        {ja
          ? "上の棒は協働、下は表のコード関連 3 項目を足した概算。横軸はすべて 0〜30%。残りの 6 用途は省いた。"
          : "Top bar: collaboration. Bottom: the sum of three rounded code shares in the table. All bars use a 0–30% scale. Six other tasks are omitted."}
      </figcaption>
    </figure>
  );
}
