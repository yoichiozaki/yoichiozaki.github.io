import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { compileMDX } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { describe, expect, it } from "vitest";
import { locales } from "@/i18n/config";
import { getPostBySlug } from "./blog";
import { endings, receipt, seats, visitCard } from "./the-usual";

describe("The Usual", () => {
  it.each(locales)("has exactly one passage for every reachable scene in %s", async (locale) => {
    const post = getPostBySlug("the-usual", locale);
    if (!post) throw new Error(`Missing ${locale} manuscript`);
    const { content } = await compileMDX({
      source: post.content,
      options: { mdxOptions: { remarkPlugins: [remarkGfm, remarkMath] } },
      components: { TheUsual: ({ children }) => createElement("article", null, children) },
    });
    const html = renderToStaticMarkup(content);
    const ids = Array.from(html.matchAll(/<section id="([^"]+)"><p>/g), ([, id]) => id);
    const reachable = seats.flatMap((seat) => [
      seat.id, ...seat.choices.map((choice) => choice.id), ...endings(seat).map((end) => end.id),
    ]);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.sort()).toEqual([...reachable, "reverse"].sort());
  });

  it("bills only the selected paper, including the final circle, never a private reply", () => {
    const [sumi, seven] = seats;
    const [signature, wait] = sumi.choices;
    const [privateLine, publicLine] = seven.choices;
    expect(receipt([sumi, signature, signature.choices[0]])).toEqual({ words: ["me", "stop"], yen: 200 });
    expect(receipt([sumi, signature]).yen).toBe(100);
    expect(receipt([sumi, wait, wait.choices[0]]).yen).toBe(300);
    expect(receipt([seven, privateLine]).yen).toBe(0);
    expect(receipt([seven, privateLine, privateLine.choices[1]])).toEqual({ words: ["stop"], yen: 100 });
    expect(receipt([seven, publicLine]).yen).toBe(100);
  });

  it("requires a different seat for each stamp, even after rereading a branch", () => {
    const [sumi, seven, owner] = seats.map(endings);
    const read = new Set([sumi[0], sumi[0], sumi[1], seven[0]]);
    expect(visitCard(read)).toEqual({ counts: [2, 1, 0], canTurn: false });
    read.add(owner[3]);
    expect(visitCard(read).canTurn).toBe(true);
  });

  it("keeps yesterday’s slip in the total without printing it again", () => {
    const owner = seats[2];
    const first = owner.choices[0];
    const second = first.choices[0];
    expect(receipt([second]).yen).toBe(200);
    expect(receipt([owner, first, second]).yen).toBe(300);
  });
});
