"use client";

import { useState } from "react";
import { DiagramIcon, type DiagramIconName } from "./DiagramIcon";

export type ViewerEntry =
  | { kind: "folder"; name: string; depth: number }
  | {
      kind: "file";
      path: string;
      name: string;
      depth: number;
      meta: string;
      note: string | null;
      content: string;
      /** What the file is, as an icon from the article's figures (default: a plain file). */
      icon?: DiagramIconName;
    };

export type FileViewerLabels = { caption: string; files: string; lines: string };

/** A small file browser: the tree on one side, the selected file's text with line numbers on the other. */
export function AgentOptimizerFileViewer({
  entries,
  initial,
  labels,
}: {
  entries: ViewerEntry[];
  initial: string;
  labels: FileViewerLabels;
}) {
  const files = entries.filter((entry): entry is Extract<ViewerEntry, { kind: "file" }> => entry.kind === "file");
  const [selected, setSelected] = useState(initial);
  const file = files.find((entry) => entry.path === selected) ?? files[0];
  const lines = file.content.replace(/\n$/, "").split("\n");

  return (
    <figure className="not-prose my-8">
      <div className="overflow-hidden rounded-xl border border-border bg-background sm:grid sm:grid-cols-[15.5rem_minmax(0,1fr)]">
        <div role="group" aria-label={labels.files} className="border-b border-border px-2 py-2 sm:border-b-0 sm:border-r">
          <ul className="space-y-0.5">
            {entries.map((entry) =>
              entry.kind === "folder" ? (
                <li
                  key={`folder-${entry.name}-${entry.depth}`}
                  className="flex items-center gap-1.5 px-2 py-1 font-mono text-xs text-muted-foreground"
                  style={{ paddingLeft: `${0.5 + entry.depth * 0.9}rem` }}
                >
                  <DiagramIcon name="folder" className="h-3.5 w-3.5" />
                  {entry.name}
                </li>
              ) : (
                <li key={entry.path}>
                  <button
                    type="button"
                    onClick={() => setSelected(entry.path)}
                    aria-pressed={entry.path === file.path}
                    className={`w-full rounded-md py-1 pr-2 text-left transition-colors ${
                      entry.path === file.path ? "bg-muted" : "hover:bg-muted/60"
                    }`}
                    style={{ paddingLeft: `${0.5 + entry.depth * 0.9}rem` }}
                  >
                    <span
                      className={`flex items-center gap-1.5 font-mono text-[12.5px] ${entry.path === file.path ? "font-semibold text-foreground" : "text-foreground"}`}
                    >
                      <DiagramIcon name={entry.icon ?? "file"} className="h-3.5 w-3.5" />
                      {entry.name}
                    </span>
                    <span className="block text-[11px] leading-snug text-muted-foreground">{entry.meta}</span>
                  </button>
                </li>
              ),
            )}
          </ul>
        </div>
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-3 border-b border-border px-3 py-2">
            <span className="flex min-w-0 items-center gap-1.5 font-mono text-xs font-semibold">
              <DiagramIcon name={file.icon ?? "file"} className="h-3.5 w-3.5" />
              <span className="truncate">{file.path}</span>
            </span>
            <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">
              {lines.length} {labels.lines}
            </span>
          </div>
          <div
            tabIndex={0}
            aria-label={file.path}
            className="max-h-[24rem] overflow-auto py-2 font-mono text-[12.5px] leading-[1.7] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
          >
            {lines.map((line, index) => (
              <div key={index} className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-2 pr-3">
                <span aria-hidden className="select-none text-right tabular-nums text-muted-foreground/70">
                  {index + 1}
                </span>
                <span className="whitespace-pre-wrap break-words">{line || " "}</span>
              </div>
            ))}
          </div>
          {file.note && <p className="border-t border-border px-3 py-2 text-xs leading-relaxed text-muted-foreground">{file.note}</p>}
        </div>
      </div>
      <figcaption className="mt-2 px-1 text-sm text-muted-foreground">{labels.caption}</figcaption>
    </figure>
  );
}
