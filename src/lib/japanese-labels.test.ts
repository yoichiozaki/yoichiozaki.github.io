import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { japaneseLabelProblems, patchJapaneseLabels } from "../../scripts/japanese-labels.mjs";

// The two label size rules of Archify 3.3.5 (renderers/architecture/architecture-composition.mjs),
// with the character lists as released and the rest cut down to what decides the size.
const RULES = String.raw`
export const scalableComponentText = /^[ -~·←↑→↓、。！？：；「」，“”\p{Unified_Ideograph}\u3041-\u3096\u30A1-\u30FA\uAC00-\uD7A3]+$/u;

export function connectionLabelTextFit(conn, width) {
  let fontSize = 8;
  if (/^[ -~·←↑→↓、。！？：「」，“”\p{Unified_Ideograph}\u3041-\u3096\u30A1-\u30FA\uAC00-\uD7A3]+$/u.test(conn.label)) {
    const widthInEms = [...conn.label].reduce((sum, glyph) => sum + (glyph.codePointAt(0) <= 0xff ? 0.6 : 1.1), 0);
    fontSize = Math.max(8, Math.min(10, Math.floor((10 * (width - 4)) / widthInEms) / 10));
  }
  return { fontSize, fit: "" };
}
`;

const copies: string[] = [];
function archifyCopy(rules?: string) {
  // The real path: Vite cannot load a file URL with a short 8.3 name in it (YOICHI~1 → %7E).
  const dir = fs.mkdtempSync(path.join(fs.realpathSync.native(os.tmpdir()), "archify-labels-"));
  copies.push(dir);
  if (rules !== undefined) {
    const file = path.join(dir, "renderers", "architecture", "architecture-composition.mjs");
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, rules);
  }
  return dir;
}

afterEach(() => {
  for (const dir of copies.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

describe("Japanese label patch", () => {
  it("finds the labels a released Archify draws smaller than others", async () => {
    const problems = await japaneseLabelProblems(archifyCopy(RULES));
    expect(problems).toEqual(
      expect.arrayContaining([
        'node label "エージェント"',
        'relationship label "エージェント"',
        'node label "候補の設定（JSON）"',
        'node label "人々"',
      ]),
    );
  });

  it("widens both character lists once", async () => {
    const dir = archifyCopy(RULES);
    expect(patchJapaneseLabels(dir).map(({ ranges }) => ranges)).toEqual([2]);
    expect(patchJapaneseLabels(dir)).toEqual([]);
    expect(await japaneseLabelProblems(dir)).toEqual([]);
  });

  it("fails when Archify keeps the rules somewhere else", async () => {
    await expect(japaneseLabelProblems(archifyCopy())).rejects.toThrow("update scripts/japanese-labels.mjs");
  });
});
