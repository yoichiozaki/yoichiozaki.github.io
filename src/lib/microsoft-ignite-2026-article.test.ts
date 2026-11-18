import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { serialize } from "next-mdx-remote/serialize";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { describe, expect, it } from "vitest";
import {
  CASH_FLOW_QUARTERS,
  IGNITE_ANNOUNCEMENTS,
  IGNITE_AREAS,
  IGNITE_EXCLUDED,
  IGNITE_STATUSES,
  KEYNOTE_CHAPTERS,
  KEYNOTE_LENGTH_SECONDS,
  PATCH_TUESDAY_2026,
  countByAreaAndStatus,
  countByStatus,
  keynoteSecondsByTheme,
} from "./ignite-2026";

const root = resolve(__dirname, "..", "..");
const slug = "microsoft-ignite-2026";
const [ja, en] = ["ja", "en"].map((locale) => ({
  locale,
  source: readFileSync(resolve(root, "content", "blog", locale, `${slug}.mdx`), "utf8"),
}));

const COMPONENTS = [
  "IgniteKeynoteTimeline",
  "IgniteStatusChart",
  "IgniteAnnouncementExplorer",
  "IgniteStackMap",
  "IgniteCopilotTcoChart",
  "IgniteModelCostChart",
  "IgnitePatchTuesdayChart",
  "IgniteSupplyAuthorityMap",
  "IgniteCashFlowChart",
];

const pct = (part: number, whole: number) => Math.round((part / whole) * 100);

