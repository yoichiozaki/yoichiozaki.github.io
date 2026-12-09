#!/usr/bin/env node
// Archify draws an architecture label or sublabel above its default size only when every
// character is on a list of glyphs whose width it can estimate. That list stops katakana at
// U+30FA, so a Japanese label with the prolonged sound mark (ー), the middle dot (・), 々, 〜,
// or full-width brackets and signs keeps the default size (11px for a node label, where
// others grow to 14px), and a relationship label with one drops to 8px. Archify already
// counts these characters as full width when it measures text, so they can join the list.
//
//   node scripts/japanese-labels.mjs [--check] [archify-dir]
//
// patches an Archify installation (default: ARCHIFY_HOME, or ~/.agents/skills/archify) by
// widening the katakana range in those rules; --check only reports. The patch is idempotent,
// and updating Archify undoes it. scripts/build-diagrams.mjs refuses to build with an Archify
// that still draws the labels below small.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const KANA_RANGE = String.raw`\u30A1-\u30FA`;
// Katakana with ・ー ヽ ヾ, hiragana iteration marks, CJK symbols without the combining tone
// marks (U+302A-302F), and the full-width forms.
export const JAPANESE_RANGES = String.raw`\u30A0-\u30FF\u309B-\u309F\u3000-\u3029\u3030-\u303F\uFF01-\uFF60\uFFE0-\uFFE6`;
const SAMPLES = ["エージェント", "指示文・スキル", "候補の設定（JSON）", "試行 2〜9", "基準＋評価器", "人々"];

export function defaultArchifyHome() {
  return process.env.ARCHIFY_HOME ?? path.join(os.homedir(), ".agents", "skills", "archify");
}

function* scriptFiles(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== "node_modules" && entry.name !== ".git") yield* scriptFiles(file);
    } else if (/\.m?js$/.test(entry.name)) {
      yield file;
    }
  }
}

/** Widens every katakana range left in the installation; returns the files that had one. */
export function patchJapaneseLabels(archifyHome, { check = false } = {}) {
  const changed = [];
  for (const file of scriptFiles(archifyHome)) {
    const source = fs.readFileSync(file, "utf8");
    const parts = source.split(KANA_RANGE);
    if (parts.length === 1) continue;
    changed.push({ file, ranges: parts.length - 1 });
    if (!check) fs.writeFileSync(file, parts.join(JAPANESE_RANGES), "utf8");
  }
  return changed;
}

/**
 * Lists the sample labels that the installation still draws smaller than labels of the same
 * width without those characters. Throws when Archify's rules are no longer where this expects.
 */
export async function japaneseLabelProblems(archifyHome) {
  const file = path.join(archifyHome, "renderers", "architecture", "architecture-composition.mjs");
  const rules = fs.existsSync(file) ? await import(pathToFileURL(file).href) : {};
  if (!(rules.scalableComponentText instanceof RegExp) || typeof rules.connectionLabelTextFit !== "function") {
    throw new Error(`Archify's label size rules are not in ${file} any more; update scripts/japanese-labels.mjs`);
  }
  const problems = [];
  const size = (text) => rules.connectionLabelTextFit({ label: text }, 200).fontSize;
  for (const label of SAMPLES) {
    if (!rules.scalableComponentText.test(label)) problems.push(`node label "${label}"`);
    // Same estimated width, made only of characters Archify already allows.
    const reference = label.replace(/[^\u0000-\u00ff]/gu, "あ");
    if (size(label) !== size(reference)) problems.push(`relationship label "${label}"`);
  }
  return problems;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  const check = args.includes("--check");
  const archifyHome = args.find((arg) => !arg.startsWith("--")) ?? defaultArchifyHome();
  for (const { file, ranges } of patchJapaneseLabels(archifyHome, { check })) {
    console.log(`${check ? "needs patch" : "patched"}: ${path.relative(archifyHome, file)} (${ranges} ranges)`);
  }
  const problems = await japaneseLabelProblems(archifyHome);
  if (problems.length) {
    console.log(`Archify at ${archifyHome} draws these smaller than other labels: ${problems.join(", ")}`);
    process.exit(1);
  }
  console.log(`Archify at ${archifyHome} sizes Japanese labels like other labels.`);
}
