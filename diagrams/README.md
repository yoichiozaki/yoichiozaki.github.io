# Archify diagrams

Figures in blog posts drawn with [Archify](https://github.com/tt-a1i/archify) (Apache-2.0). Each figure is a typed JSON source that Archify validates, lays out, and renders; the post shows a script-free embed of the result and opens Archify's interactive viewer (focus, path tracing, search, PNG/SVG export) in a modal.

## Setup

- Install the archify skill at user level (it lands in `~/.agents/skills/archify`), patch it for Japanese labels (see "Japanese labels" below), then check it:

  ```sh
  npx -y skills@latest add https://archify.si --skill archify --agent github-copilot --global --copy --yes
  node scripts/japanese-labels.mjs
  node ~/.agents/skills/archify/bin/archify.mjs doctor
  ```

  Set `ARCHIFY_HOME` when the skill lives elsewhere; `scripts/japanese-labels.mjs` patches the same installation. To update Archify, rerun the first two commands, then rebuild every diagram (`node scripts/build-diagrams.mjs`) so that all figures share one runtime. If the build warns `i18n/translation-coverage`, the new version added viewer strings: add them to `diagrams/locales/ja.json`.

  The shared runtime files are named after a hash of Archify's stylesheet and script. The build rewrites the font stacks (see "Japanese fonts" below), so a copy whose only local edits add Japanese fonts builds the same files as the release. The label patch and the longer browser-check timeouts (step 2 below) change neither file. Any local edit to the stylesheet or the script moves every rebuilt figure to a new runtime: unpack the release zip (`sourceUrl` in `~/.agents/.skill-lock.json`) somewhere else and point `ARCHIFY_HOME` at it.
- Chrome or Edge: Archify's browser check and `scripts/preview-diagrams.mjs` drive it headlessly (`CHROME_PATH` overrides the lookup for the preview).

## Files

| Path | Contents |
| --- | --- |
| `diagrams/<slug>/<name>.<ja\|en>.json` | Sources (Archify JSON-IR). Every diagram needs both languages. |
| `diagrams/<slug>/icons.json` | Optional. The icon in the top-left corner of each box (see "Node icons" below). |
| `diagrams/locales/ja.json` | Japanese viewer UI catalog, injected as `meta.translations` (Archify 3.3's `examples/locales/ja.json` plus the 52 keys it lacked, translated for this site). Since 3.4, Archify ships its own Japanese catalog (`locales/ja.json`) and uses it for keys this file lacks, such as the direct-editing and Excalidraw-export strings added in 3.4. |
| `public/diagrams/<slug>/<name>.<locale>.embed.html` | Generated. Script-free figure shown in the article. |
| `public/diagrams/<slug>/<name>.<locale>.html` | Generated. Full interactive viewer. |
| `public/diagrams/_archify/` | Generated. Shared fonts/CSS/JS (content-hashed) and Archify's license notices. |
| `src/data/archify-diagrams/<slug>.json` | Generated. Title, type, viewBox size, and hash read by `<ArchifyDiagram>`, and the key of the inputs each diagram was built from. |

Commit the generated files (GitHub Actions does not run Archify) and never edit them by hand.

## Workflow

1. Write `diagrams/<slug>/<name>.ja.json` and `.en.json`. Omit `meta.output`, `meta.locale`, `meta.translations`, `meta.visual_preset`, and `meta.quality_profile`: the build fills them in (site defaults: `editorial` preset, `showcase` quality).
2. Build: `node scripts/build-diagrams.mjs <slug> [name]`. Every diagram goes through `archify finalize` (schema validation, delivery, strict artifact check, real-browser check) before it is published. A diagram whose inputs have not changed since its last build is skipped: the metadata records a key of its inputs (the source as prepared for Archify, the Archify version, the Japanese label and font fixes, and `OUTPUT_FORMAT` in the script, which you bump when a change to the script alters the published files), and the build skips the diagram when the key matches and its published files are untouched. Editing only the Japanese source of a figure therefore rebuilds only the Japanese figure. `--force` rebuilds the matching diagrams anyway. The browser check takes most of the time: about 20 seconds per diagram on an idle machine, two minutes or more while other heavy work runs. A failure prints Archify's diagnostics; fix the source and rerun. Under heavy load the browser check can also fail with `viewer/temp-cleanup-incomplete` ("Chrome did not exit") or `viewer/browser-check-runtime` (a DevTools timeout). These come from a slow machine, not from the diagram: the build retries both up to three times (the second only when Chrome missed a DevTools deadline); rebuild the slug if one remains. Archify gives Chrome 15 seconds per DevTools step and 1.5 seconds per shutdown step, and launching Chrome hundreds of times in a row (rebuilding everything) can keep endpoint protection busy enough that a killed Chrome takes 5–15 seconds to exit. When rebuilding everything, build one slug at a time, delete leftover `archify-visual-check-profile-*` folders in the temp directory between slugs, and keep `--jobs` at 3 or less. The rebuild for Archify 3.3.5 only got through with those timeouts raised (to 60 seconds per DevTools step and 30 seconds per shutdown step) in a separate copy of Archify used through `ARCHIFY_HOME`; the timeouts only decide whether the check finishes and do not change the published files. Later builds of a single slug needed more on the same machine: with 30 seconds per shutdown step, most attempts still ended in `viewer/temp-cleanup-incomplete` and a diagram took about ten minutes of retries, while 150 seconds per DevTools step and 120 seconds per shutdown step brought each diagram down to about 30 seconds. The rebuild for Archify 3.4.0 (420 diagrams, `node scripts/build-diagrams.mjs` without arguments) finished in 14 minutes with the release's own timeouts, without a single retry.
3. Look at it: `node scripts/preview-diagrams.mjs <slug> [name]` writes PNGs of the article figure (light and dark, at its desktop width) to `.archify-build/preview/<slug>/`. The automated checks do not catch everything (for example a sequence segment title hidden behind a message label), so review every figure.
4. Embed it in both `content/blog/ja/<slug>.mdx` and `content/blog/en/<slug>.mdx`, on its own line with blank lines around it:

   ```mdx
   <ArchifyDiagram slug="model-context-protocol" name="host-client-server" />
   ```

5. `npm test` runs `src/lib/archify-diagrams.test.ts`, which checks that every tag resolves to a built diagram in the post's language, that both languages use the same diagrams in the same order, and that the published files match the metadata.

`node scripts/build-diagrams.mjs` without arguments builds every diagram whose inputs changed (`--force` rebuilds them all) and prunes outputs whose sources are gone.

When it publishes a diagram, the build also adjusts two things in Archify's output:

- **Japanese fonts.** Archify falls back to Chinese fonts (`PingFang SC`, `Microsoft YaHei`, …) for CJK text, which draws Japanese kanji with Chinese glyph shapes; on Windows, its stacks alone draw Japanese with Microsoft YaHei. The build (`scripts/japanese-fonts.mjs`) puts Japanese system fonts (Hiragino Sans, Yu Gothic UI, Yu Gothic, Meiryo, Noto Sans CJK JP; Hiragino Mincho, Yu Mincho for serif titles) right before the first Chinese font in every font stack that names one, so figures use the same Japanese fonts as the article text. It first drops the Japanese fonts a stack already lists, so an Archify copy patched to list Japanese fonts publishes the same files as the release. It fails if a Chinese font is still listed ahead of every Japanese one, which means a new Archify version changed its stylesheet. The swap happens after Archify's browser check, which is still valid because the Japanese fonts draw kana and kanji no wider than the Chinese ones.
- **No update banner.** Finalize runs with `--no-update-notice`, so Archify's "new version available" banner never reaches published pages. The build log still reports an available update.
- **Node icons.** When `diagrams/<slug>/icons.json` lists a diagram, the build replaces the small symbol Archify draws in the top-left corner of each of its boxes with the site's icon for what the box is (see "Node icons" below).

Before it builds anything, the build checks one more thing in Archify itself:

- **Japanese labels.** Archify draws an architecture label or sublabel above its default size only when every character is on a list of glyphs whose width it can estimate. The list stops katakana at U+30FA, so a label with ー, ・, 々, 〜, or full-width brackets and signs keeps the default size: an 11px node label next to 14px ones, or an 8px relationship label. `node scripts/japanese-labels.mjs` widens that range in Archify's renderer to the rest of the katakana block, the hiragana iteration marks, the CJK symbols, and the full-width forms. Archify's width estimate already counts all of these as full width, so the labels still fit, and the browser check confirms it. The build stops with a message when the installation lacks the patch, as it does after every Archify update.

## Node icons

Archify's own corner symbols are generic (`<>` for a backend, a cloud, a database cylinder) and come from a fixed list of 22, which has nothing for a model, a file, a configuration or a dataset. To show what each box is, list an icon for every node in `diagrams/<slug>/icons.json`:

```json
{
  "question-map": { "agent": "agent", "reflector": "reflector", "holdout": "dataset" }
}
```

- Keys are diagram names, then node IDs; the ja and en sources share the IDs, so one entry covers both. A listed diagram must name every node (the build and `src/lib/archify-diagrams.test.ts` fail otherwise). Diagrams that are not listed keep Archify's symbols.
- The icons are the line icons in `src/data/diagram-icons.json` (16-unit grid, stroked with the box's color); React figures draw the same shapes with `src/components/DiagramIcon.tsx`, so a post can use one vocabulary across Archify and React figures. Give a post a legend of the icons it uses (`agent-optimizer-anatomy` has `AgentOptimizerIconLegend`).
- `scripts/diagram-icons.mjs` swaps the symbol after Archify's checks, in the published embed and viewer. A default-sized symbol (11px at a 6px inset) becomes a 14px icon at a 4px inset, which stays inside the 19px corner Archify keeps clear of labels; a symbol Archify shrank for a short box keeps its size. The mapping, the shapes it uses, and that placement are part of a diagram's input key, so changing any of them rebuilds the diagrams that use them.

## Sizing

The article column is 720px wide, and the embed adds 8px of padding on each side.

- A figure up to 704px wide (`viewBox` width) fits the column; narrow ones are scaled up to 1.25×.
- Wider figures break out of the column on wide screens, up to 1040px. Beyond that they shrink, and so does the text.
- Archify's text is small: node labels are 11–14px, sublabels 9–10.5px (7px in workflows), relationship labels 8–11px. Aim for a width of about 700px or less, prefer vertical layouts, keep labels short, and leave the details to the prose.

## Authoring notes

Read the archify skill first (`~/.agents/skills/archify/SKILL.md`, then `references/authoring-defaults.md` and the schema and example for the type). Notes from this blog:

- **Choosing a type.** Components and boundaries → `architecture`; steps, decisions, and loops → `workflow`; calls and replies over time → `sequence`; pipelines → `dataflow`; states → `lifecycle`; tables → `erd`; types → `class`; containment → `tree`. Keep Mermaid for chart types Archify does not draw (pie, gantt, quadrant, xychart, mindmap, gitGraph, journey), for timelines dated only by year or month (Archify's `timeline` is for timestamped events: it labels each card `MM-DD HH:MM` and never shows the year), and for figures too small to gain anything.
- **Language.** Write the `ja` source entirely in Japanese, keeping code identifiers, protocol names, and product names as they are, and the `en` source in English. Use the same IDs and structure in both.
- **Legend.** The default legend names node types generically (`フロントエンド`, `バックエンド`, …); workflow defaults are agent-centric (`エージェントロジック`, `ツール実行`, …). Rename each entry to what its color means in the figure with `meta.legend.entries.<type>.label`, or set `meta.legend.mode` to `"hidden"` when color adds nothing to the labels. A hidden legend still reserves its strip at the bottom, so a short meaningful legend can look better than an empty band.
- **Arrows.** Archify draws one-way relationships only, and only between nodes: a boundary (group) cannot be an endpoint. Turn a two-way Mermaid arrow into two labeled relationships (for example a request and its events) or into the one direction the text describes; show a group-to-group flow by connecting representative nodes, or let placement and the boundary label carry it.
- **Sequence.** Leave `meta.viewBox` out: Archify uses 560px for two or three participants and 920px for four or more, and a fixed viewBox has to be at least about 1.55 times as wide as it is tall to pass its viewport check. Put the first message of a segment at least 30px below the segment's `from`, and the last message of the previous segment at least 40px above it: closer than that, the segment title slides under the participant headers or disappears without a diagnostic. Space messages about 28px apart; the schema rejects a message `y` below 160. Self-messages are not supported: describe the step in a `note` on a neighboring message, but keep anything the reader must see in a message, because notes render at about 7px. Mermaid `loop`/`alt`/`opt`/`par` blocks become labeled segments. Keep an English segment title under about 50 characters: Archify reserves 5.2px per character for it but draws it at about 5.4px, and since 3.3.5 a title that spills its mask by more than 2px fails `viewer/primary-label-collision` (Japanese titles, counted as two units per character, have room to spare). A sequence with many participants (eight or more) gets too wide; a vertical call chain in `architecture`, with dashed return arrows, reads better. Use `emphasis` for the main call, `return` for replies, `dashed` for asynchronous messages, and `security` for authentication or approval.
- **Architecture.** Place nodes with `pos`/`size` (about 150×56), main path top to bottom or left to right. With the left-most box at about x=20, the canvas comes out about 40px wider than the right edge of the right-most box or boundary (including its `pad`), so keep that edge at about 664px for a figure that fits the column; a route pinned to the outer side of a box (`fromSide`/`toSide` `"right"`) adds about another 20px. A title that nearly fills its box (17 characters in a 130px box, for example) runs into the type icon in the top-left corner and, since Archify 3.3.5, fails `viewer/primary-label-collision`; widen the box around the same center or shorten the title. A boundary is the padded box around its members, so keep every non-member outside it. Its bottom edge always sits about 20px below its lowest member, whatever `pad` says, so nested boundaries that share their lowest box share a bottom line. For nested boundaries, give the outer one a larger `pad` (about 48) and leave room at the top left so both labels show.
- **Lifecycle.** The renderer places states itself, and a state machine with many states or long transition labels easily comes out wider than 1024px. Shorten the labels, draw it as `architecture` with the `start`/`waiting`/`stop` icons, or keep Mermaid.
- **Workflow.** Use schema version 2: lanes are rows (an actor or a stage), columns go from 0 to 5, `mainPath` lists the happy path, and the `decision`, `success`, and `failure` icons mark branches and outcomes. A workflow that uses all six columns is at least about 790px wide and breaks out of the column. Since Archify 3.4, a node draws its icon to the left of the label and grows to fit both, and the columns widen with their nodes, so six-column workflows on this site range from 786px to 1237px, and English versions come out wider than Japanese ones; past 1040px the figure shrinks in the article (see "Sizing"). Since Archify 3.3, the canvas shrinks to the columns in use when no route needs the space to their right: a workflow in columns 0–4 came out 670px wide. Node labels do not wrap; keep them short.
