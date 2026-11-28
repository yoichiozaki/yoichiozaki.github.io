import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { serialize } from "next-mdx-remote/serialize";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { describe, expect, it } from "vitest";

const root = resolve(__dirname, "..", "..");
const [ja, en] = ["ja", "en"].map((locale) => ({
  locale,
  source: readFileSync(resolve(root, "content", "blog", locale, "knowledge-and-thinking-in-llms.mdx"), "utf8"),
}));

const VIDEO_LINK = /\[(\d{2}:\d{2})\]\(https:\/\/www\.youtube\.com\/watch\?v=VpcQ1Pz9qnw&t=(\d+)s\)/g;
const LINK_URL = /\]\((https?:\/\/[^)\s]+)\)/g;

const videoLinks = (source: string) =>
  Array.from(source.matchAll(VIDEO_LINK), ([, label, seconds]) => ({ label, seconds: Number(seconds) }));

const citedUrls = (source: string) => new Set(Array.from(source.matchAll(LINK_URL), ([, url]) => url));

const minuteSecond = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

describe("knowledge and thinking in LLMs article contract", () => {
  it.each([ja, en])("labels every video link with the moment it opens ($locale)", ({ source }) => {
    const links = videoLinks(source);
    expect(links.length).toBeGreaterThan(20);
    for (const { label, seconds } of links) expect(label).toBe(minuteSecond(seconds));
  });

  it("cites the same moments of the video in both languages", () => {
    expect(videoLinks(ja.source).map((l) => l.seconds)).toEqual(videoLinks(en.source).map((l) => l.seconds));
  });

  it("cites the same sources in both languages", () => {
    expect([...citedUrls(ja.source)].sort()).toEqual([...citedUrls(en.source)].sort());
  });

  it("states the same figures in both languages", () => {
    const figures = [
      "67.6%", "60.0%", "17.9%", "56.9%", "−0.95", "71.4%", "36.7%", "99.3%", "37.3%", "66%",
      "77.9%", "63.3%", "9.2%", "56.7%", "44.6%", "21.4", "29.1", "47.0%", "72.6%", "17,920",
      "1,800", "74.4%", "93.3%", "48%", "33%", "16%", "3.0%", "39.4%", "64.1%", "77.0%",
      "45.8%", "49.3%", "69.7%", "65%", "34%", "96.6%", "52.3%", "83.7%", "18.0%", "127%",
      "26,811",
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
    expect(compiled.frontmatter).toMatchObject({ title: expect.any(String), date: "2026-11-28" });
    expect(compiled.compiledSource).not.toMatch(/math-(inline|display)/);
  });
});
