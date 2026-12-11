#!/usr/bin/env node
/**
 * Builds the Archify diagrams embedded in blog posts.
 *
 *   node scripts/build-diagrams.mjs                 # every source under diagrams/
 *   node scripts/build-diagrams.mjs <slug> [name]   # one post, or one diagram of a post
 *   options: --jobs <n> (parallel finalize runs, default 3)
 *            --force    (also rebuild diagrams whose inputs have not changed)
 *
 * Sources   diagrams/<slug>/<name>.<ja|en>.json      Archify JSON-IR (see diagrams/README.md)
 *           diagrams/<slug>/icons.json               optional: the site icon of each node (scripts/diagram-icons.mjs)
 * Outputs   public/diagrams/<slug>/<name>.<locale>.html        full interactive viewer
 *           public/diagrams/<slug>/<name>.<locale>.embed.html  script-free figure shown in the article
 *           public/diagrams/_archify/                          shared fonts/CSS/JS + license notices
 *           src/data/archify-diagrams/<slug>.json               metadata read by <ArchifyDiagram>
 *
 * Every diagram goes through `archify finalize` (schema validation, delivery,
 * strict artifact check and the real-browser check) before it is published.
 * The metadata records a key of each diagram's inputs; a diagram whose inputs and
 * published files are unchanged is skipped.
 * The archify skill is looked up in ~/.agents/skills/archify; set ARCHIFY_HOME
 * to use another installation. It must carry the Japanese label patch
 * (`node scripts/japanese-labels.mjs`).
 */
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { applyDiagramIcons, mappingKey, mappingProblems } from "./diagram-icons.mjs";
import { preferJapaneseFonts } from "./japanese-fonts.mjs";
import { JAPANESE_RANGES, japaneseLabelProblems } from "./japanese-labels.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE_DIR = path.join(root, "diagrams");
const PUBLIC_DIR = path.join(root, "public", "diagrams");
const SHARED_DIR = path.join(PUBLIC_DIR, "_archify");
const META_DIR = path.join(root, "src", "data", "archify-diagrams");
const BUILD_DIR = path.join(root, ".archify-build");

const LOCALES = ["ja", "en"];
const SOURCE_FILE = /^([a-z0-9][a-z0-9-]*)\.(ja|en)\.json$/;
const ICONS_FILE = "icons.json";
const NATIVE_TYPES = new Set([
  "architecture", "workflow", "sequence", "dataflow", "lifecycle",
  "erd", "class", "tree", "timeline", "waterfall",
]);
// Site-wide presentation: the warm editorial preset matches the blog palette.
const SITE_DEFAULTS = { visual_preset: "editorial", quality_profile: "showcase" };
// Width of the article column; wider figures break out of it up to WIDE_LIMIT.
const COLUMN_WIDTH = 720;
const WIDE_LIMIT = 1040;
const EMBED_PADDING = 16;

const archifyHome = process.env.ARCHIFY_HOME ?? path.join(os.homedir(), ".agents", "skills", "archify");
const archifyBin = path.join(archifyHome, "bin", "archify.mjs");
const NOTICE_FILES = ["LICENSE", "LICENSE-MIT", "NOTICE", "THIRD_PARTY_NOTICES.md", "assets/JetBrainsMono-OFL.txt"];
// Bump when a change to this script alters the published files (publish() or the finalize
// arguments, for example), so that the next build redoes the diagrams built before it.
const OUTPUT_FORMAT = 1;

function parseArgs(argv) {
  const positional = [];
  let jobs = 3;
  let force = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--jobs") jobs = Number(argv[++i]);
    else if (argv[i].startsWith("--jobs=")) jobs = Number(argv[i].slice(7));
    else if (argv[i] === "--force") force = true;
    else positional.push(argv[i]);
  }
  if (!Number.isInteger(jobs) || jobs < 1) throw new Error("--jobs must be a positive integer");
  return { slug: positional[0], name: positional[1], jobs, force };
}

