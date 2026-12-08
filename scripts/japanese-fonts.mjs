// Archify falls back to Chinese fonts ('PingFang SC', 'Microsoft YaHei', …) for CJK
// text, which draws Japanese kanji with Chinese glyph shapes. preferJapaneseFonts()
// rewrites every font stack that names a Chinese font so that the Japanese fonts below
// come right before the first one; Latin text is unaffected. Japanese fonts the stack
// already lists are dropped first, so an Archify copy patched to list Japanese fonts
// publishes the same files as the release.
export const JAPANESE_FONTS = {
  sans: ["'Hiragino Sans'", "'Hiragino Kaku Gothic ProN'", "'Yu Gothic UI'", "'Yu Gothic'", "Meiryo", "'Noto Sans CJK JP'", "'Noto Sans JP'"],
  mono: ["'Hiragino Sans'", "'Hiragino Kaku Gothic ProN'", "'Yu Gothic UI'", "'Yu Gothic'", "Meiryo", "'Noto Sans Mono CJK JP'", "'Noto Sans CJK JP'", "'Noto Sans JP'"],
  serif: ["'Hiragino Mincho ProN'", "'Yu Mincho'", "'Noto Serif CJK JP'", "'Noto Serif JP'"],
};
const CHINESE_FONT = /\b(?:SC|TC|HK|GB)\b|YaHei|JhengHei|SimSun|SimHei|STSong|STHeiti|Songti|Heiti/i;
const JAPANESE_FONT = /(?:^| )jp$|^hiragino (?:sans$|kaku|maru|mincho)|^yu (?:gothic|mincho)|^meiryo|^ms (?:ui )?p?(?:gothic|mincho)|^biz udp?(?:gothic|mincho)/i;
const FONT_STACK = /font-family:\s*([^;{}"\n]+)/g;

const unquote = (family) => family.trim().replace(/\s*!important$/, "").replace(/^'(.*)'$/, "$1").toLowerCase();
const isChinese = (family) => CHINESE_FONT.test(unquote(family));
const isJapanese = (family) => !isChinese(family) && JAPANESE_FONT.test(unquote(family));
const families = (stack) => stack.split(",").map((family) => family.trim()).filter(Boolean);

/** True when a stack names no Chinese font, or names a Japanese font before the first one. */
function japaneseFirst(stack) {
  const list = families(stack);
  const chinese = list.findIndex(isChinese);
  return chinese < 0 || list.slice(0, chinese).some(isJapanese);
}

export function preferJapaneseFonts(html) {
  const patched = html.replace(FONT_STACK, (declaration, stack) => {
    const list = families(stack);
    if (!list.some(isChinese)) return declaration;
    const kept = list.filter((family) => !isJapanese(family));
    const chinese = kept.findIndex(isChinese);
    const generic = unquote(kept.at(-1));
    const japanese = JAPANESE_FONTS[generic === "serif" ? "serif" : generic === "monospace" ? "mono" : "sans"];
    return `font-family: ${[...kept.slice(0, chinese), ...japanese, ...kept.slice(chinese)].join(", ")}`;
  });
  // A Chinese font written some other way (double quotes, the `font` shorthand) would slip through.
  const okStacks = [...patched.matchAll(FONT_STACK)]
    .filter((m) => japaneseFirst(m[1]))
    .map((m) => [m.index, m.index + m[0].length]);
  for (const m of patched.matchAll(/PingFang|YaHei|JhengHei|Hiragino Sans GB|CJK (?:SC|TC|HK)|Songti|STSong|SimSun|SimHei/g)) {
    if (!okStacks.some(([start, end]) => m.index >= start && m.index < end)) {
      const context = patched.slice(Math.max(0, m.index - 80), m.index + 40).replace(/\s+/g, " ");
      throw new Error(`a Chinese font is not preceded by Japanese fonts ("…${context}…"); update scripts/japanese-fonts.mjs`);
    }
  }
  return patched;
}
