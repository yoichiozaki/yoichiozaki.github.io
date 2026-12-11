"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { DiagramIcon, type DiagramIconName } from "./DiagramIcon";

export type ComponentKey = "instructions" | "skill:foreign-currency" | "skill:per-person-check" | "tools";
export type EvolutionTool = { name: string; description: string; parameters: { name: string; description: string }[] };
export type EvolutionDoc = { text: string } | { tools: EvolutionTool[] };
export type EvolutionMark = { text: string; kind: "value" | "rule"; label: string };
export type EvolutionFile = { key: ComponentKey; path: string; chars: number; origin: string; changed: boolean };
export type EvolutionStep = {
  id: string;
  heading: string;
  title: string;
  paragraphs: string[];
  context: string;
  files: EvolutionFile[];
  /** Document shown for each file at this step. */
  docs: Record<ComponentKey, string>;
  /** File shown first: the one rewritten in this round. */
  focus: ComponentKey;
  /** The parent's version of the focus file, replaced as the reader scrolls. */
  before: { docId: string; chars: number } | null;
  stats: string[];
  verdict: { accepted: boolean; label: string } | null;
};
export type EvolutionChip = { step: number; text: string; label: string; component: ComponentKey | null; accepted: boolean };
export type EvolutionLabels = {
  caption: string;
  hint: string;
  unit: string;
  jump: string;
  files: string;
  changed: string;
  pane: { before: string; after: string };
  legendValue: string;
  legendRule: string;
  legendAccepted: string;
  note: string | null;
};
export type EvolutionViewProps = {
  lang: "ja" | "en";
  steps: EvolutionStep[];
  docs: Record<string, EvolutionDoc>;
  marks: Record<string, EvolutionMark[]>;
  chips: EvolutionChip[];
  labels: EvolutionLabels;
  maxChars: number;
};

/* Same tones as the article's charts; one per rewritable component. */
const TONE: Record<ComponentKey, string> = {
  instructions: "bg-[#8eaed0] dark:bg-[#7f9fc2]",
  "skill:foreign-currency": "bg-[#97bfa3] dark:bg-[#86ad93]",
  "skill:per-person-check": "bg-[#d8bb83] dark:bg-[#c9aa6a]",
  tools: "bg-[#b9a6cf] dark:bg-[#a893c0]",
};
/* What each file is, with the icons the article's other figures use. */
const ICON: Record<ComponentKey, DiagramIconName> = {
  instructions: "instructions",
  "skill:foreign-currency": "skill",
  "skill:per-person-check": "skill",
  tools: "tool",
};
const VALUE =
  "whitespace-nowrap rounded-[3px] bg-accent/20 px-0.5 text-foreground underline decoration-accent decoration-2 underline-offset-2";
const RULE = "rounded-[3px] bg-red-500/15 px-0.5 text-foreground underline decoration-red-500 decoration-wavy underline-offset-4";
/* IDs, row names, and amounts that should not break at their hyphen or space. */
const KEEP = /((?:EXP|R|train|val)-\d[\d-]*|\d+\.\d{2} (?:USD|EUR)|(?:USD|EUR) \d+\.\d{2})/;

/* Where on the screen a step counts as reached: mid-screen beside the viewer, low under it on phones. */
const focusLine = (wide: boolean) => window.innerHeight * (wide ? 0.5 : 0.85);
const clamp = (value: number) => Math.min(1, Math.max(0, value));
const smoothstep = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function keepTogether(text: string): ReactNode {
  return text.split(KEEP).map((part, i) =>
    i % 2 === 1 ? (
      <span key={i} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      part
    ),
  );
}

