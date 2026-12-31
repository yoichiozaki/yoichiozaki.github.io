import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { compileMDX } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { describe, expect, it } from "vitest";
import { locales } from "@/i18n/config";
import messagesEn from "../../messages/en.json";
import messagesJa from "../../messages/ja.json";
import { getPostBySlug } from "./blog";
import {
  allDark, ANSWER_YEN, answerPage, BOW_MAX, bowAt, BUDGET_YEN, COURTESY_MAX, CUSTOMARY_BOW, DOUBTS, doubtYen, isDark,
  MINUTES_LEFT, nextPerson, pagesFor, people, rankOf, REPORT_YEN, reportEnding, SEAL_MINUTES, sealEnding, windows,
  YEN_PER_TOKEN, type EndingId,
} from "./forty-yen-answer";

const endings = people.flatMap((person) => person.endings as readonly EndingId[]);
const copy = { ja: messagesJa.fortyYen, en: messagesEn.fortyYen };

async function sections(locale: (typeof locales)[number]) {
  const post = getPostBySlug("forty-yen-answer", locale);
  if (!post) throw new Error(`Missing ${locale} manuscript`);
  const { content } = await compileMDX({
    source: post.content,
    options: { mdxOptions: { remarkPlugins: [remarkGfm, remarkMath] } },
    components: { FortyYenAnswer: ({ children }) => createElement("article", null, children) },
  });
  const html = renderToStaticMarkup(content);
  return new Map(Array.from(html.matchAll(/<section id="([^"]+)">([\s\S]*?)<\/section>/g), ([, id, body]) => [id, body]));
}

describe("四十円の答え", () => {
  it.each(locales)("has one passage for every person, every ending, and the coda in %s", async (locale) => {
    const found = await sections(locale);
    const wanted = [...people.map((person) => person.id), ...endings, "dark", "lit", "told"];
    expect([...found.keys()].sort()).toEqual([...wanted].sort());
    // Everybody receives the same answer, word for word.
    const answer = copy[locale].answer.join("");
    for (const person of people) {
      if (person.id !== "rookie") expect(found.get(person.id), `${locale} ${person.id}`).toContain(answer);
    }
  });

  it("sends the answer up one tower, across the street, and down the other", () => {
    expect(people.map((person) => `${person.side} ${person.floor}`)).toEqual([
      "firm low", "firm middle", "firm top", "client top", "client middle", "client low",
    ]);
    expect(windows.map((person) => person.id)).toEqual(["partner", "director", "manager", "chief", "rookie", "staff"]);
    expect(nextPerson(people[2])).toBe(people[3]);
    expect(nextPerson(people[5])).toBeUndefined();
  });

  it("turns a light out after one ending, and the night begins after six people, not six endings", () => {
    const [rookie, ...others] = people;
    const read = new Set<EndingId>(rookie.endings);
    expect(isDark(rookie, read)).toBe(true);
    expect(allDark(read)).toBe(false);
    for (const person of others) {
      expect(allDark(read)).toBe(false);
      read.add(person.endings[0]);
    }
    expect(allDark(read)).toBe(true);
  });

  it("keeps the sums of the story", () => {
    for (const { answer, reader } of Object.values(copy)) {
      expect(answer.length * YEN_PER_TOKEN).toBe(ANSWER_YEN);
      expect(reader.answer).toHaveLength(4);
    }
    expect((BUDGET_YEN - ANSWER_YEN) / ANSWER_YEN).toBe(7_499_999); // the printouts in the storeroom
    expect(pagesFor(BUDGET_YEN)).toBe(30_000);
    expect([0, 1, DOUBTS].map(doubtYen)).toEqual([40, 100_000_000, BUDGET_YEN]);
    expect([...REPORT_YEN].sort((a, b) => a - b)).toEqual([...REPORT_YEN]);
    // Spending moves her up the ranking, but nobody catches the machine that never stopped.
    expect([0, 1, 2, DOUBTS].map((n) => rankOf(doubtYen(n)))).toEqual([8_412, 311, 26, 2]);
  });

  it("reaches all three endings from the courtesy knob and from the tilt of the seal", () => {
    expect(REPORT_YEN.map((_, i) => reportEnding(i))).toEqual(["short", "short", "short", "buried", "buried", "buried", "preface"]);
    expect(REPORT_YEN.map((_, i) => answerPage(i))).toEqual([1, 1, 1, 3, 180, 3_600, undefined]);
    expect([0, 7, 8, 12, 45, 46, BOW_MAX].map(sealEnding)).toEqual(["upright", "upright", "tilted", "tilted", "tilted", "deep", "deep"]);
  });

  it("sends the seals up at the hours the endings give, and turns the last one over only after a deep bow", () => {
    const top = CUSTOMARY_BOW.length - 1;
    expect(SEAL_MINUTES.upright[top]).toBe(7); // 「七分で承認された」
    expect(MINUTES_LEFT - SEAL_MINUTES.tilted[top]).toBe(120); // 「あと二時間」
    for (const minutes of Object.values(SEAL_MINUTES)) expect(minutes).toHaveLength(top + 1);
    expect([0, 12, 60, BOW_MAX].map((bow) => bowAt(top, bow))).toEqual([0, 0, 180, 180]);
    const deep = CUSTOMARY_BOW.map((_, step) => bowAt(step, BOW_MAX));
    expect([...deep].sort((a, b) => a - b)).toEqual(deep);
  });

  it("has the same screens in both languages, and their figures agree with each other", () => {
    const shape = (value: unknown): unknown =>
      Array.isArray(value) ? value.map(shape)
      : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).sort().map(([k, v]) => [k, shape(v)]))
      : typeof value;
    expect(shape(copy.en)).toEqual(shape(copy.ja));
    for (const { answer, chief, manager, partner, rookie, staff } of Object.values(copy)) {
      const said = answer.join("");
      expect(rookie.rounds).toHaveLength(DOUBTS);
      // The answer comes full circle.
      expect(rookie.rounds.map((round) => round.reply).indexOf(said)).toBe(DOUBTS - 1);
      expect(manager.comments).toHaveLength(COURTESY_MAX + 1);
      for (const line of [...manager.lines, manager.summary.points[2]]) expect(line.toLowerCase()).toContain(said.toLowerCase());
      expect(manager.contents.rows.map(([, page]) => Number(page))).toContain(answerPage(4));
      expect(chief.line).toHaveLength(CUSTOMARY_BOW.length);
      // The bottom line of the note is the answer, and the dinner adds up.
      expect(partner.memo.rows.at(-1)?.[1]).toBe(said);
      const sum = (money: string) => Number(money.replace(/\D/g, ""));
      expect(partner.bill.items.reduce((all, [, price]) => all + sum(price), 0)).toBe(sum(partner.bill.total));
      // Forwarded once for every message under it, down to the machine's own.
      expect(staff.mails[0].subject.match(/Fwd?:/g)).toHaveLength(staff.thread.length);
      expect(staff.thread.at(-1)?.[3]).toBe(said);
      // The list and its summary make up the thirty thousand pages of the ending.
      const pages = rookie.list.tools.map(({ out }) => Number(out[0].replace(/\D/g, "")));
      expect(pages.reduce((all, n) => all + n, 0)).toBe(pagesFor(BUDGET_YEN));
    }
  });

  it("has a print for every window and every ending", () => {
    const names = [...people.flatMap(({ id }) => [`window-${id}`, `badge-${id}`]), ...endings.map((id) => `end-${id}`)];
    for (const name of names) {
      expect(existsSync(resolve(__dirname, "../../public/images/forty-yen-answer", `${name}.webp`)), name).toBe(true);
    }
  });
});
