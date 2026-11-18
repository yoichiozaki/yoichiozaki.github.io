"use client";

import { useMemo, useState } from "react";
import { InteractiveDemo } from "./InteractiveDemo";
import {
  CASH_FLOW_QUARTERS,
  COPILOT_TCO,
  IGNITE_ANNOUNCEMENTS,
  IGNITE_AREAS,
  IGNITE_EXCLUDED,
  IGNITE_STACK,
  IGNITE_STATUSES,
  KEYNOTE_CHAPTERS,
  KEYNOTE_LENGTH_SECONDS,
  KEYNOTE_THEMES,
  MODEL_COST_CLAIMS,
  PATCH_TUESDAY_2026,
  PREVIOUS_ANNUAL_CVE_RECORD,
  PREVIOUS_ANNUAL_CVE_RECORD_ALT,
  countByAreaAndStatus,
  countByStatus,
  keynoteSecondsByTheme,
  type Bilingual,
  type CashFlowMetric,
  type CashFlowQuarter,
  type IgniteAreaId,
  type IgniteStatusId,
  type TcoProduct,
} from "@/lib/ignite-2026";

type Props = { locale?: string };

const pick = (isJa: boolean, value: Bilingual) => (isJa ? value.ja : value.en);

const STATUS_BY_ID = Object.fromEntries(IGNITE_STATUSES.map((status) => [status.id, status])) as Record<
  IgniteStatusId,
  (typeof IGNITE_STATUSES)[number]
>;

const SHORT_STATUS: Record<IgniteStatusId, Bilingual> = {
  ga: { ja: "GA", en: "GA" },
  preview: { ja: "プレビュー", en: "Preview" },
  limited: { ja: "限定提供", en: "Limited" },
  upcoming: { ja: "予定", en: "Scheduled" },
};

const AREA_BY_ID = Object.fromEntries(IGNITE_AREAS.map((area) => [area.id, area])) as Record<
  IgniteAreaId,
  (typeof IGNITE_AREAS)[number]
>;

const formatClock = (seconds: number) => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};

function StatusLegend({ isJa, counts }: { isJa: boolean; counts?: Record<IgniteStatusId, number> }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
      {IGNITE_STATUSES.map((status) => (
        <li key={status.id} className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-sm" style={{ backgroundColor: status.color }} aria-hidden />
          <span>
            {pick(isJa, status)}
            {counts ? `: ${counts[status.id]}` : ""}
          </span>
        </li>
      ))}
    </ul>
  );
}

// ── Keynote time allocation ────────────────────────────────────────────────

