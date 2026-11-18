#!/usr/bin/env node
/**
 * Screenshots built Archify diagrams the way articles show them (script-free
 * embed at the figure's desktop width, light and dark), for layout review.
 *
 *   node scripts/preview-diagrams.mjs <slug> [name] [--locale ja|en] [--theme light|dark]
 *
 * Writes .archify-build/preview/<slug>/<name>.<locale>.<theme>.png and prints
 * the paths. Uses Chrome/Edge in headless mode; set CHROME_PATH to override.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const META_DIR = path.join(root, "src", "data", "archify-diagrams");
const PUBLIC_DIR = path.join(root, "public", "diagrams");
const OUT_DIR = path.join(root, ".archify-build", "preview");

// Keep in sync with src/components/ArchifyDiagram.tsx.
const COLUMN_WIDTH = 720;
const WIDE_LIMIT = 1040;
const EMBED_PADDING = 16;
const MAX_UPSCALE = 1.25;
// Headless Chrome will not make a window narrower than about 500px; narrower
// figures are previewed at this width (scaled up) instead of being clipped.
const MIN_WINDOW = 520;

function figureWidth(viewBoxWidth) {
  const natural = viewBoxWidth + EMBED_PADDING;
  if (natural <= COLUMN_WIDTH) return Math.min(COLUMN_WIDTH, Math.round(natural * MAX_UPSCALE));
  return Math.min(WIDE_LIMIT, natural);
}

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    path.join(os.homedir(), "AppData", "Local", "Google", "Chrome", "Application", "chrome.exe"),
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ];
  return candidates.find((c) => c && fs.existsSync(c));
}

function parseArgs(argv) {
  const opts = { positional: [], locales: ["ja", "en"], themes: ["light", "dark"] };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--locale") opts.locales = [argv[++i]];
    else if (argv[i] === "--theme") opts.themes = [argv[++i]];
    else opts.positional.push(argv[i]);
  }
  return opts;
}

function main() {
  const { positional, locales, themes } = parseArgs(process.argv.slice(2));
  const [slug, name] = positional;
  if (!slug) {
    console.error("usage: node scripts/preview-diagrams.mjs <slug> [name] [--locale ja|en] [--theme light|dark]");
    process.exit(2);
  }
  const metaFile = path.join(META_DIR, `${slug}.json`);
  if (!fs.existsSync(metaFile)) {
    console.error(`No built diagrams for ${slug}; run node scripts/build-diagrams.mjs ${slug} first.`);
    process.exit(1);
  }
  const chrome = findChrome();
  if (!chrome) {
    console.error("Chrome or Edge not found; set CHROME_PATH.");
    process.exit(1);
  }
  const meta = JSON.parse(fs.readFileSync(metaFile, "utf8"));
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "archify-preview-"));
  let failures = 0;
  try {
    for (const diagram of Object.keys(meta).sort()) {
      if (name && diagram !== name) continue;
      for (const locale of locales) {
        const entry = meta[diagram][locale];
        if (!entry) continue;
        const width = Math.max(MIN_WINDOW, figureWidth(entry.width));
        const height = Math.ceil(((width - EMBED_PADDING) * entry.height) / entry.width + EMBED_PADDING) + 2;
        const page = pathToFileURL(path.join(PUBLIC_DIR, slug, `${diagram}.${locale}.embed.html`));
        for (const theme of themes) {
          const png = path.join(OUT_DIR, slug, `${diagram}.${locale}.${theme}.png`);
          fs.mkdirSync(path.dirname(png), { recursive: true });
          fs.rmSync(png, { force: true });
          spawnSync(
            chrome,
            [
              "--headless=new",
              "--disable-gpu",
              "--hide-scrollbars",
              "--no-first-run",
              "--no-default-browser-check",
              `--user-data-dir=${profile}`,
              "--force-device-scale-factor=1",
              "--virtual-time-budget=2000",
              `--window-size=${width},${height}`,
              `--screenshot=${png}`,
              `${page.href}?theme=${theme}`,
            ],
            { stdio: "ignore", timeout: 60_000 },
          );
          if (fs.existsSync(png)) {
            console.log(`${path.relative(root, png).split(path.sep).join("/")}  (${width}×${height})`);
          } else {
            failures++;
            console.error(`failed: ${slug}/${diagram}.${locale} (${theme})`);
          }
        }
      }
    }
  } finally {
    try {
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
    } catch {
      // The last Chrome may still be shutting down; the profile is in the OS temp folder.
    }
  }
  if (failures) process.exit(1);
}

main();
