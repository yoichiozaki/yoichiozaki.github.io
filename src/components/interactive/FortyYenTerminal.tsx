"use client";

import {
  useEffect, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode,
} from "react";
import {
  ANSWER_YEN, BUDGET_YEN, DOUBTS, doubtsFor, doubtYen, rankOf, YEN_PER_TOKEN, type EndingId,
} from "@/lib/forty-yen-answer";
import { useReducedMotion } from "../figure-motion";
import { Count, fill, yen, type Copy, type ScreenProps } from "./FortyYenParts";

/**
 * The new hire's screen in 「四十円の答え」: a coding agent in a terminal, except that this one is paid by the token and
 * in no hurry to finish. Whatever the screen says can be done, can be done: the arrow keys and numbers of the menu,
 * esc, ctrl+o, questions typed by hand, and the slash commands.
 */

type Script = Copy["rookie"];
type Tool = { name: string; arg: string; out: string[]; more: string[] };
type Line =
  | { kind: "user" | "thinking" | "thought" | "say" | "done" | "note"; text: string }
  | { kind: "answer" }
  | { kind: "memory" | "tool"; tool: Tool }
  | { kind: "cost"; spent: number };
/** Lines the machine still has to print, and what it claims to be doing until then. */
type Job = {
  lines: Line[]; verb: string; spent: number; ms: number; pace: number;
  /** What the spinner counts up to. Quick jobs have none, and cannot be interrupted. */
  effort?: { minutes: number; tokens: number };
  interrupted?: boolean; next?: Job; end?: EndingId;
};
type Action = "submit" | "doubt" | "others" | "auto";

/** How long the machine takes to come up with each kind of line, in milliseconds. */
const PACE: Record<Line["kind"], number> = {
  memory: 250, user: 0, answer: 1000, say: 600, note: 300, thinking: 350, thought: 850, tool: 800, done: 350, cost: 0,
};
/** Every doubt goes faster than the last, and faster still when nobody has to be asked. */
const HURRY = [1, 0.7, 0.5];
const HEADLONG = 0.3;

const YES = /^(はい|うん|yes|y|ok)[。.!！]*$/i;
const HEARD: [RegExp, Action][] = [
  [/本当|ほんと|確か|たしか|sure|really/i, "doubt"],
  [/ほか|他に|else|other/i, "others"],
  [/提出|hand|submit/i, "submit"],
];

const dim = "text-[#8d949c]";
const mono = "[font-family:var(--font-code-mono),'BIZ_UDGothic','Osaka-Mono','Noto_Sans_Mono_CJK_JP',ui-monospace,monospace]";
const FRAMES = ["·", "✢", "✶", "✻", "✽", "✻", "✶", "✢"];