function listSources(filterSlug, filterName) {
  const sources = [];
  if (!fs.existsSync(SOURCE_DIR)) return sources;
  for (const slug of fs.readdirSync(SOURCE_DIR).sort()) {
    const dir = path.join(SOURCE_DIR, slug);
    if (slug === "locales" || !fs.statSync(dir).isDirectory()) continue;
    if (filterSlug && slug !== filterSlug) continue;
    for (const file of fs.readdirSync(dir).sort()) {
      if (file === ICONS_FILE) continue;
      const match = SOURCE_FILE.exec(file);
      if (!match) {
        console.warn(`warn  diagrams/${slug}/${file}: ignored (expected <name>.<ja|en>.json)`);
        continue;
      }
      if (filterName && match[1] !== filterName) continue;
      sources.push({ slug, name: match[1], locale: match[2], file: path.join(dir, file) });
    }
  }
  return sources;
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

const iconMaps = new Map();

/** The node icons of one diagram from diagrams/<slug>/icons.json, or undefined. */
function iconsFor(source) {
  if (!iconMaps.has(source.slug)) {
    const file = path.join(SOURCE_DIR, source.slug, ICONS_FILE);
    iconMaps.set(source.slug, fs.existsSync(file) ? readJson(file) : {});
  }
  return iconMaps.get(source.slug)[source.name];
}

function rel(file) {
  return path.relative(root, file).split(path.sep).join("/");
}

function prepareCandidate(source, jaCatalog) {
  const doc = readJson(source.file);
  if (!NATIVE_TYPES.has(doc.diagram_type)) {
    throw new Error(`unsupported diagram_type "${doc.diagram_type}"`);
  }
  const meta = (doc.meta ??= {});
  if (meta.locale && meta.locale !== source.locale) {
    throw new Error(`meta.locale "${meta.locale}" does not match the file name (.${source.locale}.json)`);
  }
  meta.locale = source.locale;
  if (source.locale === "ja") meta.translations = { ...jaCatalog, ...(meta.translations ?? {}) };
  meta.visual_preset ??= SITE_DEFAULTS.visual_preset;
  meta.quality_profile ??= SITE_DEFAULTS.quality_profile;
  meta.output = `${source.name}.${source.locale}.html`;
  return doc;
}

/** What decides the published files besides the candidate: Archify and this site's fixes to its output. */
function buildStamp() {
  return JSON.stringify({
    format: OUTPUT_FORMAT,
    archify: readJson(path.join(archifyHome, "package.json")).version,
    labels: JAPANESE_RANGES,
    fonts: fs.readFileSync(new URL("./japanese-fonts.mjs", import.meta.url), "utf8"),
  });
}

function inputKey(candidate, stamp, icons) {
  const hash = createHash("sha256").update(stamp).update(JSON.stringify(candidate));
  if (icons) hash.update(mappingKey(icons));
  return hash.digest("hex").slice(0, 16);
}

function publishedHash(source) {
  const dir = path.join(PUBLIC_DIR, source.slug);
  const files = [`${source.name}.${source.locale}.embed.html`, `${source.name}.${source.locale}.html`];
  if (!files.every((file) => fs.existsSync(path.join(dir, file)))) return null;
  const hash = createHash("sha256");
  for (const file of files) hash.update(fs.readFileSync(path.join(dir, file)));
  return hash.digest("hex").slice(0, 10);
}

function run(args, cwd) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [archifyBin, ...args], { cwd, stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => (stdout += chunk));
    child.stderr.on("data", (chunk) => (stderr += chunk));
    child.on("close", (code) => resolve({ code, stdout, stderr }));
  });
}

function parseReceipt(stdout) {
  const line = stdout.trim().split(/\r?\n/).reverse().find((l) => l.startsWith("{"));
  if (!line) return null;
  try {
    return JSON.parse(line);
  } catch {
    return null;
  }
}

function formatDiagnostics(receipt) {
  const lines = [];
  for (const d of receipt?.diagnostics ?? []) {
    const evidence = d.evidence ? ` ${JSON.stringify(d.evidence)}` : "";
    const text = `[${d.severity ?? "error"}] ${d.code ?? "?"}: ${d.message ?? ""}${evidence}`;
    lines.push(text.length > 900 ? `${text.slice(0, 900)}…` : text);
  }
  return lines;
}

const RETRYABLE_RENAME = new Set(["EPERM", "EBUSY", "EACCES"]);

