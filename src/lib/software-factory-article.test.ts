import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { serialize } from "next-mdx-remote/serialize";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { describe, expect, it } from "vitest";

const root = resolve(__dirname, "..", "..");
const [ja, en] = ["ja", "en"].map((locale) => ({
  locale,
  source: readFileSync(resolve(root, "content", "blog", locale, "software-factory.mdx"), "utf8"),
}));

const INTERVIEW_LINK = /\[(\d{2}:\d{2})\]\(https:\/\/www\.youtube\.com\/watch\?v=0NE89Nzfk20&t=(\d+)s\)/g;

const interviewLinks = (source: string) =>
  Array.from(source.matchAll(INTERVIEW_LINK), ([, label, seconds]) => ({ label, seconds: Number(seconds) }));

const minuteSecond = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

describe("software factory article contract", () => {
  it.each([ja, en])("labels every interview link with the moment it opens ($locale)", ({ source }) => {
    const links = interviewLinks(source);
    expect(links.length).toBeGreaterThan(20);
    for (const { label, seconds } of links) expect(label).toBe(minuteSecond(seconds));
  });

  it("cites the same moments of the interview in both languages", () => {
    expect(interviewLinks(ja.source).map((l) => l.seconds)).toEqual(interviewLinks(en.source).map((l) => l.seconds));
  });

  it("states the same figures in both languages", () => {
    const figures = [
      "1,211", "4,581", "2,754", "2,148", "688", "2,639", "31.0%", "17.4%", "15.0%",
      "10.5%", "14.5", "2,225", "2,500", "1,390", "3,100", "48%", "72%",
    ];
    for (const figure of figures) {
      expect(ja.source, `ja ${figure}`).toContain(figure);
      expect(en.source, `en ${figure}`).toContain(figure);
    }
  });

  it.each([ja, en])("compiles as MDX without math: $locale", async ({ source }) => {
    const compiled = await serialize(source, {
      parseFrontmatter: true,
      mdxOptions: { remarkPlugins: [remarkGfm, remarkMath] },
    });
    expect(compiled.frontmatter).toMatchObject({ title: expect.any(String), date: "2026-11-18" });
    // Token prices are written as \$1,000; an unescaped pair of dollar signs would be typeset as math.
    expect(compiled.compiledSource).not.toMatch(/math-(inline|display)/);
  });
});