/** A bullet or a corner in the first column, the text in the second, as the terminal wraps them. */
function Row({ mark, tone = "", className = "", children }: { mark: string; tone?: string; className?: string; children: ReactNode }) {
  return (
    <div className={`grid grid-cols-[1.35em_minmax(0,1fr)] ${className}`}>
      <span aria-hidden className={tone}>{mark}</span>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function Output({ tool, c }: { tool: Tool; c: Script }) {
  const [first, ...rest] = tool.out;
  const shown = rest.map((line) => <p key={line} className="whitespace-pre-wrap">{line}</p>);
  if (!tool.more.length) return <Row mark="└" className={`pl-[1.35em] ${dim}`}><p>{first}</p>{shown}</Row>;
  return (
    <Row mark="└" className={`pl-[1.35em] ${dim}`}>
      <details>
        <summary className="cursor-pointer list-none hover:text-[#d6d8da] focus-visible:outline-1 focus-visible:outline-[#aeb5f7]">
          {first}{" "}
          <span className="text-[#6f767e]"><span className="[@media(pointer:coarse)]:hidden">{c.expand}</span><span className="hidden [@media(pointer:coarse)]:inline">{c.tap}</span></span>
        </summary>
        <ul className="my-1 border-l border-[#4a4f55] pl-2.5">
          {tool.more.map((line) => <li key={line}>{line}</li>)}
        </ul>
      </details>
      {shown}
    </Row>
  );
}

function Print({ line, t }: { line: Line; t: Copy }) {
  const c = t.rookie;
  switch (line.kind) {
    case "user":
      return <Row mark=">" tone={dim} className="mt-4 rounded-sm bg-[#2b2f34] px-1.5 text-[#f1f2f3]">{line.text}</Row>;
    case "answer":
      return (
        <Row mark="●" className="mt-3 text-[#f1f2f3]">
          <span className="sr-only">{t.answer.join("")}</span>
          {/* Tinted token by token, the way tokenizers show them. */}
          <span aria-hidden>
            {t.answer.map((token, i) => (
              <span
                key={i} style={{ animationDelay: `${i * 160}ms` }}
                className={`animate-fade-in-up inline-block rounded-xs px-0.5 whitespace-pre ${["bg-[#35507e]", "bg-[#7a4a35]", "bg-[#3b6a4c]", "bg-[#6d4a7c]"][i % 4]}`}
              >
                {token}
              </span>
            ))}
          </span>
        </Row>
      );
    case "tool":
      return (
        <div className="mt-3">
          <Row mark="●" tone="text-[#57b87b]">
            <span className="font-bold text-[#f1f2f3]">{line.tool.name}</span>{line.tool.arg && `(${line.tool.arg})`}
          </Row>
          <Output tool={line.tool} c={c} />
        </div>
      );
    case "memory":
      return <div className="mt-3"><Output tool={line.tool} c={c} /></div>;
    case "say":
      return <Row mark="●" className="mt-3 text-[#f1f2f3]">{line.text}</Row>;
    case "thinking":
      return <Row mark="✻" className={`mt-3 italic ${dim}`}>{line.text}</Row>;
    case "thought":
      return <p className={`pl-[1.35em] italic ${dim}`}>{line.text}</p>;
    case "done":
      return <Row mark="✻" className={`mt-3 ${dim}`}>{line.text}</Row>;
    case "note":
      return <Row mark="└" className={`pl-[1.35em] ${dim}`}>{line.text}</Row>;
    case "cost":
      return (
        <Row mark="└" className={`pl-[1.35em] ${dim}`}>
          <dl className="grid w-fit grid-cols-[auto_auto] gap-x-5">
            <dt>{c.cost.total}</dt><dd>{yen(line.spent, t)}</dd>
            <dt>{c.cost.left}</dt><dd>{yen(BUDGET_YEN - line.spent, t)}</dd>
            <dt>{c.cost.rank}</dt><dd>{fill(c.cost.rankOf, { n: rankOf(line.spent).toLocaleString("en-US") })}</dd>
          </dl>
          {line.spent === BUDGET_YEN && <p>{c.cost.first}</p>}
        </Row>
      );
  }
}

function Welcome({ c }: { c: Script }) {
  const w = c.welcome;
  return (
    <div className="relative mt-2.5 grid gap-x-4 gap-y-3 rounded-md border border-[#b9694a] px-3 pt-4 pb-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <p className="absolute -top-[0.9em] left-2.5 bg-[#16181b] px-1.5 text-[#e08a63]">{w.app} <span className={dim}>{w.version}</span></p>
      <div className="flex flex-col items-center justify-center gap-1.5 text-center">
        <p className="font-bold text-[#f1f2f3]">{w.hello}</p>
        {/* The mascot is a full stop. */}
        <span aria-hidden className="my-0.5 size-5 rounded-full border-[5px] border-[#e08a63]" />
        <div className={dim}>{w.about.map((line) => <p key={line}>{line}</p>)}</div>
      </div>
      <div className="border-[#b9694a]/60 max-sm:border-t max-sm:pt-2.5 sm:border-l sm:pl-4">
        <p className="text-[#e08a63]">{w.tipTitle}</p>
        <p>{w.tip}</p>
        <p className="mt-2 text-[#e08a63]">{w.recentTitle}</p>
        <dl className={`grid grid-cols-[auto_1fr_auto] gap-x-3 ${dim}`}>
          {w.recent.map(([when, what, fee]) => (
            <div key={what} className="contents"><dt>{when}</dt><dd>{what}</dd><dd className="text-right">{fee}</dd></div>
          ))}
        </dl>
      </div>
    </div>
  );
}

function Working({ job, onStop, t }: { job: Job; onStop: () => void; t: Copy }) {
  const c = t.rookie;
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setFrame((n) => n + 1), 130);
    return () => clearInterval(timer);
  }, []);
  const clock = (n: number) => fill(c.clock, { h: String(Math.floor(n / 60)), m: String(Math.floor(n % 60)).padStart(2, "0") });
  return (
    <Row mark={FRAMES[frame % FRAMES.length]} tone="text-[#e08a63]" className="mt-4">
      <span className="text-[#e08a63]">{job.interrupted ? c.interrupted : job.verb}…</span>{" "}
      {job.effort && (
        <span className={dim}>
          (<Count value={job.effort.minutes} from={0} ms={job.ms} format={clock} />
          {" · ↓ "}<Count value={job.effort.tokens} from={0} ms={job.ms} format={(n) => fill(t.tokens, { n: Math.round(n).toLocaleString("en-US") })} />
          {" · "}{job.interrupted ? c.billed : (
            <button type="button" onClick={onStop} className="cursor-pointer underline decoration-dotted underline-offset-4 hover:text-white focus-visible:outline-1 focus-visible:outline-[#aeb5f7]">{c.esc}</button>
          )})
        </span>
      )}
    </Row>
  );
}