function sleepSync(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

/**
 * Writes through a temp file and a rename. On Windows the rename fails while
 * another process (indexer, antivirus, git, a browser) has the target open, so
 * it retries before giving up. `existingIsFine` is only for content-addressed
 * files, where an existing target already holds these bytes.
 */
function atomicWrite(file, content, { existingIsFine = false } = {}) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Math.random().toString(36).slice(2)}.tmp`;
  fs.writeFileSync(tmp, content);
  for (let attempt = 1; ; attempt++) {
    try {
      fs.renameSync(tmp, file);
      return;
    } catch (error) {
      const alreadyThere = existingIsFine && fs.existsSync(file);
      if (alreadyThere || !RETRYABLE_RENAME.has(error.code) || attempt >= 10) {
        fs.rmSync(tmp, { force: true });
        if (alreadyThere) return;
        throw error;
      }
      sleepSync(100 * attempt);
    }
  }
}

function writeShared(kind, ext, content) {
  const hash = createHash("sha256").update(content).digest("hex").slice(0, 12);
  const file = `${kind}.${hash}.${ext}`;
  const target = path.join(SHARED_DIR, file);
  if (!fs.existsSync(target)) atomicWrite(target, content, { existingIsFine: true });
  return file;
}

const BLOCK_RE = /<(script|style)\b([^>]*)>([\s\S]*?)<\/\1>/g;

function findBlocks(html) {
  const blocks = [];
  for (const m of html.matchAll(BLOCK_RE)) {
    blocks.push({ start: m.index, end: m.index + m[0].length, tag: m[1], attrs: m[2].trim(), body: m[3] });
  }
  const largest = (tag) =>
    blocks.filter((b) => b.tag === tag && b.attrs === "").sort((a, b) => b.body.length - a.body.length)[0];
  const fonts = blocks.find((b) => b.tag === "style" && b.attrs === 'id="archify-fonts"');
  const css = largest("style");
  const js = largest("script");
  const i18n = blocks.find((b) => b.tag === "script" && /\bid="archify-i18n-data"/.test(b.attrs));
  const notices = blocks.find((b) => b.tag === "script" && /\bid="archify-software-notices"/.test(b.attrs));
  if (!fonts || !css || css.body.length < 50_000 || !js || js.body.length < 100_000) {
    throw new Error("unexpected Archify template layout; update scripts/build-diagrams.mjs");
  }
  return { fonts, css, js, i18n, notices };
}

function replaceBlocks(html, replacements) {
  let out = "";
  let cursor = 0;
  for (const [block, text] of [...replacements].sort((a, b) => a[0].start - b[0].start)) {
    out += html.slice(cursor, block.start) + text;
    cursor = block.end;
  }
  return out + html.slice(cursor);
}

function embedScript(viewerFile) {
  // Clicking (or pressing Enter/Space on) a node asks the host page to open the
  // interactive viewer focused on it; opened directly, it navigates there instead.
  return `<script>
