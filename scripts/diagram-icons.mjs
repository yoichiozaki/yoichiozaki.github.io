/**
 * Replaces the corner symbol Archify draws on each node with one of the site's line icons
 * (src/data/diagram-icons.json), so a box shows what it is: an agent, a model, a file, …
 *
 * A post lists the icon of each node in diagrams/<slug>/icons.json:
 *   { "<diagram name>": { "<node id>": "<icon name>", … }, … }
 * The same node ids are used by the ja and en sources of a diagram.
 */
import fs from "node:fs";

const ICONS = JSON.parse(fs.readFileSync(new URL("../src/data/diagram-icons.json", import.meta.url), "utf8")).icons;

// Archify reserves a 6px inset plus an 11px symbol and a 2px gap in a node's top-left corner
// (renderers/shared/utils.mjs, text-fit.mjs). A default-sized symbol is enlarged to 14px at
// a 4px inset, which still ends left of the reserved column, so labels are never covered.
const ARCHIFY_INSET = 6;
const ARCHIFY_SCALE = 11 / 16;
const SITE_INSET = 4;
const SITE_SCALE = 14 / 16;
// Archify draws its symbols at 0.76 opacity; the icons carry meaning, so they are drawn a little stronger.
const OPACITY = 0.92;

export function iconNames() {
  return Object.keys(ICONS);
}

function attr(value) {
  return String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

export function iconMarkup(name) {
  const elements = ICONS[name];
  if (!elements) throw new Error(`unknown icon "${name}"`);
  return elements
    .map(([tag, attributes, fill]) => {
      const list = Object.entries(attributes).map(([key, value]) => ` ${key}="${attr(value)}"`).join("");
      return `<${tag}${list}${fill ? ' class="sigil-fill"' : ""}/>`;
    })
    .join("");
}

/** Ids of a candidate's nodes that carry a corner symbol. */
export function nodeIds(candidate) {
  const nodes = candidate.components ?? candidate.nodes ?? candidate.participants ?? candidate.states ?? [];
  return nodes.filter((node) => node.icon !== "none").map((node) => node.id);
}

/** Checks a diagram's icon mapping against its candidate; returns problems as text. */
export function mappingProblems(mapping, candidate) {
  const ids = new Set(nodeIds(candidate));
  const problems = [];
  for (const [id, name] of Object.entries(mapping)) {
    if (!ids.has(id)) problems.push(`icons.json names node "${id}", which the diagram does not have`);
    if (!ICONS[name]) problems.push(`icons.json gives node "${id}" the unknown icon "${name}"`);
  }
  for (const id of ids) if (!(id in mapping)) problems.push(`node "${id}" has no icon in icons.json`);
  return problems;
}

/** What the published files depend on: the mapping, the shapes it uses and how they are placed. */
export function mappingKey(mapping) {
  const names = [...new Set(Object.values(mapping))].sort();
  return JSON.stringify({
    mapping,
    shapes: names.map((name) => [name, ICONS[name]]),
    placement: [ARCHIFY_INSET, ARCHIFY_SCALE, SITE_INSET, SITE_SCALE, OPACITY],
  });
}

/** Swaps the corner symbol of every mapped node in a delivered Archify page. */
export function applyDiagramIcons(html, mapping) {
  for (const [id, name] of Object.entries(mapping)) {
    const start = html.indexOf(`<g id="node-${id}" `);
    if (start < 0) throw new Error(`node "${id}" is not in the delivered diagram`);
    const next = html.indexOf('<g id="node-', start + 1);
    const sigil = html.indexOf('<g aria-hidden="true" data-semantic-sigil="', start);
    if (sigil < 0 || (next >= 0 && sigil > next)) throw new Error(`node "${id}" has no corner symbol`);
    const end = html.indexOf("</g>", sigil);
    const open = html.slice(sigil, html.indexOf(">", sigil) + 1);
    const transform = /transform="translate\(([-\d.]+) ([-\d.]+)\) scale\(([\d.]+)\)"/.exec(open);
    if (!transform) throw new Error(`node "${id}": unexpected corner symbol ${open}`);
    let [x, y, scale] = transform.slice(1).map(Number);
    if (Math.abs(scale - ARCHIFY_SCALE) < 1e-6) {
      x += SITE_INSET - ARCHIFY_INSET;
      y += SITE_INSET - ARCHIFY_INSET;
      scale = SITE_SCALE;
    }
    const tag = open
      .replace(/ transform="[^"]*"/, ` transform="translate(${+x.toFixed(2)} ${+y.toFixed(2)}) scale(${scale})" style="opacity: ${OPACITY}"`)
      .replace("<g aria-hidden", `<g data-site-icon="${attr(name)}" aria-hidden`);
    html = `${html.slice(0, sigil)}${tag}${iconMarkup(name)}</g>${html.slice(end + "</g>".length)}`;
  }
  return html;
}
