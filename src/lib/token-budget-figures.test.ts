import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CodexRoleShares, MicrosoftUsageRanges } from "@/components/TokenBudgetFigures";

describe.each(["ja", "en"])("Token budget figures (%s)", (locale) => {
  const article = readFileSync(resolve(__dirname, "../../content/blog", locale, "employee-ai-token-budgets.mdx"), "utf8");
  function table(heading: string) {
    const source = article.split(/\r?\n\r?\n/).find((block) => block.startsWith(`| ${heading} |`));
    if (!source) throw new Error(`Missing ${heading} table in ${locale}`);
    const [header, , ...rows] = source.split(/\r?\n/).map((line) => line.split("|").slice(1, -1).map((s) => s.trim()));
    return { header, rows };
  }

  function items(component: typeof MicrosoftUsageRanges) {
    const html = renderToStaticMarkup(createElement(component, { locale }));
    return Array.from(html.matchAll(/<li\b[^>]*>(.*?)<\/li>/g), ([, item]) => item.replace(/<[^>]*>|\s/g, ""));
  }

  it("keeps each Microsoft range and median with its division when sorting by median", () => {
    const chart = items(MicrosoftUsageRanges);
    const { rows } = table(locale === "ja" ? "所属部門" : "Organization");
    const divisions = rows.map(([name, , median, range]) => {
      const [min, max] = range.replaceAll(",", "").match(/\d+/g)!.map(Number);
      const label = name.replace("Microsoft Customer and Partner Solutions", "MCAPS").replaceAll(" ", "");
      return { label, min, max, median: Number(median.match(/\d+/)![0]) };
    });
    expect(chart).toHaveLength(divisions.length);
    divisions.sort((a, b) => b.median - a.median).forEach(({ label, min, max, median }, i) => {
      expect(chart[i].startsWith(label), label).toBe(true);
      expect(chart[i].match(/\d+/g)?.map(Number)).toEqual([min, max, median]);
    });
  });

  it("compares collaboration against the three code shares within each role, including fractions", () => {
    const chart = items(CodexRoleShares);
    const { header, rows } = table(locale === "ja" ? "Codex の用途" : "Codex task");
    const roles = header.slice(1);
    const collaboration = rows.find(([name]) => name === (locale === "ja" ? "協働" : "Collaboration"))!.slice(1).map(parseFloat);
    const code = rows.filter(([name]) => /^(コード|Code )/.test(name));
    expect(code).toHaveLength(3);
    expect(chart).toHaveLength(roles.length);
    roles.forEach((role, i) => {
      expect(chart[i].startsWith(role), role).toBe(true);
      const total = code.reduce((sum, row) => sum + parseFloat(row[i + 1]), 0);
      expect(chart[i].match(/[\d.]+%/g)).toEqual([`${collaboration[i]}%`, `${Number(total.toFixed(1))}%`]);
    });
  });
});