(function () {
  var viewer = ${JSON.stringify(`./${viewerFile}`)};
  function open(id) {
    if (window.parent !== window) {
      window.parent.postMessage({ type: "archify:open", focus: id }, "*");
    } else {
      location.href = viewer + "#focus=" + encodeURIComponent(id);
    }
  }
  function node(event) {
    return event.target && event.target.closest ? event.target.closest("[data-node-id]") : null;
  }
  document.addEventListener("click", function (event) {
    var n = node(event);
    if (n) open(n.getAttribute("data-node-id"));
  });
  document.addEventListener("keydown", function (event) {
    if (event.key !== "Enter" && event.key !== " ") return;
    var n = node(event);
    if (n) { event.preventDefault(); open(n.getAttribute("data-node-id")); }
  });
})();
</script>`;
}

function viewerFonts(fontsFile) {
  // The page takes the fonts from the shared stylesheet. Archify's exporter reads
  // the text of #archify-fonts to embed them in SVG/PNG downloads, so fill that
  // (inert) element from the same file instead of inlining ~95 KB per diagram.
  const href = JSON.stringify(`../_archify/${fontsFile}`);
  return `<link rel="stylesheet" href="../_archify/${fontsFile}">
  <style id="archify-fonts" media="not all"></style>
  <script>
    fetch(${href})
      .then(function (r) { return r.ok ? r.text() : ""; })
      .then(function (css) { document.getElementById("archify-fonts").textContent = css; })
      .catch(function () {});
  </script>`;
}

function publish(source, verifiedHtml, icons) {
  verifiedHtml = preferJapaneseFonts(verifiedHtml);
  if (icons) verifiedHtml = applyDiagramIcons(verifiedHtml, icons);
  const { fonts, css, js, i18n, notices } = findBlocks(verifiedHtml);
  const fontsFile = writeShared("fonts", "css", fonts.body);
  const cssFile = writeShared("archify", "css", css.body);
  const jsFile = writeShared("archify", "js", js.body);
  const link = (file) => `<link rel="stylesheet" href="../_archify/${file}">`;

  const viewerFile = `${source.name}.${source.locale}.html`;
  const embedFile = `${source.name}.${source.locale}.embed.html`;

  const viewer = replaceBlocks(verifiedHtml, [
    [fonts, viewerFonts(fontsFile)],
    [css, link(cssFile)],
    [js, `<script src="../_archify/${jsFile}"></script>`],
  ]);

  const embedReplacements = [
    [fonts, link(fontsFile)],
    [css, link(cssFile)],
    [js, embedScript(viewerFile)],
  ];
  if (i18n) embedReplacements.push([i18n, ""]);
  // Only the viewer's exporter reads the notices; the files are in _archify/.
  if (notices) embedReplacements.push([notices, "<!-- Notices: ../_archify/NOTICE, ../_archify/THIRD_PARTY_NOTICES.md -->"]);
  let embed = replaceBlocks(verifiedHtml, embedReplacements);
  embed = embed.replace(/<html\b([^>]*)>/, (tag, attrs) => {
    if (/\bdata-embed=/.test(attrs)) return tag;
    return `<html${attrs} data-embed="true" data-motion="still">`;
  });

  const dir = path.join(PUBLIC_DIR, source.slug);
  atomicWrite(path.join(dir, viewerFile), viewer);
  atomicWrite(path.join(dir, embedFile), embed);

  const viewBox = /class="diagram-container"[^>]*>\s*<svg\b[^>]*\bviewBox="([^"]+)"/.exec(verifiedHtml);
  if (!viewBox) throw new Error("could not find the diagram viewBox");
  const [, , width, height] = viewBox[1].trim().split(/[\s,]+/).map(Number);
  return {
    width,
    height,
    hash: createHash("sha256").update(embed).update(viewer).digest("hex").slice(0, 10),
    bytes: { viewer: Buffer.byteLength(viewer), embed: Buffer.byteLength(embed) },
  };
}

// Under load Chrome can outlive Archify's browser check or miss a DevTools deadline
// (its network service sometimes crashes); a rerun usually passes.
const MAX_ATTEMPTS = 3;
const retainedProfiles = new Set();

function noteRetainedProfiles(receipt) {
  for (const d of receipt?.diagnostics ?? []) {
    const dir = d.evidence?.retainedDirectory;
    if (typeof dir !== "string") continue;
    const name = path.relative(os.tmpdir(), dir);
    if (name.startsWith("archify-") && !name.includes(path.sep)) retainedProfiles.add(dir);
  }
}

function removeRetainedProfiles() {
  for (const dir of retainedProfiles) {
    try {
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3, retryDelay: 500 });
    } catch {
      // Chrome still holds it; leave it for the OS temp cleanup.
    }
  }
}

function isTransient(diagnostic) {
  if (diagnostic.code === "viewer/temp-cleanup-incomplete") return true;
  return diagnostic.code === "viewer/browser-check-runtime"
    && /ERR_CHROME_CDP_TIMEOUT/.test(JSON.stringify(diagnostic.evidence ?? {}));
}

function isTransientFailure(receipt) {
  const errors = (receipt?.diagnostics ?? []).filter((d) => (d.severity ?? "error") === "error");
  return errors.length > 0 && errors.every(isTransient);
}

function fitNote(width) {
  const natural = width + EMBED_PADDING;
  if (natural <= COLUMN_WIDTH) return `fits the ${COLUMN_WIDTH}px column`;
  const scale = Math.min(1, WIDE_LIMIT / natural);
  if (natural <= WIDE_LIMIT) return "breaks out of the column at full size on wide screens";
  return `breaks out of the column at ${Math.round(scale * 100)}% on wide screens (author it narrower if labels get small)`;
}

async function buildOne(source, { jaCatalog, stamp, previous, force }) {
  const id = `${source.slug}/${source.name}.${source.locale}`;
  let candidate, icons;
  try {
    candidate = prepareCandidate(source, jaCatalog);
    icons = iconsFor(source);
    const problems = icons ? mappingProblems(icons, candidate) : [];
    if (problems.length) throw new Error(problems.join("; "));
  } catch (error) {
    return { source, ok: false, lines: [`${rel(source.file)}: ${error.message}`] };
  }
  const input = inputKey(candidate, stamp, icons);
  if (!force && previous?.input === input && previous.hash === publishedHash(source)) {
    return { source, ok: true, skipped: true, lines: [], entry: previous };
  }
  const workDir = path.join(BUILD_DIR, source.slug, `${source.name}.${source.locale}`);
  const quality = candidate.meta.quality_profile;
  let code, stdout, stderr, receipt;
  for (let attempt = 1; ; attempt++) {
    fs.rmSync(workDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    fs.mkdirSync(workDir, { recursive: true });
    fs.writeFileSync(path.join(workDir, "candidate.json"), `${JSON.stringify(candidate, null, 2)}\n`);
    // --no-update-notice keeps Archify's "new version available" banner off published
    // pages; the receipt still reports the update, and main() prints it.
    ({ code, stdout, stderr } = await run(
      ["finalize", candidate.diagram_type, "candidate.json", candidate.meta.output, "--quality", quality, "--no-update-notice", "--json"],
      workDir,
    ));
    receipt = parseReceipt(stdout);
    if (code === 0 && receipt?.ok) break;
    noteRetainedProfiles(receipt);
    if (attempt >= MAX_ATTEMPTS || !isTransientFailure(receipt)) break;
    await new Promise((resolve) => setTimeout(resolve, 3000 * attempt));
  }
  if (code !== 0 || !receipt?.ok) {
    const lines = [`FAIL  ${id} (${candidate.diagram_type})`];
    if (receipt?.gates) lines.push(`      gates: ${JSON.stringify(receipt.gates)}`);
    for (const d of formatDiagnostics(receipt)) lines.push(`      ${d}`);
    if (!receipt) lines.push(`      ${(stderr || stdout).trim().slice(0, 1500)}`);
    if (receipt?.evidence?.summaryReceipt) lines.push(`      summary: ${rel(receipt.evidence.summaryReceipt)}`);
    lines.push(`      candidate: ${rel(path.join(workDir, "candidate.json"))}`);
    return { source, ok: false, lines };
  }

  let published;
  try {
    published = publish(source, fs.readFileSync(path.join(workDir, candidate.meta.output), "utf8"), icons);
  } catch (error) {
    return { source, ok: false, lines: [`FAIL  ${id}: ${error.message}`] };
  }
  const lines = [
    `ok    ${id} (${candidate.diagram_type}, ${published.width}×${published.height}; ${fitNote(published.width)})`,
  ];
  for (const d of formatDiagnostics(receipt)) lines.push(`      ${d}`);
  return {
    source,
    ok: true,
    lines,
    update: receipt.update,
    entry: {
      title: candidate.meta.title,
      type: candidate.diagram_type,
      width: published.width,
      height: published.height,
      hash: published.hash,
      input,
    },
  };
}

async function pool(items, jobs, worker) {
  const results = new Array(items.length);
  let next = 0;
  async function lane() {
    while (next < items.length) {
      const index = next++;
      results[index] = await worker(items[index]);
      for (const line of results[index].lines) console.log(line);
    }
  }
  await Promise.all(Array.from({ length: Math.min(jobs, items.length) }, lane));
  return results;
}

function writeMetadata(slug, entries) {
  const file = path.join(META_DIR, `${slug}.json`);
  const sorted = {};
  for (const name of Object.keys(entries).sort()) {
    sorted[name] = {};
    for (const locale of LOCALES) if (entries[name][locale]) sorted[name][locale] = entries[name][locale];
  }
  if (Object.keys(sorted).length === 0) {
    fs.rmSync(file, { force: true });
    return;
  }
  atomicWrite(file, `${JSON.stringify(sorted, null, 2)}\n`);
}

/** Drops outputs and metadata whose sources no longer exist. */
function pruneSlug(slug) {
  const names = new Set(listSources(slug).map((s) => `${s.name}.${s.locale}`));
  const dir = path.join(PUBLIC_DIR, slug);
  if (fs.existsSync(dir)) {
    for (const file of fs.readdirSync(dir)) {
      const key = file.replace(/(\.embed)?\.html$/, "");
      if (!names.has(key)) fs.rmSync(path.join(dir, file), { force: true });
    }
    if (fs.readdirSync(dir).length === 0) fs.rmSync(dir, { recursive: true, force: true });
  }
  const metaFile = path.join(META_DIR, `${slug}.json`);
  if (fs.existsSync(metaFile)) {
    const meta = readJson(metaFile);
    for (const name of Object.keys(meta)) {
      for (const locale of Object.keys(meta[name])) if (!names.has(`${name}.${locale}`)) delete meta[name][locale];
      if (Object.keys(meta[name]).length === 0) delete meta[name];
    }
    writeMetadata(slug, meta);
  }
}

/** Removes slug folders without sources and shared assets no published HTML references. */
function pruneAll() {
  const slugs = new Set(listSources().map((s) => s.slug));
  for (const dir of [PUBLIC_DIR, META_DIR]) {
    if (!fs.existsSync(dir)) continue;
    for (const entry of fs.readdirSync(dir)) {
      const slug = entry.replace(/\.json$/, "");
      if (entry === "_archify" || slugs.has(slug)) continue;
      fs.rmSync(path.join(dir, entry), { recursive: true, force: true });
    }
  }
  if (!fs.existsSync(SHARED_DIR)) return;
  const referenced = new Set();
  for (const slug of slugs) {
    const dir = path.join(PUBLIC_DIR, slug);
    if (!fs.existsSync(dir)) continue;
    for (const file of fs.readdirSync(dir)) {
      const html = fs.readFileSync(path.join(dir, file), "utf8");
      for (const m of html.matchAll(/_archify\/([\w.-]+)/g)) referenced.add(m[1]);
    }
  }
  for (const file of fs.readdirSync(SHARED_DIR)) {
    if (/^(fonts|archify)\.[0-9a-f]{12}\.(css|js)$/.test(file) && !referenced.has(file)) {
      fs.rmSync(path.join(SHARED_DIR, file), { force: true });
    }
  }
}

function copyNotices() {
  for (const name of NOTICE_FILES) {
    const from = path.join(archifyHome, name);
    if (!fs.existsSync(from)) continue;
    const to = path.join(SHARED_DIR, path.basename(name));
    const content = fs.readFileSync(from);
    if (!fs.existsSync(to) || !fs.readFileSync(to).equals(content)) atomicWrite(to, content);
  }
}

async function main() {
  const { slug, name, jobs, force } = parseArgs(process.argv.slice(2));
  if (!fs.existsSync(archifyBin)) {
    console.error(`archify not found at ${archifyHome}. Install it (see diagrams/README.md) or set ARCHIFY_HOME.`);
    process.exit(2);
  }
  const labelProblems = await japaneseLabelProblems(archifyHome);
  if (labelProblems.length) {
    console.error(`archify at ${archifyHome} draws Japanese labels with ー, ・, 々, 〜 or full-width signs smaller than other labels (${labelProblems.join(", ")}).`);
    console.error('Patch it with `node scripts/japanese-labels.mjs` (see "Japanese labels" in diagrams/README.md).');
    process.exit(2);
  }
  const sources = listSources(slug, name);
  if (sources.length === 0) {
    console.error(slug ? `No sources match diagrams/${slug}${name ? `/${name}.*` : ""}.` : "No diagram sources found.");
    if (slug) pruneSlug(slug);
    process.exit(slug ? 1 : 0);
  }
  const jaCatalog = readJson(path.join(SOURCE_DIR, "locales", "ja.json"));
  const stamp = buildStamp();
  const previousMeta = new Map();
  for (const s of new Set(sources.map((source) => source.slug))) {
    const metaFile = path.join(META_DIR, `${s}.json`);
    previousMeta.set(s, fs.existsSync(metaFile) ? readJson(metaFile) : {});
  }
  fs.mkdirSync(SHARED_DIR, { recursive: true });
  copyNotices();

  const results = await pool(sources, jobs, (source) =>
    buildOne(source, { jaCatalog, stamp, force, previous: previousMeta.get(source.slug)[source.name]?.[source.locale] }),
  );
  removeRetainedProfiles();

  for (const s of new Set(results.map((r) => r.source.slug))) {
    const metaFile = path.join(META_DIR, `${s}.json`);
    const meta = fs.existsSync(metaFile) ? readJson(metaFile) : {};
    for (const r of results) {
      if (r.source.slug !== s || !r.ok) continue;
      (meta[r.source.name] ??= {})[r.source.locale] = r.entry;
    }
    writeMetadata(s, meta);
    pruneSlug(s);
  }
  if (!slug) pruneAll();

  const failed = results.filter((r) => !r.ok).length;
  const unchanged = results.filter((r) => r.skipped).length;
  const notice = results.find((r) => r.update?.noticeRequired)?.update;
  if (notice) console.log(`\nArchify update: ${notice.noticeText ?? `${notice.availableVersion} is available`}`);
  const tally = [`${results.length - failed - unchanged} built`];
  if (unchanged) tally.push(`${unchanged} unchanged (--force rebuilds them)`);
  if (failed) tally.push(`${failed} failed`);
  console.log(`\n${results.length} diagrams: ${tally.join(", ")}.`);
  if (failed) process.exit(1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