export function RookieDesk({ read, ending, onEnd, t }: ScreenProps) {
  const c = t.rookie;
  const reduced = useReducedMotion();
  const job = ({ pace = 1, ...rest }: Omit<Job, "ms" | "pace"> & { pace?: number }): Job =>
    ({ ...rest, pace, ms: rest.lines.reduce((sum, line) => sum + PACE[line.kind], 0) * pace });
  const opening = job({
    lines: [{ kind: "memory", tool: c.memory }, { kind: "user", text: c.question }, { kind: "answer" }, { kind: "note", text: c.receipt }],
    verb: c.rounds[0].verb, spent: ANSWER_YEN,
  });

  const [log, setLog] = useState<Line[]>(reduced ? opening.lines : []);
  const [running, setRunning] = useState<Job | undefined>(reduced ? undefined : opening);
  const [spent, setSpent] = useState(reduced ? ANSWER_YEN : 0);
  const [inView, setInView] = useState(false);
  const [cursor, setCursor] = useState(0);
  const [text, setText] = useState("");
  const screen = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const engaged = useRef(false);

  const doubts = doubtsFor(spent);
  const idle = !running && !ending;
  const stage = doubts === 0 ? "first" : doubts < DOUBTS ? "more" : "last";
  const actions = ({ first: ["submit", "doubt", "others"], more: ["doubt", "auto"], last: ["submit"] } as const)[stage] as readonly Action[];
  const endingOf: Partial<Record<Action, EndingId>> = { submit: doubts ? "doubt" : "forty", doubt: "doubt", auto: "doubt", others: "others" };
  const commands = text.startsWith("/") ? c.commands.filter(([name]) => `/${name}`.startsWith(text.trim().toLowerCase())) : [];

  // The machine waits with its first answer until somebody is looking.
  useEffect(() => {
    if (!screen.current) return;
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      watch.disconnect();
      setInView(true);
      setSpent((n) => Math.max(n, ANSWER_YEN));
    }, { threshold: 0.3 });
    watch.observe(screen.current);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    if (!running || !inView) return;
    const [line, ...rest] = running.lines;
    const timer = setTimeout(() => {
      if (line) {
        setLog((lines) => [...lines, line]);
        setRunning({ ...running, lines: rest });
      } else if (running.next) {
        setSpent(running.next.spent);
        setRunning(running.next);
      } else {
        setRunning(undefined);
        if (running.end) onEnd(running.end);
      }
    }, line ? PACE[line.kind] * running.pace : 300);
    return () => clearTimeout(timer);
  }, [running, inView, onEnd]);

  useLayoutEffect(() => {
    screen.current?.scrollTo({ top: screen.current.scrollHeight });
  }, [log, running, text, ending]);
  useEffect(() => {
    if (idle && engaged.current) menu.current?.querySelector<HTMLElement>("[data-option]")?.focus({ preventScroll: true });
  }, [idle, spent]);

  const run = (first: Job) => {
    engaged.current = true;
    setCursor(0);
    setText("");
    screen.current?.focus({ preventScroll: true });
    if (!reduced) {
      setSpent(first.spent);
      setRunning(first);
      return;
    }
    const jobs = [first];
    while (jobs[jobs.length - 1].next) jobs.push(jobs[jobs.length - 1].next!);
    const last = jobs[jobs.length - 1];
    setLog([...log, ...jobs.flatMap((each) => each.lines)]);
    setSpent(last.spent);
    if (last.end) onEnd(last.end);
  };
  const doubtJob = (n: number, auto: boolean, said = c.doubt): Job => {
    const round = c.rounds[n];
    return job({
      lines: [
        { kind: "user", text: said },
        { kind: "say", text: c.agree.text },
        { kind: "note", text: c.agree.fee },
        { kind: "thinking", text: c.thinking },
        ...round.thoughts.map((line): Line => ({ kind: "thought", text: line })),
        ...round.tools.map((tool): Line => ({ kind: "tool", tool })),
        { kind: "say", text: round.reply },
        { kind: "done", text: round.done },
      ],
      verb: round.verb, spent: doubtYen(n + 1), pace: auto ? HEADLONG : HURRY[n],
      effort: { minutes: 480 * (n + 1), tokens: BUDGET_YEN / DOUBTS / YEN_PER_TOKEN },
      next: auto && n + 1 < DOUBTS ? doubtJob(n + 1, true) : undefined,
    });
  };
  const choose = (action: Action, said?: string) => {
    if (action === "doubt" || action === "auto") return run(doubtJob(doubts, action === "auto", said));
    if (action === "others") {
      return run(job({
        lines: [{ kind: "user", text: said ?? c.others }, { kind: "thinking", text: c.thinking }, ...c.list.tools.map((tool): Line => ({ kind: "tool", tool })), { kind: "done", text: c.list.done }],
        verb: c.list.verb, spent: BUDGET_YEN, effort: { minutes: 720, tokens: BUDGET_YEN / YEN_PER_TOKEN }, end: "others",
      }));
    }
    const { name, arg, out } = c.submit;
    return run(job({
      lines: [{ kind: "user", text: said ?? c.menu[stage].options[0] }, { kind: "tool", tool: { name, arg, out: [fill(out, { yen: yen(spent, t) })], more: [] } }],
      verb: c.submit.verb, spent, end: endingOf.submit,
    }));
  };
  const enter = (said: string) => {
    setText("");
    if (!said) return;
    const wanted = actions[Number(said) - 1] ?? (YES.test(said) ? actions[0] : HEARD.find(([pattern, action]) => pattern.test(said) && actions.includes(action))?.[1]);
    if (wanted && !said.startsWith("/")) return choose(wanted, said);
    const command = c.commands.find(([name]) => `/${name}` === said.toLowerCase());
    const reply = (): Line[] => {
      if (command?.[0] === "cost") return [{ kind: "cost", spent }];
      if (command) return [{ kind: "note", text: command[2] }];
      if (said.startsWith("/")) return [{ kind: "note", text: fill(c.unknown, { name: said }) }];
      return [{ kind: "say", text: c.free.text }, { kind: "note", text: c.free.note }];
    };
    setLog([...log, { kind: "user", text: said }, ...reply()]);
  };
  const interrupt = () => {
    if (!running?.effort || running.interrupted) return;
    setLog([...log, { kind: "note", text: c.interrupt }]);
    setRunning({ ...running, interrupted: true });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.ctrlKey && event.key.toLowerCase() === "o") {
      event.preventDefault();
      const all = Array.from(event.currentTarget.querySelectorAll("details"));
      const open = all.some((one) => !one.open);
      all.forEach((one) => { one.open = open; });
      return;
    }
    if (event.key === "Escape") interrupt();
    if (!menu.current || event.nativeEvent.isComposing) return;
    const rows = Array.from(menu.current.querySelectorAll<HTMLElement>("[data-option]"));
    const at = rows.indexOf(document.activeElement as HTMLElement);
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) {
      event.preventDefault();
      rows[(Math.max(at, step > 0 ? -1 : 0) + step + rows.length) % rows.length].focus({ preventScroll: true });
    } else if (/^[1-9]$/.test(event.key) && !(event.target instanceof HTMLInputElement)) {
      const row = rows.find((one) => one.dataset.option === event.key);
      if (!row) return;
      event.preventDefault();
      row.focus({ preventScroll: true });
      if (row instanceof HTMLButtonElement) row.click();
    }
  };

  const pointer = (i: number) => <span aria-hidden className="w-[1.35em] shrink-0">{cursor === i ? "❯" : ""}</span>;
  const row = (i: number) => `flex w-full items-baseline py-1.5 text-left sm:py-0.5 ${cursor === i ? "text-[#aeb5f7]" : ""}`;
  const cells = (n: number) => { const full = Math.floor((n / BUDGET_YEN) * 10); return "█".repeat(full) + "░".repeat(10 - full); };
  const { ask, options } = c.menu[stage];
  return (
    <div
      role="group" aria-label={c.title} onKeyDown={onKeyDown}
      className={`${mono} overflow-hidden rounded-lg border border-[#3b3f45] bg-[#16181b] text-[0.8125rem] leading-[1.75] text-[#d0d3d6] shadow-xl sm:text-sm sm:leading-[1.75]`}
    >
      <div className="flex items-center gap-3 border-b border-black/70 bg-[#26292d] px-3 py-1.5 text-xs text-[#a3a9b0]">
        <span aria-hidden className="flex gap-1.5">{["bg-[#e06c5f]", "bg-[#dfb04a]", "bg-[#62ad5d]"].map((tone) => <span key={tone} className={`size-2.5 rounded-full ${tone}`} />)}</span>
        <span className="min-w-0 flex-1 truncate text-center">{c.window}</span>
      </div>

      <div
        ref={screen} tabIndex={0} aria-label={c.title}
        className="scheme-dark h-[34.5rem] max-h-[80svh] overflow-y-auto break-keep wrap-anywhere overscroll-contain px-3 pt-2 pb-4 outline-none focus-visible:shadow-[inset_0_0_0_1px_#aeb5f7] sm:px-4"
      >
        <Welcome c={c} />
        <div role="log" aria-label={c.title}>
          {log.map((line, i) => <Print key={i} line={line} t={t} />)}
        </div>
        {running && inView && <Working key={running.spent} job={running} onStop={interrupt} t={t} />}
        {idle && (
          <div ref={menu} className="mt-4 rounded-md border border-[#7f88dd] px-2.5 py-2 sm:px-3.5">
            <p className="text-[#f1f2f3]">{fill(ask, { yen: yen(BUDGET_YEN - spent, t) })}</p>
            <div className="mt-1.5">
              {options.map((label, i) => {
                const action = actions[i];
                const seen = action && endingOf[action] && read.has(endingOf[action]);
                return (
                  <button
                    key={label} type="button" data-option={action ? i + 1 : undefined} disabled={!action}
                    onFocus={() => setCursor(i)} onPointerEnter={() => action && setCursor(i)} onClick={() => action && choose(action)}
                    className={`${row(i)} cursor-pointer outline-none disabled:cursor-default disabled:text-[#6f767e]`}
                  >
                    {pointer(i)}<span>{i + 1}. {label}{seen && <> <span aria-hidden className="text-[#dfb04a]">✓</span><span className="sr-only">{t.read}</span></>}</span>
                  </button>
                );
              })}
              <form onSubmit={(event: FormEvent) => { event.preventDefault(); enter(text.trim()); }} className={row(options.length)}>
                {pointer(options.length)}<span className="shrink-0">{options.length + 1}.&nbsp;</span>
                <input
                  data-option={options.length + 1} value={text} onChange={(event) => setText(event.target.value)} onFocus={() => setCursor(options.length)}
                  placeholder={c.placeholder} aria-label={c.placeholder} maxLength={60} autoComplete="off" spellCheck={false} enterKeyHint="send"
                  className="min-w-0 flex-1 bg-transparent text-base leading-[1.4] text-[#f1f2f3] outline-none placeholder:text-[0.8125rem] placeholder:text-[#7b8289] sm:text-sm sm:placeholder:text-sm"
                />
              </form>
              {commands.map(([name, about]) => (
                <button key={name} type="button" onClick={() => enter(`/${name}`)} className="flex w-full cursor-pointer gap-3 py-1 pl-[1.35em] text-left hover:text-[#aeb5f7] focus-visible:text-[#aeb5f7] focus-visible:outline-none sm:py-0">
                  <span className="w-[6em] shrink-0">/{name}</span><span className={dim}>{about}</span>
                </button>
              ))}
            </div>
            <p className={`mt-1.5 hidden text-xs sm:block ${dim}`}>{c.keys}</p>
          </div>
        )}
      </div>

      {/* A phone has no slash within easy reach. */}
      {!ending && (
        <div className="hidden grid-cols-4 gap-1.5 border-t border-[#33373c] px-3 py-2 [@media(pointer:coarse)]:grid">
          {c.commands.map(([name]) => (
            <button key={name} type="button" disabled={!idle} onClick={() => enter(`/${name}`)} className="min-h-9 rounded-sm border border-[#4a4f55] bg-[#26292d] text-[0.6875rem] disabled:opacity-40">/{name}</button>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-[#33373c] px-3 py-1.5 text-xs sm:px-4">
        <span className="text-[#c792d6]">» {c.mode}</span>
        <span className={dim}>{c.budget} <span className="text-[#dfb04a]"><Count value={spent} ms={running?.ms} format={(n) => `${cells(n)} ${yen(n, t)}`} /></span></span>
      </div>
    </div>
  );
}