function marked(text: string, marks: EvolutionMark[]): ReactNode {
  if (marks.length === 0) return text;
  const byText = new Map(marks.map((mark) => [mark.text, mark]));
  const pattern = new RegExp(
    [...byText.keys()].sort((a, b) => b.length - a.length).map(escape).join("|"),
    "g",
  );
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    const start = match.index ?? 0;
    if (start > last) parts.push(text.slice(last, start));
    const mark = byText.get(match[0]);
    parts.push(
      <mark key={start} title={mark?.label} data-kind={mark?.kind} className={mark?.kind === "rule" ? RULE : VALUE}>
        {match[0]}
      </mark>,
    );
    last = start + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

function DocView({ doc, marks }: { doc: EvolutionDoc; marks: EvolutionMark[] }) {
  if ("text" in doc) return <p className="whitespace-pre-wrap break-words">{marked(doc.text, marks)}</p>;
  return (
    <ul className="space-y-3">
      {doc.tools.map((tool) => (
        <li key={tool.name}>
          <p className="font-mono text-[11.5px] font-semibold">{tool.name}</p>
          <p className="mt-0.5 whitespace-pre-wrap break-words">{marked(tool.description, marks)}</p>
          {tool.parameters.length > 0 && (
            <ul className="mt-1 space-y-0.5 border-l-2 border-border pl-2">
              {tool.parameters.map((parameter) => (
                <li key={parameter.name} className="whitespace-pre-wrap break-words">
                  <span className="font-mono text-[11px] text-muted-foreground">{parameter.name}</span>{" "}
                  {marked(parameter.description, marks)}
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}

/**
 * Scroll-driven view of how a configuration changed: steps scroll past a sticky viewer,
 * and inside each round the rewritten text replaces the parent's as the reader scrolls on.
 */
export function AgentOptimizerEvolutionView({ lang, steps, docs, marks, chips, labels, maxChars }: EvolutionViewProps) {
  const rootRef = useRef<HTMLElement>(null);
  const stepRefs = useRef<(HTMLElement | null)[]>([]);
  const counterRef = useRef<HTMLSpanElement>(null);
  const paneRef = useRef<HTMLDivElement>(null);
  const live = useRef({ active: 0, picked: null as ComponentKey | null, progress: 1, reduced: false, pointed: -1 });
  const [active, setActive] = useState(0);
  const [picked, setPicked] = useState<ComponentKey | null>(null);
  const format = useMemo(() => new Intl.NumberFormat(lang === "ja" ? "ja-JP" : "en-US"), [lang]);

  /* Scroll progress drives CSS variables and the counter directly, without re-rendering the text. */
  const apply = useCallback(() => {
    const root = rootRef.current;
    if (!root) return;
    const { active: index, picked: chosen, progress, reduced } = live.current;
    const step = steps[index];
    const replacing = step.before !== null && (chosen ?? step.focus) === step.focus;
    const reveal = !replacing ? 1 : reduced ? (progress >= 0.3 ? 1 : 0) : smoothstep(0.18, 0.58, progress);
    root.style.setProperty("--reveal", reveal.toFixed(3));
    const verdict = !replacing || progress >= 0.62;
    root.dataset.verdict = verdict ? "on" : "off";
    if (replacing && step.before && counterRef.current) {
      const after = step.files.find((file) => file.key === step.focus)?.chars ?? step.before.chars;
      counterRef.current.textContent = format.format(Math.round(step.before.chars + (after - step.before.chars) * reveal));
    }
    /* Once the verdict is in, bring the first rule that contradicts the policy into view. */
    const pane = paneRef.current;
    if (replacing && verdict && live.current.pointed !== index && pane) {
      live.current.pointed = index;
      const rule = pane.querySelector<HTMLElement>("mark[data-kind=rule]");
      if (rule) pane.scrollTo({ top: Math.max(0, rule.offsetTop - 32), behavior: reduced ? "auto" : "smooth" });
    }
  }, [steps, format]);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const wide = window.matchMedia("(min-width: 1024px)");
    let frame = 0;
    const update = () => {
      frame = 0;
      live.current.reduced = motion.matches;
      const line = focusLine(wide.matches);
      let index = 0;
      stepRefs.current.forEach((element, i) => {
        if (element && element.getBoundingClientRect().top <= line) index = i;
      });
      const rect = stepRefs.current[index]?.getBoundingClientRect();
      live.current.progress = rect ? clamp((line - rect.top) / Math.max(1, rect.height)) : 1;
      if (index !== live.current.active) {
        live.current.active = index;
        live.current.picked = null;
        live.current.pointed = -1;
        setActive(index);
        setPicked(null);
        return; // the layout effect applies the progress once the new step has rendered
      }
      apply();
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    motion.addEventListener("change", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      motion.removeEventListener("change", schedule);
    };
  }, [apply]);

  useLayoutEffect(() => {
    if (paneRef.current) paneRef.current.scrollTop = 0;
    apply();
  }, [active, picked, apply]);

  const choose = (key: ComponentKey) => {
    const next = key === steps[active].focus ? null : key;
    live.current.picked = next;
    setPicked(next);
  };

  /* Land just past the point where the round's verdict appears. */
  const jump = (index: number) => {
    const element = stepRefs.current[index];
    if (!element) return;
    const rect = element.getBoundingClientRect();
    const top = window.scrollY + rect.top + rect.height * 0.7 - focusLine(window.matchMedia("(min-width: 1024px)").matches);
    window.scrollTo({ top, behavior: live.current.reduced ? "auto" : "smooth" });
  };

  const step = steps[active];
  const shownKey = picked ?? step.focus;
  const replacing = step.before !== null && shownKey === step.focus;
  const shown = step.files.find((file) => file.key === shownKey) ?? step.files[0];
  const docId = step.docs[shownKey];
  const beforeDoc = replacing && step.before ? docs[step.before.docId] : null;
  const scale = 100 / maxChars;

  return (
    <figure
      ref={rootRef}
      className="group not-prose relative left-1/2 my-12 -translate-x-1/2"
      style={{ width: "max(100%, min(1080px, calc(100vw - 2rem)))" }}
    >
      <figcaption className="mb-4 px-1 text-sm text-muted-foreground">
        <span className="block font-medium text-foreground">{labels.caption}</span>
        <span className="mt-0.5 block">{labels.hint}</span>
      </figcaption>
      <div className="lg:grid lg:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] lg:gap-8">
        <div className="sticky top-16 z-10 bg-background pb-2 pt-2 lg:order-2 lg:top-20 lg:self-start lg:bg-transparent lg:pb-0 lg:pt-0">
          <div className="flex h-[min(52svh,30rem)] flex-col overflow-hidden rounded-xl border border-border bg-background lg:h-[min(calc(100svh-6.5rem),46rem)]">
            <nav aria-label={labels.jump} className="flex shrink-0 gap-1 overflow-x-auto border-b border-border px-2 py-2 sm:gap-1.5 sm:px-2.5">
              {chips.map((chip) => {
                const reached = chip.step <= active;
                const current = chip.step === active;
                return (
                  <button
                    key={chip.step}
                    type="button"
                    onClick={() => jump(chip.step)}
                    title={chip.label}
                    aria-label={chip.label}
                    aria-current={current ? "step" : undefined}
                    className={`relative h-7 min-w-[1.625rem] shrink-0 rounded-md border px-1 font-mono text-xs tabular-nums transition-colors sm:min-w-7 sm:px-1.5 ${
                      current
                        ? "border-foreground text-foreground"
                        : reached
                          ? "border-border text-foreground hover:border-muted-foreground"
                          : "border-dashed border-border text-muted-foreground hover:border-muted-foreground"
                    }`}
                  >
                    {chip.text}
                    {chip.component && (
                      <span
                        aria-hidden
                        className={`absolute inset-x-1 bottom-0.5 h-[3px] rounded-full ${TONE[chip.component]} ${reached ? "" : "opacity-40"}`}
                      />
                    )}
                    {reached && chip.accepted && (
                      <span aria-hidden className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-accent ring-2 ring-background" />
                    )}
                  </button>
                );
              })}
            </nav>

            <div role="group" aria-label={labels.files} className="shrink-0 border-b border-border px-2.5 py-1.5">
              <p className="flex items-center gap-1 px-1.5 pb-0.5 text-[11px] text-muted-foreground">
                <DiagramIcon name="config" className="h-3 w-3" />
                {step.context}
              </p>
              <ul>
                {step.files.map((file) => {
                  const animated = replacing && file.key === step.focus && step.before;
                  const from = animated ? step.before!.chars : file.chars;
                  return (
                    <li key={file.key}>
                      <button
                        type="button"
                        onClick={() => choose(file.key)}
                        aria-pressed={file.key === shownKey}
                        className={`grid w-full grid-cols-[minmax(0,1fr)_3.5rem_2.75rem] items-center gap-2 rounded-md px-1.5 py-[3px] text-left text-xs transition-colors sm:grid-cols-[minmax(0,1fr)_minmax(2.5rem,6rem)_2.75rem] ${
                          file.key === shownKey ? "bg-muted" : "hover:bg-muted/60"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-1.5">
                          <span aria-hidden className={`h-2.5 w-2.5 shrink-0 rounded-[3px] ${TONE[file.key]}`} />
                          <DiagramIcon name={ICON[file.key]} className="-ml-0.5 h-3 w-3" />
                          <span className="truncate font-mono text-[11.5px]">{file.path}</span>
                          {file.changed ? (
                            <>
                              <span className="hidden shrink-0 rounded bg-accent px-1 text-[10px] font-medium leading-4 text-accent-foreground sm:inline">
                                {labels.changed}
                              </span>
                              <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-accent sm:hidden" />
                              <span className="sr-only sm:hidden">{labels.changed}</span>
                            </>
                          ) : (
                            <span className="hidden shrink-0 text-[10.5px] text-muted-foreground sm:inline">{file.origin}</span>
                          )}
                        </span>
                        <span className="relative h-2 overflow-hidden rounded-full bg-muted">
                          <span
                            className={`absolute inset-y-0 left-0 rounded-full ${TONE[file.key]}`}
                            style={{
                              width: animated
                                ? `max(2px, calc((${from} + (${file.chars} - ${from}) * var(--reveal, 1)) * ${scale}%))`
                                : `max(2px, ${file.chars * scale}%)`,
                            }}
                          />
                        </span>
                        <span className="text-right tabular-nums text-muted-foreground">{format.format(file.chars)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 px-3 pt-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold">
                <DiagramIcon name={ICON[shown.key]} className="h-3.5 w-3.5" />
                {shown.path}
              </span>
              <span className="text-xs tabular-nums text-muted-foreground">
                {replacing && step.before ? (
                  <>
                    {format.format(step.before.chars)} →{" "}
                    <span ref={counterRef} className="font-semibold text-foreground">
                      {format.format(shown.chars)}
                    </span>{" "}
                    {labels.unit}
                  </>
                ) : (
                  <>
                    {format.format(shown.chars)} {labels.unit}
                  </>
                )}
              </span>
              {step.verdict && (
                <span
                  className={`ml-auto inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold transition-[opacity,transform] duration-300 motion-reduce:transition-none group-data-[verdict=off]:translate-y-1 group-data-[verdict=off]:opacity-0 ${
                    step.verdict.accepted ? "bg-accent text-accent-foreground" : "border border-border text-muted-foreground"
                  }`}
                >
                  <DiagramIcon name={step.verdict.accepted ? "success" : "failure"} className="h-3 w-3" />
                  {step.verdict.label}
                </span>
              )}
            </div>
            {step.stats.length > 0 && (
              <p className="hidden shrink-0 px-3 pt-1 text-[11px] text-muted-foreground sm:block">{step.stats.join(" · ")}</p>
            )}

            <div className="relative mx-3 mb-2 mt-2 min-h-0 flex-1 overflow-hidden rounded-lg border border-border bg-background text-[12.5px] leading-[1.7] text-foreground">
              {beforeDoc && (
                <div
                  aria-hidden
                  className="absolute inset-0 overflow-hidden p-3 text-muted-foreground"
                  style={{ opacity: "calc(1 - var(--reveal, 1))" }}
                >
                  <DocView doc={beforeDoc} marks={[]} />
                </div>
              )}
              <div
                ref={paneRef}
                tabIndex={0}
                aria-label={`${labels.pane.before}${shown.path}${labels.pane.after}`}
                className="absolute inset-0 overflow-y-auto bg-background p-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
                style={replacing ? { clipPath: "inset(0 0 calc((1 - var(--reveal, 1)) * 100%) 0)" } : undefined}
              >
                <DocView doc={docs[docId]} marks={marks[docId] ?? []} />
              </div>
              {replacing && (
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 h-0.5 bg-accent"
                  style={{ top: "calc(var(--reveal, 1) * 100%)", opacity: "calc(min(var(--reveal, 1), 1 - var(--reveal, 1)) * 8)" }}
                />
              )}
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-0.5 border-t border-border px-3 py-1.5 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden className="h-2.5 w-4 rounded-[3px] bg-accent/30 ring-1 ring-accent" />
                <span className="inline-flex items-center gap-1">
                  <DiagramIcon name="example" className="h-3 w-3" />
                  {labels.legendValue}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden className="h-2.5 w-4 rounded-[3px] bg-red-500/20 ring-1 ring-red-500" />
                {labels.legendRule}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-accent" />
                <span className="inline-flex items-center gap-1">
                  <DiagramIcon name="success" className="h-3 w-3" />
                  {labels.legendAccepted}
                </span>
              </span>
              {labels.note && <span className="hidden sm:inline">{labels.note}</span>}
            </div>
          </div>
        </div>

        <div className="lg:order-1">
          {steps.map((item, index) => (
            <section
              key={item.id}
              ref={(element) => {
                stepRefs.current[index] = element;
              }}
              aria-current={index === active ? "step" : undefined}
              className="flex min-h-[70svh] items-start pt-3 lg:min-h-[85svh] lg:items-center lg:pt-0"
            >
              <div
                className={`w-full rounded-xl border bg-background p-4 transition-[opacity,border-color] duration-300 motion-reduce:transition-none ${
                  index === active ? "border-accent/70 opacity-100" : "border-border opacity-50"
                }`}
              >
                <p className="font-mono text-xs text-muted-foreground">{item.heading}</p>
                <p className="mt-1 font-semibold text-foreground">{item.title}</p>
                {item.paragraphs.map((text) => (
                  <p key={text} className="mt-2 text-sm leading-relaxed text-foreground">
                    {keepTogether(text)}
                  </p>
                ))}
              </div>
            </section>
          ))}
          <div aria-hidden className="h-[10svh] lg:h-[15svh]" />
        </div>
      </div>
    </figure>
  );
}