export function IgniteKeynoteTimeline({ locale = "ja" }: Props) {
  const isJa = locale === "ja";
  const seconds = keynoteSecondsByTheme();
  const themeById = Object.fromEntries(KEYNOTE_THEMES.map((theme) => [theme.id, theme]));
  const chapters = KEYNOTE_CHAPTERS.map((chapter, index) => {
    const end = KEYNOTE_CHAPTERS[index + 1]?.start ?? KEYNOTE_LENGTH_SECONDS;
    return { ...chapter, end, duration: end - chapter.start };
  });
  const ticks = [0, 30, 60, 90, 120];

  return (
    <InteractiveDemo
      title={isJa ? "基調講演 146 分の時間配分" : "How the 146-minute keynote was spent"}
      description={
        isJa
          ? "YouTube の公式チャプターの区切りから、各テーマに割かれた時間を計算した"
          : "Time per theme, computed from the official YouTube chapter boundaries"
      }
    >
      <div className="relative">
        <div className="flex h-9 w-full overflow-hidden rounded-md" role="img" aria-label={isJa ? "チャプターをテーマ別に色分けした帯" : "Chapters as a strip colored by theme"}>
          {chapters.map((chapter) => (
            <div
              key={chapter.start}
              className="h-full border-r border-background/60 last:border-r-0"
              style={{
                width: `${(chapter.duration / KEYNOTE_LENGTH_SECONDS) * 100}%`,
                backgroundColor: themeById[chapter.theme].color,
              }}
              title={`${formatClock(chapter.start)} ${chapter.title}${chapter.speaker ? ` (${chapter.speaker})` : ""}`}
            />
          ))}
        </div>
        <div className="relative mt-1 h-4 text-[10px] text-muted-foreground" aria-hidden>
          {ticks.map((minute) => (
            <span
              key={minute}
              className="absolute -translate-x-1/2"
              style={{ left: `${((minute * 60) / KEYNOTE_LENGTH_SECONDS) * 100}%` }}
            >
              {minute}
              {isJa ? " 分" : " min"}
            </span>
          ))}
        </div>
      </div>
      <table className="mt-4 w-full text-left text-sm">
        <caption className="sr-only">{isJa ? "テーマ別の時間" : "Time per theme"}</caption>
        <thead className="text-xs text-muted-foreground">
          <tr className="border-b border-border">
            <th scope="col" className="py-1.5 pr-3 font-medium">
              {isJa ? "テーマ" : "Theme"}
            </th>
            <th scope="col" className="py-1.5 pr-3 text-right font-medium">
              {isJa ? "時間（分）" : "Minutes"}
            </th>
            <th scope="col" className="py-1.5 text-right font-medium">
              {isJa ? "割合" : "Share"}
            </th>
          </tr>
        </thead>
        <tbody>
          {KEYNOTE_THEMES.map((theme) => (
            <tr key={theme.id} className="border-b border-border/60">
              <th scope="row" className="py-1.5 pr-3 font-normal">
                <span className="mr-2 inline-block h-3 w-3 rounded-sm align-middle" style={{ backgroundColor: theme.color }} aria-hidden />
                {pick(isJa, theme)}
              </th>
              <td className="py-1.5 pr-3 text-right tabular-nums">{(seconds[theme.id] / 60).toFixed(1)}</td>
              <td className="py-1.5 text-right tabular-nums">
                {((seconds[theme.id] / KEYNOTE_LENGTH_SECONDS) * 100).toFixed(1)}%
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <details className="mt-3 text-xs text-muted-foreground">
        <summary className="cursor-pointer select-none text-foreground">
          {isJa ? "チャプター一覧（24 件）" : "All 24 chapters"}
        </summary>
        <ol className="mt-2 space-y-1">
          {chapters.map((chapter) => (
            <li key={chapter.start} className="flex gap-2">
              <span className="w-14 shrink-0 font-mono tabular-nums">{formatClock(chapter.start)}</span>
              <span className="inline-block h-3 w-3 shrink-0 translate-y-0.5 rounded-sm" style={{ backgroundColor: themeById[chapter.theme].color }} aria-hidden />
              <span>
                {chapter.title}
                {chapter.speaker ? ` — ${chapter.speaker}` : ""}
              </span>
            </li>
          ))}
        </ol>
      </details>
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        {isJa
          ? "Satya Nadella の冒頭 36 分も、チャプターごとに主なテーマへ振り分けた。基盤のチャプターには、Windows による手元の推論、ソブリン クラウド、Nadella の締めくくりも含まれる。Publicis Groupe の対談は、Judson Althoff が「知能」のパートの締めくくりとして紹介したため「知能」に、BNY の対談は「信頼」に含めた。"
          : "Each chapter, including those in Nadella's opening 36 minutes, is assigned to its main theme; the infrastructure chapter also covers local inference on Windows, sovereign cloud and Nadella's wrap-up. The Publicis Groupe conversation counts as Intelligence because Judson Althoff introduced it as the close of that segment; the BNY conversation counts as Trust."}
      </p>
    </InteractiveDemo>
  );
}

// ── Book of News statuses by area ─────────────────────────────────────────

export function IgniteStatusChart({ locale = "ja" }: Props) {
  const isJa = locale === "ja";
  const byArea = countByAreaAndStatus();
  const totals = countByStatus();
  const rows = IGNITE_AREAS.map((area) => {
    const counts = byArea[area.id];
    const total = IGNITE_STATUSES.reduce((sum, status) => sum + counts[status.id], 0);
    return { area, counts, total };
  }).sort((a, b) => b.total - a.total);
  const max = Math.max(...rows.map((row) => row.total));
  const grandTotal = IGNITE_ANNOUNCEMENTS.length;

  return (
    <InteractiveDemo
      title={isJa ? "Book of News の発表を提供状況で分ける" : "Book of News announcements by availability"}
      description={
        isJa
          ? `提供状況が明記された ${grandTotal} 項目を、領域ごとに数えた`
          : `${grandTotal} items with a stated availability, counted by area`
      }
    >
      <div className="space-y-2">
        {rows.map(({ area, counts, total }) => (
          <div key={area.id} className="flex items-center gap-3">
            <div className="w-36 shrink-0 text-right text-xs leading-tight text-foreground sm:w-44">{pick(isJa, area)}</div>
            <div className="flex flex-1 items-center gap-2">
              <div className="flex h-6 overflow-hidden rounded" style={{ width: `${(total / max) * 100}%` }}>
                {IGNITE_STATUSES.filter((status) => counts[status.id] > 0).map((status) => (
                  <div
                    key={status.id}
                    className="flex h-full items-center justify-center text-[10px] font-semibold text-white"
                    style={{ width: `${(counts[status.id] / total) * 100}%`, backgroundColor: status.color }}
                    title={`${pick(isJa, area)} — ${pick(isJa, status)}: ${counts[status.id]}`}
                  >
                    {counts[status.id] >= 2 ? counts[status.id] : ""}
                  </div>
                ))}
              </div>
              <span className="text-xs tabular-nums text-muted-foreground">{total}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4">
        <StatusLegend isJa={isJa} counts={totals} />
      </div>
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        {isJa
          ? `Book of News の記述を基準に、筆者が機能単位で分類した。製品ごとの Ignite のブログのほうが具体的な場合（「プレビュー」に対する「限定プレビュー」や、提供予定の月など）はそちらに従い、両者の記述、または Book of News の 2 か所の記述が矛盾する項目（一方が GA、もう一方がプレビューなど）と、提供状況の記述がない項目は数えていない。矛盾で除外した項目は ${IGNITE_EXCLUDED.length} ある。提供面によって状況が違う項目（GitHub では GA、Foundry では限定プレビューなど）は分けて数えた。`
          : `Classified per feature by the author from the Book of News. Where a product's own Ignite post is more specific ("limited preview" for an item the Book of News calls "preview", or a target month), the more specific status is used. Items whose status the sources contradict (GA in one, preview in the other), including two passages of the Book of News, and items with no stated availability, are not counted; ${IGNITE_EXCLUDED.length} items were left out for contradictions. Items whose availability differs by surface (GA in GitHub, limited preview in Foundry) are counted separately.`}
      </p>
    </InteractiveDemo>
  );
}

// ── Searchable list of the classified announcements ─────────────────────────

export function IgniteAnnouncementExplorer({ locale = "ja" }: Props) {
  const isJa = locale === "ja";
  const [area, setArea] = useState<IgniteAreaId | "all">("all");
  const [statuses, setStatuses] = useState<ReadonlySet<IgniteStatusId>>(
    () => new Set(IGNITE_STATUSES.map((status) => status.id)),
  );
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return IGNITE_ANNOUNCEMENTS.filter(
      (item) =>
        (area === "all" || item.area === area) &&
        statuses.has(item.status) &&
        (needle === "" ||
          item.name.ja.toLowerCase().includes(needle) ||
          item.name.en.toLowerCase().includes(needle) ||
          (item.detail?.ja.toLowerCase().includes(needle) ?? false) ||
          (item.detail?.en.toLowerCase().includes(needle) ?? false)),
    );
  }, [area, statuses, query]);

  const toggle = (id: IgniteStatusId) =>
    setStatuses((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <InteractiveDemo
      title={isJa ? "発表一覧を絞り込む" : "Filter the announcements"}
      description={
        isJa
          ? "上のグラフの元データ。領域、提供状況、キーワードで絞り込める"
          : "The data behind the chart above, filterable by area, availability and keyword"
      }
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          {isJa ? "領域" : "Area"}
          <select
            value={area}
            onChange={(event) => setArea(event.target.value as IgniteAreaId | "all")}
            className="rounded-md border border-border bg-background px-2 py-1.5 text-sm text-foreground"
          >
            <option value="all">{isJa ? "すべて" : "All"}</option>
            {IGNITE_AREAS.map((option) => (
              <option key={option.id} value={option.id}>
                {pick(isJa, option)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-1 flex-col gap-1 text-xs text-muted-foreground">
          {isJa ? "キーワード" : "Keyword"}
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={isJa ? "例: Agent ID、MCP、HorizonDB" : "e.g. Agent ID, MCP, HorizonDB"}
            className="rounded-md border border-border bg-background px-2 py-1.5 text-sm text-foreground"
          />
        </label>
      </div>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={isJa ? "提供状況" : "Availability"}>
        {IGNITE_STATUSES.map((status) => {
          const active = statuses.has(status.id);
          return (
            <button
              key={status.id}
              type="button"
              aria-pressed={active}
              onClick={() => toggle(status.id)}
              className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition-colors ${
                active ? "border-foreground/40 bg-background text-foreground" : "border-border text-muted-foreground opacity-60"
              }`}
            >
              <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: status.color }} aria-hidden />
              {pick(isJa, SHORT_STATUS[status.id])}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-muted-foreground" aria-live="polite">
        {isJa
          ? `${results.length} 件 / ${IGNITE_ANNOUNCEMENTS.length} 件`
          : `${results.length} of ${IGNITE_ANNOUNCEMENTS.length} items`}
      </p>
      <ul className="mt-2 max-h-96 space-y-1.5 overflow-y-auto pr-1 dark:[color-scheme:dark]">
        {results.map((item) => {
          const status = STATUS_BY_ID[item.status];
          return (
            <li key={item.id} className="rounded-md border border-border bg-background px-3 py-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="rounded px-1.5 py-0.5 text-[10px] font-semibold text-white"
                  style={{ backgroundColor: status.color }}
                >
                  {pick(isJa, SHORT_STATUS[item.status])}
                </span>
                <span className="text-sm text-foreground">{pick(isJa, item.name)}</span>
                <span className="text-[11px] text-muted-foreground">{pick(isJa, AREA_BY_ID[item.area])}</span>
              </div>
              {item.detail ? <p className="mt-1 text-xs text-muted-foreground">{pick(isJa, item.detail)}</p> : null}
            </li>
          );
        })}
      </ul>
    </InteractiveDemo>
  );
}

// ── The announcements as a stack ───────────────────────────────────────────

export function IgniteStackMap({ locale = "ja" }: Props) {
  const isJa = locale === "ja";
  return (
    <InteractiveDemo
      title={isJa ? "Ignite 2026 の発表を 6 つの層に並べる" : "Ignite 2026 announcements on six layers"}
      description={
        isJa
          ? "上ほど人に近く、下ほど基盤に近い。色は提供状況"
          : "Layers nearer the top are closer to people, those at the bottom closer to the hardware. Color shows availability"
      }
    >
      <ol className="space-y-2">
        {IGNITE_STACK.map((layer) => (
          <li key={layer.id} className="flex flex-col gap-2 rounded-lg border border-border bg-background p-3 sm:flex-row sm:items-start">
            <div className="w-28 shrink-0 text-sm font-semibold text-foreground">{pick(isJa, layer)}</div>
            <ul className="flex flex-1 flex-wrap gap-1.5">
              {layer.items.map((item) => {
                const color = item.status ? STATUS_BY_ID[item.status].color : undefined;
                return (
                  <li
                    key={item.label.en}
                    className="rounded border border-border bg-muted/40 px-2 py-1 text-xs text-foreground"
                    style={color ? { borderLeft: `4px solid ${color}` } : { borderLeft: "4px dashed var(--color-border, #9ca3af)" }}
                  >
                    {pick(isJa, item.label)}
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ol>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5">
        <StatusLegend isJa={isJa} />
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="inline-block h-3 w-3 rounded-sm border border-dashed border-muted-foreground" aria-hidden />
          {isJa ? "区分なし（概念、数値、他社のモデル、区分できない予定）" : "Not classified (concepts, figures, third-party models, or plans without a classifiable status)"}
        </span>
      </div>
    </InteractiveDemo>
  );
}

// ── Supply of intelligence vs. authority over it (Section 10.1) ─────────────

type FlowChip = { title: Bilingual; detail: Bilingual };

const SUPPLY_CHIPS: readonly FlowChip[] = [
  { title: { ja: "OpenAI", en: "OpenAI" }, detail: { ja: "GPT-6.2", en: "GPT-6.2" } },
  { title: { ja: "Anthropic", en: "Anthropic" }, detail: { ja: "Claude 5.2 系", en: "Claude 5.2 family" } },
  { title: { ja: "Meta とオープンなモデル", en: "Meta and open models" }, detail: { ja: "Foundry の 1 万 1,000 超のモデルの一部", en: "Among Foundry's 11,000+ models" } },
  { title: { ja: "MAI と Decision 1.1", en: "MAI and Decision 1.1" }, detail: { ja: "Microsoft 自身のモデル", en: "Microsoft's own models" } },
];

const AUTHORITY_CHIPS: readonly FlowChip[] = [
  { title: { ja: "文脈", en: "Context" }, detail: { ja: "Microsoft IQ", en: "Microsoft IQ" } },
  {
    title: { ja: "統制", en: "Governance" },
    detail: { ja: "Agent 365・Entra・Defender・Purview・Intune", en: "Agent 365, Entra, Defender, Purview, Intune" },
  },
  { title: { ja: "改善", en: "Improvement" }, detail: { ja: "Foundry の評価と学習", en: "Foundry evaluation and training" } },
  {
    title: { ja: "実行と封じ込め", en: "Execution and containment" },
    detail: { ja: "harness・MXC・Agent Sandbox", en: "Harness, MXC, Agent Sandbox" },
  },
];

function FlowTier({
  isJa,
  label,
  chips,
  color,
}: {
  isJa: boolean;
  label: Bilingual;
  chips: readonly FlowChip[];
  color: string;
}) {
  return (
    <section className="rounded-lg border border-border bg-background p-3" style={{ borderTop: `4px solid ${color}` }}>
      <h4 className="text-sm font-semibold text-foreground">{pick(isJa, label)}</h4>
      <ul className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-4">
        {chips.map((chip) => (
          <li key={chip.title.en} className="rounded border border-border bg-muted/40 px-2 py-1.5 text-xs">
            <span className="block font-medium text-foreground">{pick(isJa, chip.title)}</span>
            <span className="block text-muted-foreground">{pick(isJa, chip.detail)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function FlowArrow({ label }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-1.5 text-xs text-muted-foreground">
      <span aria-hidden className="text-base leading-none">↓</span>
      {label ? <span>{label}</span> : null}
    </div>
  );
}

export function IgniteSupplyAuthorityMap({ locale = "ja" }: Props) {
  const isJa = locale === "ja";
  return (
    <InteractiveDemo
      title={isJa ? "知能の供給と、知能に対する権限" : "The supply of intelligence and the authority over it"}
      description={
        isJa
          ? "上の段は取り替えられる部品、下の段は顧客が権限を行使するための Microsoft の製品"
          : "The upper tier is interchangeable parts; the lower tier is the Microsoft products through which customers exercise authority"
      }
    >
      <FlowTier
        isJa={isJa}
        label={{ ja: "知能の供給（取り替えられる部品にする）", en: "Supply of intelligence (made interchangeable)" }}
        chips={SUPPLY_CHIPS}
        color="#7c3aed"
      />
      <FlowArrow label={isJa ? "振り分け: Copilot の Auto・Foundry の model router・Decision 1.1" : "Routing: Auto in Copilot, the Foundry model router, Decision 1.1"} />
      <FlowTier
        isJa={isJa}
        label={{
          ja: "知能に対する権限（顧客が持ち、Microsoft の製品で行使する）",
          en: "Authority over intelligence (held by customers, exercised through Microsoft's products)",
        }}
        chips={AUTHORITY_CHIPS}
        color="#047857"
      />
      <FlowArrow />
      <div className="rounded-lg border border-border bg-background p-3 text-sm" style={{ borderTop: "4px solid #2563eb" }}>
        <span className="font-semibold text-foreground">{isJa ? "仕事の入口" : "Where work starts"}</span>
        <span className="ml-2 text-xs text-muted-foreground">
          {isJa ? "Copilot・Office・Teams・GitHub・Windows・Edge" : "Copilot, Office, Teams, GitHub, Windows, Edge"}
        </span>
      </div>
      <div className="mt-3 rounded-lg border border-dashed border-border px-3 py-1.5 text-xs text-muted-foreground">
        <span className="font-medium text-foreground">{isJa ? "基盤" : "Infrastructure"}</span>
        {isJa ? "（両方の段を下から支える）: Azure・Cobalt・Maia・HorizonDB・Fabric" : " (under both tiers): Azure, Cobalt, Maia, HorizonDB, Fabric"}
      </div>
    </InteractiveDemo>
  );
}

// ── GigaOm TCO comparison ─────────────────────────────────────────────────

const TCO_PRODUCTS: readonly { id: TcoProduct; label: string; color: string }[] = [
  { id: "copilot", label: "Microsoft Copilot", color: "#2563eb" },
  { id: "chatgpt", label: "ChatGPT Enterprise", color: "#059669" },
  { id: "claude", label: "Claude Enterprise", color: "#c2410c" },
];

export function IgniteCopilotTcoChart({ locale = "ja" }: Props) {
  const isJa = locale === "ja";
  const groups: readonly { id: "everyday" | "advanced"; label: Bilingual }[] = [
    { id: "everyday", label: { ja: "日常的に使う人（月 100 タスク）", en: "Everyday user (100 tasks a month)" } },
    {
      id: "advanced",
      label: { ja: "高度に使う人（月 140 タスク、うち 20 がエージェント）", en: "Advanced user (140 tasks a month, 20 of them agentic)" },
    },
  ];
  const max = 300;

  return (
    <InteractiveDemo
      title={isJa ? "1 人あたりの月額費用（Microsoft 委託の比較）" : "Monthly cost per user (Microsoft-commissioned comparison)"}
      description={
        isJa
          ? "サブスクリプション料金に利用量に応じた課金を加えた見積もり。単位は米ドル"
          : "Estimates that add usage charges to the subscription price, in US dollars"
      }
    >
      <div className="space-y-5">
        {groups.map((group) => (
          <div key={group.id}>
            <div className="mb-1.5 text-xs font-semibold text-foreground">{pick(isJa, group.label)}</div>
            <div className="space-y-1.5">
              {TCO_PRODUCTS.map((product) => {
                const value = COPILOT_TCO[group.id][product.id];
                return (
                  <div key={product.id} className="flex items-center gap-3">
                    <div className="w-32 shrink-0 text-right text-xs text-muted-foreground">{product.label}</div>
                    <div className="flex flex-1 items-center gap-2">
                      <div className="h-5 rounded" style={{ width: `${(value / max) * 100}%`, backgroundColor: product.color }} />
                      <span className="text-xs tabular-nums text-foreground">${value}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
        {isJa
          ? "出典: Microsoft が委託・資金提供した GigaOm の調査。テストと費用の分析は Microsoft が行い、GigaOm が手法と結果を検証した。架空の会社のデータに対する 37 種類のプロンプトを 2026 年 10 月に実行し、同月の定価（定価がない場合は仮定の価格）で月額に換算している。値引きは含まない。品質は 3 製品で「おおむね同等」とされているが、タスクごとには差がある。"
          : "Source: GigaOm research commissioned and funded by Microsoft. Microsoft ran the tests and the cost analysis; GigaOm validated the method and results. Thirty-seven prompts were run against a fictional company's data in October 2026 and converted to a monthly cost at that month's list prices (or assumed prices where none are published), without discounts. Quality was reported as broadly comparable across the three products, though it varied by task."}
      </p>
    </InteractiveDemo>
  );
}

// ── Capital spending and cash flow (Section 10.5) ───────────────────────────

const CASH_FLOW_METRICS: readonly { id: CashFlowMetric; label: Bilingual }[] = [
  { id: "operatingCashFlow", label: { ja: "営業キャッシュ フロー", en: "Operating cash flow" } },
  { id: "cashPaidForPPE", label: { ja: "有形固定資産の取得に払った現金", en: "Cash paid for property and equipment" } },
  { id: "freeCashFlow", label: { ja: "フリー キャッシュ フロー（FCF）", en: "Free cash flow" } },
  { id: "capex", label: { ja: "設備投資（ファイナンス リースを含む）", en: "Capital expenditure (including finance leases)" } },
  { id: "financeLeases", label: { ja: "うちファイナンス リース", en: "Of which finance leases" } },
];

const QUARTER_COLORS: Record<CashFlowQuarter["id"], string> = { fy26q1: "#94a3b8", fy27q1: "#4338ca" };

export function IgniteCashFlowChart({ locale = "ja" }: Props) {
  const isJa = locale === "ja";
  const max = 70;
  const [previous, current] = CASH_FLOW_QUARTERS;
  const change = (id: CashFlowMetric) => {
    const pct = Math.round((current[id] / previous[id] - 1) * 100);
    return pct >= 0 ? `+${pct}%` : `−${Math.abs(pct)}%`;
  };
  const amount = (value: number) => (isJa ? `${Math.round(value * 10).toLocaleString("en-US")} 億ドル` : `$${value.toFixed(1)}B`);

  return (
    <InteractiveDemo
      title={isJa ? "設備投資とキャッシュ フロー（7〜9 月期の前年比較）" : "Capital spending and cash flow, July-September quarter"}
      description={
        isJa
          ? "FCF は、営業キャッシュ フローから有形固定資産の取得に払った現金を引いたもの。括弧内は前年同期比"
          : "Free cash flow is operating cash flow minus cash paid for property and equipment. Year-over-year change in parentheses"
      }
    >
      <div className="mb-4 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
        {CASH_FLOW_QUARTERS.map((quarter) => (
          <span key={quarter.id} className="flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded-sm" style={{ backgroundColor: QUARTER_COLORS[quarter.id] }} />
            {pick(isJa, quarter.label)}
          </span>
        ))}
      </div>
      <div className="space-y-4">
        {CASH_FLOW_METRICS.map((metric) => (
          <div key={metric.id}>
            <div className="mb-1 text-xs font-semibold text-foreground">
              {pick(isJa, metric.label)}
              <span className="ml-1.5 font-normal tabular-nums text-muted-foreground">({change(metric.id)})</span>
            </div>
            <div className="space-y-1">
              {CASH_FLOW_QUARTERS.map((quarter) => (
                <div key={quarter.id} className="flex items-center gap-2">
                  <div
                    className="h-4 rounded"
                    style={{ width: `${(quarter[metric.id] / max) * 100}%`, backgroundColor: QUARTER_COLORS[quarter.id] }}
                  />
                  <span className="shrink-0 whitespace-nowrap text-xs tabular-nums text-foreground">{amount(quarter[metric.id])}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
        {isJa
          ? "出典: FY26 Q1 と FY27 Q1 の決算説明会。ファイナンス リースは、リースの開始時に元本の全額が設備投資に計上されるが、その時点では現金を払わないので、計上した期の FCF を減らさない。FY27 Q1 の設備投資の約 4 分の 3 は CPU や GPU のような耐用年数の短い資産だった（前年同期は約半分）。需要の側では、Azure の売上の伸びが前年同期の 40%（旧区分の「Azure とその他のクラウド サービス」）から 48% に上がった。"
          : "Sources: FY26 Q1 and FY27 Q1 earnings calls. Finance leases enter capex at their full principal value when a lease begins, without a cash payment at that point, so they do not reduce free cash flow when they are recorded. About three quarters of FY27 Q1 capex went to short-lived assets such as CPUs and GPUs (about half a year earlier). On the demand side, Azure revenue growth rose from 40% a year earlier (\"Azure and other cloud services\" under the old segment structure) to 48%."}
      </p>
    </InteractiveDemo>
  );
}

// ── Price-performance claims ───────────────────────────────────────────────

export function IgniteModelCostChart({ locale = "ja" }: Props) {
  const isJa = locale === "ja";
  const width = 700;
  const labelWidth = 290;
  const rowHeight = 40;
  const top = 28;
  const right = 24;
  const plotWidth = width - labelWidth - right;
  const height = top + MODEL_COST_CLAIMS.length * rowHeight + 30;
  const minLog = Math.log10(0.005);
  const maxLog = Math.log10(2);
  const x = (value: number) => labelWidth + ((Math.log10(value) - minLog) / (maxLog - minLog)) * plotWidth;
  const ticks = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2];
  const kindColor = { mai: "#7c3aed", decision: "#2563eb", custom: "#047857" } as const;

  return (
    <InteractiveDemo
      title={isJa ? "MAI モデルの価格の主張" : "MAI price-performance claims"}
      description={
        isJa
          ? "比較対象のモデルの価格を 100% としたときの価格（対数軸）。すべて Microsoft 自身の測定と主張"
          : "Price relative to the comparison model, which is 100% (log scale). Every figure is Microsoft's own measurement and claim"
      }
    >
      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[600px]"
          role="img"
          aria-label={
            isJa
              ? "MAI のモデルの価格の主張を対数軸の点で示した図。Microsoft が使った価格では、どのモデルも比較対象の 1〜65% の価格で、比較対象の 96〜98% からそれ以上の品質を出すとされる。白抜きの点は MAI Code 2 と Code 2 Flash の通常価格で、GPT-6 Luna に対しては 130% になる"
              : "Dot chart on a log axis of Microsoft's price claims: at the prices Microsoft used, each model costs 1% to 65% of its comparison model, with quality from 96–98% of it to better; hollow dots show MAI Code 2 and Code 2 Flash at list price, up to 130% of GPT-6 Luna"
          }
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={x(tick)} y1={top - 6} x2={x(tick)} y2={height - 26} className="stroke-border" strokeWidth={0.5} strokeDasharray="3 3" />
              <text x={x(tick)} y={top - 10} textAnchor="middle" className="fill-current text-[10px] text-muted-foreground">
                {Math.round(tick * 100)}%
              </text>
            </g>
          ))}
          <line x1={x(1)} y1={top - 6} x2={x(1)} y2={height - 26} className="stroke-foreground" strokeWidth={1} />
          <text x={x(1) - 4} y={height - 12} textAnchor="end" className="fill-current text-[10px] text-muted-foreground">
            {isJa ? "比較対象と同じ価格" : "Same price as the comparison model"}
          </text>
          {MODEL_COST_CLAIMS.map((claim, index) => {
            const cy = top + index * rowHeight + rowHeight / 2;
            const color = kindColor[claim.kind];
            const listPrice = claim.promotional ? claim.relativeCost * 2 : undefined;
            return (
              <g key={claim.id}>
                <text x={labelWidth - 10} y={cy - 3} textAnchor="end" className="fill-current text-[11px] text-foreground">
                  {`${isJa && claim.modelJa ? claim.modelJa : claim.model} / ${claim.baseline}`}
                </text>
                <text x={labelWidth - 10} y={cy + 11} textAnchor="end" className="fill-current text-[10px] text-muted-foreground">
                  {isJa ? `品質: ${claim.quality.ja}` : `Quality: ${claim.quality.en}`}
                </text>
                {listPrice ? (
                  <>
                    <line x1={x(claim.relativeCost)} y1={cy} x2={x(listPrice)} y2={cy} stroke={color} strokeWidth={2} />
                    <circle cx={x(listPrice)} cy={cy} r={5} fill="none" stroke={color} strokeWidth={2} />
                  </>
                ) : null}
                <circle cx={x(claim.relativeCost)} cy={cy} r={5.5} fill={color} />
                <text
                  x={x(claim.relativeCost) + (listPrice ? -9 : 9)}
                  y={cy + 4}
                  textAnchor={listPrice ? "end" : "start"}
                  className="fill-current text-[10px] text-foreground"
                >
                  {`${claim.upperBound ? "<" : ""}${(claim.relativeCost * 100).toFixed(claim.relativeCost < 0.1 ? 1 : 0)}%`}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
        <li className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-full" style={{ backgroundColor: kindColor.mai }} aria-hidden />
          {isJa ? "MAI の汎用・専門モデル" : "MAI general and specialist models"}
        </li>
        <li className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-full" style={{ backgroundColor: kindColor.decision }} aria-hidden />
          {isJa ? "判断モデル" : "Decision model"}
        </li>
        <li className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-full" style={{ backgroundColor: kindColor.custom }} aria-hidden />
          {isJa ? "顧客向けのカスタム モデル" : "Customer custom model"}
        </li>
        <li className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-full border-2" style={{ borderColor: kindColor.mai }} aria-hidden />
          {isJa ? "白抜き: 50% の販促価格を通常価格に戻した場合" : "Hollow: the same ratio at list price instead of the 50% promotional price"}
        </li>
      </ul>
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        {isJa
          ? "出典: microsoft.ai の Ignite 2026 の発表記事と各モデルの記事。MAI Code 2 と Code 2 Flash の比は 50% の販促価格で計算されている（GitHub での販促価格は 2027 年 5 月 17 日まで）。ベンチマークは Microsoft が選び、多くは社内の評価基盤で測定した。行ごとにタスクも品質の測り方も違うため、行どうしは比べられない。"
          : "Sources: microsoft.ai's Ignite 2026 announcement and model posts. The MAI Code 2 and Code 2 Flash ratios use a 50% promotional price (in GitHub, the promotion runs until May 17, 2027). Microsoft chose the benchmarks and ran most of them on its internal evaluation platform. Each row uses different tasks and a different quality measure, so rows cannot be compared with each other."}
      </p>
    </InteractiveDemo>
  );
}

// ── Patch Tuesday CVE counts ───────────────────────────────────────────────

export function IgnitePatchTuesdayChart({ locale = "ja" }: Props) {
  const isJa = locale === "ja";
  const width = 600;
  const height = 280;
  const padding = { left: 48, right: 16, top: 34, bottom: 34 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const maxY = 1500;
  const band = plotWidth / PATCH_TUESDAY_2026.length;
  const barWidth = band * 0.62;
  const y = (value: number) => padding.top + plotHeight - (value / maxY) * plotHeight;
  const monthLabel = (month: number) => (isJa ? `${month} 月` : new Date(2026, month - 1, 1).toLocaleString("en-US", { month: "short" }));
  const julyIndex = PATCH_TUESDAY_2026.findIndex((entry) => entry.month === 7);
  const julyX = padding.left + band * julyIndex + band / 2;

  return (
    <InteractiveDemo
      title={isJa ? "Microsoft の月例更新で修正された脆弱性の数（2026 年）" : "Vulnerabilities fixed in Microsoft's monthly updates, 2026"}
      description={
        isJa
          ? "Patch Tuesday ごとの CVE の件数。報道で公表された値"
          : "CVEs per Patch Tuesday, as reported by the press"
      }
    >
      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[480px]"
          role="img"
          aria-label={
            isJa
              ? "2026 年 3 月の 83 件から 10 月の 1,413 件まで月例更新の脆弱性の件数が増え、11 月は 1,094 件だったことを示す棒グラフ"
              : "Bar chart showing monthly CVE counts rising from 83 in March 2026 to 1,413 in October 2026, then 1,094 in November"
          }
        >
          {[0, 500, 1000, 1500].map((tick) => (
            <g key={tick}>
              <line x1={padding.left} y1={y(tick)} x2={width - padding.right} y2={y(tick)} className="stroke-border" strokeWidth={0.5} strokeDasharray="3 3" />
              <text x={padding.left - 6} y={y(tick) + 3} textAnchor="end" className="fill-current text-[10px] text-muted-foreground">
                {tick.toLocaleString("en-US")}
              </text>
            </g>
          ))}
          <line
            x1={padding.left}
            y1={y(PREVIOUS_ANNUAL_CVE_RECORD)}
            x2={width - padding.right}
            y2={y(PREVIOUS_ANNUAL_CVE_RECORD)}
            stroke="#b91c1c"
            strokeWidth={1}
            strokeDasharray="6 4"
          />
          <text x={padding.left + 4} y={y(PREVIOUS_ANNUAL_CVE_RECORD) - 5} className="fill-current text-[10px] text-red-700 dark:text-red-400">
            {isJa
              ? `2020 年の 1 年間の記録（${PREVIOUS_ANNUAL_CVE_RECORD.toLocaleString("en-US")} 件。${PREVIOUS_ANNUAL_CVE_RECORD_ALT.toLocaleString("en-US")} 件とする数え方もある）`
              : `Full-year record set in 2020 (${PREVIOUS_ANNUAL_CVE_RECORD.toLocaleString("en-US")}; ${PREVIOUS_ANNUAL_CVE_RECORD_ALT.toLocaleString("en-US")} by another count)`}
          </text>
          {PATCH_TUESDAY_2026.map((entry, index) => {
            const cx = padding.left + band * index + band / 2;
            return (
              <g key={entry.month}>
                <rect
                  x={cx - barWidth / 2}
                  y={y(entry.cves)}
                  width={barWidth}
                  height={padding.top + plotHeight - y(entry.cves)}
                  rx={2}
                  fill={entry.month >= 7 ? "#4338ca" : "#94a3b8"}
                />
                <text x={cx} y={y(entry.cves) - 4} textAnchor="middle" className="fill-current text-[10px] text-foreground">
                  {entry.cves.toLocaleString("en-US")}
                </text>
                <text x={cx} y={height - padding.bottom + 14} textAnchor="middle" className="fill-current text-[10px] text-muted-foreground">
                  {monthLabel(entry.month)}
                </text>
              </g>
            );
          })}
          <line x1={julyX - band / 2} y1={padding.top - 6} x2={julyX - band / 2} y2={padding.top + plotHeight} className="stroke-foreground" strokeWidth={1} strokeDasharray="2 3" />
          <text x={julyX - band / 2 + 4} y={padding.top - 12} className="fill-current text-[10px] text-foreground">
            {isJa ? "7 月 9 日: MDASH を Windows の規模で動かすと説明" : "Jul 9: Windows describes running MDASH at Windows scale"}
          </text>
        </svg>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        {isJa
          ? "出典: CyberScoop の各月の記事（8 月のみ SecurityWeek。Tenable は 8 月を 398 件と数えており、数え方で差がある）。Windows、Office、Azure など Microsoft の全製品の合計。7 月以降（濃い色）は、Windows が自社の AI による脆弱性スキャナー MDASH を Windows の規模で動かしていると説明したあとの月にあたる。MDASH が見つけた Windows の脆弱性は、それ以前の更新にも含まれている。"
          : "Sources: CyberScoop's monthly coverage (SecurityWeek for August; Tenable counts August as 398, so counting methods differ). Totals cover all Microsoft products, including Windows, Office and Azure. The darker bars from July on are the months after Windows said it was running MDASH, Microsoft's AI vulnerability scanner, at Windows scale. Earlier updates already included Windows bugs found by MDASH."}
      </p>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        {isJa ? "各月の出典: " : "Source for each month: "}
        {PATCH_TUESDAY_2026.map((entry, index) => (
          <span key={entry.month}>
            {index > 0 && (isJa ? "、" : ", ")}
            <a
              className="text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent"
              href={entry.source}
              target="_blank"
              rel="noopener noreferrer"
            >
              {monthLabel(entry.month)}
            </a>
          </span>
        ))}
      </p>
    </InteractiveDemo>
  );
}