describe("Microsoft Ignite 2026 article contract", () => {
  it("registers every figure once per article and in the MDX component map", () => {
    const page = readFileSync(resolve(root, "src", "app", "[locale]", "blog", "[slug]", "page.tsx"), "utf8");
    const index = readFileSync(resolve(root, "src", "components", "interactive", "index.ts"), "utf8");
    for (const name of COMPONENTS) {
      expect(page).toContain(`${name}: () => <${name} locale={locale} />`);
      expect(index).toContain(name);
      for (const article of [ja, en]) {
        expect(article.source.match(new RegExp(`<${name} />`, "g")), `${article.locale} ${name}`).toHaveLength(1);
      }
    }
  });

  it("keeps the same section structure in both languages", () => {
    const [jaHeadings, enHeadings] = [ja, en].map((article) =>
      Array.from(article.source.matchAll(/^(#{2,3}) (\d+(?:\.\d+)?)?/gm), (m) => `${m[1]}${m[2] ?? ""}`),
    );
    expect(enHeadings).toEqual(jaHeadings);
  });

  it("classifies every announcement exactly once with a known area and status", () => {
    const ids = IGNITE_ANNOUNCEMENTS.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    const areaIds = new Set(IGNITE_AREAS.map((area) => area.id));
    const statusIds = new Set(IGNITE_STATUSES.map((status) => status.id));
    for (const item of IGNITE_ANNOUNCEMENTS) {
      expect(areaIds.has(item.area), item.id).toBe(true);
      expect(statusIds.has(item.status), item.id).toBe(true);
    }
    for (const area of IGNITE_AREAS) {
      expect(IGNITE_ANNOUNCEMENTS.some((item) => item.area === area.id), area.id).toBe(true);
    }
    for (const excluded of IGNITE_EXCLUDED) {
      expect(ids, excluded.id).not.toContain(excluded.id);
    }
    expect(ja.source).toContain(`こうして除外した項目は ${IGNITE_EXCLUDED.length} ある`);
    expect(en.source).toContain(`This rule left out ${IGNITE_EXCLUDED.length} items`);
  });

  it("states availability counts that match the dataset", () => {
    const total = IGNITE_ANNOUNCEMENTS.length;
    const { ga, preview, limited, upcoming } = countByStatus();
    const byArea = countByAreaAndStatus();
    const areaTotal = (id: keyof typeof byArea) => Object.values(byArea[id]).reduce((sum, n) => sum + n, 0);

    expect(ja.source).toContain(`${total} 項目のうち、GA は ${ga} 項目（約 ${pct(ga, total)}%）`);
    expect(ja.source).toContain(`パブリック プレビューは ${preview} 項目（約 ${pct(preview, total)}%）`);
    expect(ja.source).toContain(`限定提供は ${limited} 項目（約 ${pct(limited, total)}%）`);
    expect(ja.source).toContain(`${upcoming} 項目（約 ${pct(upcoming, total)}%）`);
    expect(en.source).toContain(`Of the ${total} items, ${ga} (about ${pct(ga, total)}%) are GA`);
    expect(en.source).toContain(`${preview} (about ${pct(preview, total)}%) are in public preview`);
    expect(en.source).toContain(`${limited} (about ${pct(limited, total)}%) are limited`);
    expect(en.source).toContain(`${upcoming} (about ${pct(upcoming, total)}%) are not yet available but scheduled`);

    const iq = { ga: byArea.iq.ga, total: areaTotal("iq") };
    const data = { ga: byArea["azure-data"].ga, total: areaTotal("azure-data") };
    const security = { ...byArea.security, total: areaTotal("security") };
    const copilot = { ...byArea.copilot, total: areaTotal("copilot") };

    expect(ja.source).toContain(`Microsoft IQ は ${iq.total} 項目のうち ${iq.ga} 項目（${pct(iq.ga, iq.total)}%）`);
    expect(ja.source).toContain(`${data.total} 項目のうち ${data.ga} 項目（${pct(data.ga, data.total)}%）が GA`);
    expect(ja.source).toContain(`セキュリティーは ${security.total} 項目のうち GA が ${security.ga} 項目（約 ${pct(security.ga, security.total)}%）`);
    expect(ja.source).toContain(`${security.preview} 項目がプレビュー、${security.upcoming} 項目は 12 月や 2027 年 1 月の提供予定`);
    expect(ja.source).toContain(`Microsoft Copilot は ${copilot.total} 項目のうち ${copilot.limited} 項目が限定提供`);
    expect(en.source).toContain(`Microsoft IQ has ${iq.ga} GA items out of ${iq.total} (${pct(iq.ga, iq.total)}%)`);
    expect(en.source).toContain(`${data.ga} out of ${data.total} (${pct(data.ga, data.total)}%)`);
    expect(en.source).toContain(`Security, by contrast, has ${security.ga} GA items out of ${security.total} (about ${pct(security.ga, security.total)}%), with ${security.preview} in preview and ${security.upcoming} scheduled`);
    expect(en.source).toContain(`Microsoft Copilot has ${copilot.limited} limited items out of ${copilot.total}`);

    for (const article of [ja, en]) {
      expect(article.source).toContain(`${total}`);
    }
    expect(ja.source).toContain(`セキュリティーは ${security.total} 項目のうち GA が ${security.ga} 項目にとどまり、Copilot の新機能は ${copilot.total} 項目のうち ${copilot.limited} 項目`);
    expect(en.source).toContain(`Security has only ${security.ga} GA items out of ${security.total}, and ${copilot.limited} of the ${copilot.total} new Copilot items`);
  });

  it("states keynote timings that match the chapter list", () => {
    for (let i = 1; i < KEYNOTE_CHAPTERS.length; i += 1) {
      expect(KEYNOTE_CHAPTERS[i].start).toBeGreaterThan(KEYNOTE_CHAPTERS[i - 1].start);
    }
    const seconds = keynoteSecondsByTheme();
    expect(Object.values(seconds).reduce((sum, n) => sum + n, 0)).toBe(KEYNOTE_LENGTH_SECONDS);
    expect(KEYNOTE_CHAPTERS).toHaveLength(24);
    for (const theme of ["copilot", "intelligence", "trust"] as const) {
      expect(Math.round(seconds[theme] / 60 / 10) * 10).toBe(40);
    }
    expect(Math.round(seconds.infra / 60)).toBe(9);
    expect(pct(seconds.infra, KEYNOTE_LENGTH_SECONDS)).toBe(6);
    expect(ja.source).toContain("約 9 分だけで、全体の 6% にすぎない");
    expect(en.source).toContain("got about 9 minutes, all inside Nadella's segment, or 6% of the total");
  });

  it("states Patch Tuesday figures that match the data", () => {
    const march = PATCH_TUESDAY_2026.find((m) => m.month === 3)!.cves;
    const october = PATCH_TUESDAY_2026.find((m) => m.month === 10)!.cves;
    const total = PATCH_TUESDAY_2026.reduce((sum, m) => sum + m.cves, 0);
    const ratio = Math.round(october / march);
    expect([march, october, total, ratio]).toEqual([83, 1413, 5115, 17]);
    expect(ja.source).toContain(`3 月の ${march} 件（[CyberScoop]`);
    expect(ja.source).toContain(`に対し、10 月は 1,413 件で ${ratio} 倍`);
    expect(ja.source).toContain("3〜11 月の合計は 5,115 件");
    expect(en.source).toContain(`In March the count was ${march} ([CyberScoop]`);
    expect(en.source).toContain(`October's 1,413 was ${ratio} times that`);
    expect(en.source).toContain("March through November totals 5,115");
  });

  it("states cash-flow figures that match the data", () => {
    const [previous, current] = CASH_FLOW_QUARTERS;
    for (const quarter of CASH_FLOW_QUARTERS) {
      expect(quarter.operatingCashFlow - quarter.cashPaidForPPE, quarter.id).toBeCloseTo(quarter.freeCashFlow, 5);
    }
    const fcfDrop = Math.round((1 - current.freeCashFlow / previous.freeCashFlow) * 100);
    const ocfGrowth = Math.round((current.operatingCashFlow / previous.operatingCashFlow - 1) * 100);
    expect([fcfDrop, ocfGrowth]).toEqual([28, 29]);
    const oku = (billions: number) => `${Math.round(billions * 10)} 億ドル`;
    expect(en.source).toContain(`fell about ${fcfDrop}% year over year, to \\$${current.freeCashFlow} billion from \\$${previous.freeCashFlow} billion`);
    expect(en.source).toContain(`Operating cash flow grew ${ocfGrowth}%`);
    expect(en.source).toContain(`from \\$${previous.cashPaidForPPE} billion to \\$${current.cashPaidForPPE} billion`);
    expect(ja.source).toContain(`FCF は ${oku(current.freeCashFlow)}と前年同期（${oku(previous.freeCashFlow)}）から約 ${fcfDrop}% 減った`);
    expect(ja.source).toContain(`営業キャッシュ フローは ${ocfGrowth}% 増えた`);
    expect(ja.source).toContain(`${oku(previous.cashPaidForPPE)}から ${oku(current.cashPaidForPPE)}へ`);
  });

  it.each([ja, en])("compiles as MDX: $locale", async (article) => {
    const compiled = await serialize(article.source, {
      parseFrontmatter: true,
      mdxOptions: { remarkPlugins: [remarkGfm, remarkMath] },
    });
    expect(compiled.compiledSource.length).toBeGreaterThan(1000);
    expect(compiled.frontmatter).toMatchObject({ title: expect.any(String), date: "2026-11-18" });
    // Prices like "$30 ... $99" must stay text; remark-math would typeset the span between them.
    expect(compiled.compiledSource).not.toMatch(/math-(inline|display)/);
  });
});
