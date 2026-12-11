---
description: "Use when creating or editing Archify diagram sources in diagrams/ (figures embedded with <ArchifyDiagram>). Covers the build and review commands, sizing for the article column, and language/legend rules."
applyTo: "diagrams/**"
---
# Archify Diagram Guidelines

Full guide: `diagrams/README.md`. Read the archify skill (`~/.agents/skills/archify/SKILL.md`, `references/authoring-defaults.md`, and the schema/example for the type) before writing a source.

- One source per language: `diagrams/<slug>/<name>.ja.json` and `.en.json`, same IDs and structure. `ja` text is Japanese except code identifiers and product/protocol names.
- Leave `meta.output`, `meta.locale`, `meta.translations`, `meta.visual_preset`, and `meta.quality_profile` out; `scripts/build-diagrams.mjs` sets them.
- Build with `node scripts/build-diagrams.mjs <slug> [name]`, then look at `node scripts/preview-diagrams.mjs <slug> [name]` output before embedding. Passing the automated gates is not enough.
- If the build stops because Archify draws Japanese labels with ー, ・ or full-width signs smaller than others, run `node scripts/japanese-labels.mjs` (needed again after every Archify update).
- Keep the `viewBox` width at about 700px or less (the article column is 720px; wider figures break out up to 1040px and shrink beyond that).
- Rename legend entries to what each color means in the figure (`meta.legend.entries.<type>.label`) or hide the legend; the defaults are generic, and workflow defaults are agent-centric.
- To show what each box is, give every node an icon in `diagrams/<slug>/icons.json` (names from `src/data/diagram-icons.json`; see "Node icons" in `diagrams/README.md`). Update it when you add, remove or rename a node.
- Never edit the generated `public/diagrams/**` or `src/data/archify-diagrams/**` by hand.
