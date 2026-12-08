---
description: "Use when creating or editing MDX blog posts in content/blog/. Covers frontmatter format, bilingual requirements, and MDX component usage."
applyTo: "content/blog/**/*.mdx"
---
# Blog Post Guidelines

## Frontmatter (required)

```yaml
---
title: "Post Title"
date: "YYYY-MM-DD"
description: "Short description for SEO and blog list"
tags: ["Tag1", "Tag2"]
---
```

All four fields are required.

## Bilingual

Every post must exist in both `content/blog/ja/` and `content/blog/en/` with the **same filename** (slug).

## MDX Components

Custom components available in blog posts are registered in `src/app/[locale]/blog/[slug]/page.tsx` via `mdxComponents`. The `pre` element is overridden by `CodeBlock`, which delegates to `CopyCodeBlock` (copy button) or `Mermaid` (diagram rendering) based on the language.

Markdown tables are wrapped by `ProseTable` (`src/components/ProseTable.tsx`): a table wider than the article column breaks out of it, centered, up to 1040px on wide screens and otherwise scrolls inside its own box, which becomes a keyboard-focusable region named after the header row while it overflows. Write plain Markdown tables. To give a table a more specific accessible name, wrap it in `<div className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-accent" role="region" aria-label="…" tabIndex="0">` with blank lines around the table, as in `algebraic-data-types-in-practice`; the wrapper then takes over and `ProseTable` steps aside.

### Interactive Components

Step-based interactive visualizations can be embedded via components in `src/components/interactive/`. See `.github/instructions/interactive-articles.instructions.md` for the full workflow. Available components:

- `InteractiveDemo` — styled container that breaks out of prose
- `GoRoutineVisualizer` — Go scheduler G/M/P step-through demo

To add a new interactive component, create it in `src/components/interactive/`, export from `index.ts`, and register in `getMdxComponents()`.

### Explainer Videos

`<ArticleVideo slug="<slug>" />` embeds the narrated explainer video rendered by the Remotion project in `video/` (see `video/README.md`). Place it after the article's introduction in both `ja/` and `en/`. The component reads `src/data/article-videos.json` and renders nothing until the video has been rendered.

### Archify Diagrams

`<ArchifyDiagram slug="<slug>" name="<name>" />` embeds a figure drawn with Archify from `diagrams/<slug>/<name>.{ja,en}.json`. Build it with `node scripts/build-diagrams.mjs <slug>` and review it with `node scripts/preview-diagrams.mjs <slug>` before using it; see `diagrams/README.md`. Use the same diagrams in the same order in `ja/` and `en/`, each on its own line with blank lines around it. The component throws when the diagram is not built.

## Code Blocks

Use fenced code blocks with a language identifier for syntax highlighting:

````md
```typescript
const x = 1;
```
````

rehype-pretty-code (Shiki) handles highlighting at build time.

## Mermaid Diagrams

Prefer `<ArchifyDiagram>` (above) for architecture, sequence, workflow, state, and data-flow figures. Mermaid remains available for other chart types, timelines dated only by year or month, and quick sketches.

Use a fenced code block with `mermaid` language to render diagrams:

````md
```mermaid
graph TD;
  A-->B;
  A-->C;
  B-->D;
```
````

Mermaid blocks are detected by `CodeBlock` (the `pre` override) and rendered client-side via `Mermaid.tsx`. The mermaid library is dynamically imported and re-renders when the theme toggles (dark/light). No imports or custom component tags needed.
