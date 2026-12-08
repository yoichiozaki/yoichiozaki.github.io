"use client";

import { type ComponentProps, useEffect, useRef, useState } from "react";

type Labels = { label: string; separator: string };

const MAX_HEADERS_LENGTH = 60;

/** Fills `label` ("表：{headers}") with the header cells, cut at a cell boundary when they run long. */
export function tableLabel(headers: string[], { label, separator }: Labels): string {
  const kept: string[] = [];
  for (const header of headers.filter(Boolean)) {
    if (kept.length > 0 && [...kept, header].join(separator).length > MAX_HEADERS_LENGTH) {
      return label.replace("{headers}", `${kept.join(separator)}…`);
    }
    kept.push(header);
  }
  return label.replace("{headers}", kept.join(separator));
}

/**
 * Box around a Markdown table. globals.css (`.prose-table`) lets a wide table break out of the
 * column on wide screens and scroll inside the box instead of widening the page. While the table
 * overflows, the box becomes a labelled region in the tab order so keyboard users can scroll it.
 * Inside an authored scroll region (role="region"), the box steps aside and does nothing.
 */
export function ProseTableFrame({ labels, ...props }: ComponentProps<"table"> & { labels: Labels }) {
  const box = useRef<HTMLDivElement>(null);
  const [region, setRegion] = useState<string | null>(null);
  const { label, separator } = labels;

  useEffect(() => {
    const element = box.current;
    const table = element?.querySelector("table");
    if (!element || !table || element.parentElement?.closest('[role="region"]')) return;
    const headers = Array.from(table.rows[0]?.cells ?? [], (cell) => cell.textContent?.trim() ?? "");
    const name = tableLabel(headers, { label, separator });
    const update = () => setRegion(element.scrollWidth > element.clientWidth + 1 ? name : null);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    observer.observe(table);
    return () => observer.disconnect();
  }, [label, separator]);

  return (
    <div ref={box} className="prose-table" {...(region ? { role: "region", "aria-label": region, tabIndex: 0 } : {})}>
      <table {...props} />
    </div>
  );
}
