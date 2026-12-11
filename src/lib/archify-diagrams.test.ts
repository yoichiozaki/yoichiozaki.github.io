import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(__dirname, "..", "..");
const locales = ["ja", "en"] as const;
const TAG = /<ArchifyDiagram\s+([^>]*?)\/>/g;
const ATTR = /(\w+)="([^"]*)"/g;

type Entry = { title: string; type: string; width: number; height: number; hash: string };

function usages(locale: string) {
  const dir = resolve(root, "content", "blog", locale);
  return readdirSync(dir)
    .filter((file) => file.endsWith(".mdx"))
    .map((file) => {
      const source = readFileSync(resolve(dir, file), "utf8");
      const tags = Array.from(source.matchAll(TAG), (m) => Object.fromEntries(Array.from(m[1].matchAll(ATTR), (a) => [a[1], a[2]])));
      return { post: file.replace(/\.mdx$/, ""), tags };
    })
    .filter((u) => u.tags.length > 0);
}

function manifest(slug: string): Record<string, Partial<Record<string, Entry>>> {
  const file = resolve(root, "src", "data", "archify-diagrams", `${slug}.json`);
  return existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
}

const published = (slug: string, name: string, locale: string, kind: "embed" | "viewer") =>
  resolve(root, "public", "diagrams", slug, `${name}.${locale}${kind === "embed" ? ".embed" : ""}.html`);

describe("Archify diagrams in blog posts", () => {
  it("resolves every <ArchifyDiagram> to a built diagram in the post's language", () => {
    for (const locale of locales) {
      for (const { post, tags } of usages(locale)) {
        for (const { slug, name } of tags) {
          const where = `${locale}/${post}.mdx → ${slug}/${name}`;
          expect(slug && name, `${where}: slug and name are required`).toBeTruthy();
          expect(manifest(slug)[name]?.[locale], `${where}: not built`).toBeDefined();
          expect(existsSync(published(slug, name, locale, "embed")), `${where}: embed missing`).toBe(true);
          expect(existsSync(published(slug, name, locale, "viewer")), `${where}: viewer missing`).toBe(true);
        }
      }
    }
  });

  it("uses the same diagrams in the same order in both languages", () => {
    const [ja, en] = locales.map((locale) =>
      Object.fromEntries(usages(locale).map((u) => [u.post, u.tags.map((t) => `${t.slug}/${t.name}`)])),
    );
    expect(en).toEqual(ja);
  });

  it("publishes exactly what the metadata describes", () => {
    const sourceDir = resolve(root, "diagrams");
    for (const slug of readdirSync(sourceDir).filter((d) => d !== "locales" && !d.includes("."))) {
      for (const file of readdirSync(resolve(sourceDir, slug)).filter((f) => f !== "icons.json")) {
        const [, name, locale] = /^(.+)\.(ja|en)\.json$/.exec(file) ?? [];
        expect(manifest(slug)[name]?.[locale], `diagrams/${slug}/${file}: not built`).toBeDefined();
      }
    }
    const dir = resolve(root, "src", "data", "archify-diagrams");
    const slugs = existsSync(dir) ? readdirSync(dir).map((f) => f.replace(/\.json$/, "")) : [];
    for (const slug of slugs) {
      for (const [name, byLocale] of Object.entries(manifest(slug))) {
        for (const [locale, entry] of Object.entries(byLocale)) {
          const embed = readFileSync(published(slug, name, locale, "embed"));
          const viewer = readFileSync(published(slug, name, locale, "viewer"));
          const hash = createHash("sha256").update(embed).update(viewer).digest("hex").slice(0, 10);
          expect(hash, `${slug}/${name}.${locale}: rebuild with node scripts/build-diagrams.mjs ${slug}`).toBe(entry?.hash);
          expect(existsSync(resolve(root, "diagrams", slug, `${name}.${locale}.json`)), `${slug}/${name}.${locale}: source missing`).toBe(true);
          for (const html of [embed, viewer]) {
            for (const asset of html.toString("utf8").matchAll(/\.\.\/_archify\/([\w.-]+)/g)) {
              expect(existsSync(resolve(root, "public", "diagrams", "_archify", asset[1])), asset[1]).toBe(true);
            }
          }
        }
      }
    }
  });

  it("gives every box the icon diagrams/<slug>/icons.json names, in both languages", () => {
    const icons = JSON.parse(readFileSync(resolve(root, "src", "data", "diagram-icons.json"), "utf8")).icons;
    const sourceDir = resolve(root, "diagrams");
    for (const slug of readdirSync(sourceDir).filter((d) => existsSync(resolve(sourceDir, d, "icons.json")))) {
      const mapping: Record<string, Record<string, string>> = JSON.parse(readFileSync(resolve(sourceDir, slug, "icons.json"), "utf8"));
      for (const [name, nodes] of Object.entries(mapping)) {
        for (const locale of locales) {
          const where = `${slug}/${name}.${locale}`;
          const doc = JSON.parse(readFileSync(resolve(sourceDir, slug, `${name}.${locale}.json`), "utf8"));
          const ids = (doc.components ?? doc.nodes ?? doc.participants ?? doc.states ?? [])
            .filter((n: { icon?: string }) => n.icon !== "none")
            .map((n: { id: string }) => n.id);
          expect(Object.keys(nodes).sort(), `${where}: icons.json must name every node`).toEqual([...ids].sort());
          const html = readFileSync(published(slug, name, locale, "embed"), "utf8");
          for (const [id, icon] of Object.entries(nodes)) {
            expect(icons[icon], `${where}: unknown icon "${icon}"`).toBeDefined();
            const start = html.indexOf(`<g id="node-${id}" `);
            const next = html.indexOf('<g id="node-', start + 1);
            const node = html.slice(start, next < 0 ? undefined : next);
            expect(node, `${where}: ${id} should show ${icon}; rebuild with node scripts/build-diagrams.mjs ${slug}`).toContain(
              `data-site-icon="${icon}"`,
            );
          }
        }
      }
    }
  });
});
