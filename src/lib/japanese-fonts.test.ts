import { describe, expect, it } from "vitest";
import { preferJapaneseFonts } from "../../scripts/japanese-fonts.mjs";

// Font stacks from Archify 3.3.5 (assets/template.html), as released and as in a copy
// patched to list Japanese fonts.
const STACKS = [
  {
    release:
      "font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans CJK SC', 'Noto Sans', Roboto, 'Helvetica Neue', Arial, sans-serif;",
    patched:
      "font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Hiragino Sans', 'Hiragino Kaku Gothic ProN', 'PingFang SC', 'Hiragino Sans GB', 'Yu Gothic UI', 'Meiryo UI', 'Meiryo', 'Microsoft YaHei', 'Noto Sans CJK JP', 'Noto Sans CJK SC', 'Noto Sans', Roboto, 'Helvetica Neue', Arial, sans-serif;",
  },
  {
    release: "font-family: Georgia, 'Times New Roman', 'Songti SC', STSong, serif;",
    patched: "font-family: Georgia, 'Times New Roman', 'Hiragino Mincho ProN', 'Songti SC', STSong, serif;",
  },
  {
    release:
      "font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, 'DejaVu Sans Mono', 'Liberation Mono', 'Noto Sans Mono CJK SC', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', monospace;",
    patched:
      "font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, 'DejaVu Sans Mono', 'Liberation Mono', 'Noto Sans Mono CJK JP', 'Noto Sans Mono CJK SC', 'Hiragino Sans', 'Hiragino Kaku Gothic ProN', 'PingFang SC', 'Hiragino Sans GB', 'Yu Gothic UI', 'Meiryo UI', 'Meiryo', 'Microsoft YaHei', monospace;",
  },
];

describe("preferJapaneseFonts", () => {
  it("puts the Japanese fonts right before the first Chinese font", () => {
    expect(preferJapaneseFonts(STACKS[2].release)).toBe(
      "font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, 'DejaVu Sans Mono', 'Liberation Mono', 'Hiragino Sans', 'Hiragino Kaku Gothic ProN', 'Yu Gothic UI', 'Yu Gothic', Meiryo, 'Noto Sans Mono CJK JP', 'Noto Sans CJK JP', 'Noto Sans JP', 'Noto Sans Mono CJK SC', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', monospace;",
    );
  });

  it("publishes the same stacks from a copy patched to list Japanese fonts", () => {
    for (const { release, patched } of STACKS) {
      const published = preferJapaneseFonts(release);
      expect(preferJapaneseFonts(patched)).toBe(published);
      expect(preferJapaneseFonts(published)).toBe(published);
    }
  });
});
