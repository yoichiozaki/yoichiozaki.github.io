import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { books, projects } from "@/data/projects";
import { locales } from "@/i18n/config";

const root = resolve(__dirname, "..", "..");

describe("portfolio data", () => {
  it("links only to articles that exist in every locale", () => {
    for (const { title, article } of [...books, ...projects]) {
      if (!article) continue;
      for (const locale of locales) {
        const file = resolve(root, "content", "blog", locale, `${article}.mdx`);
        expect(existsSync(file), `${title} → ${locale}/${article}.mdx`).toBe(true);
      }
    }
  });
});
