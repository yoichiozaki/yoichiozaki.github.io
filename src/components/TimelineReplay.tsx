"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { DiagramIcon, type DiagramIconName } from "./DiagramIcon";
import { useReducedMotion } from "./figure-motion";

/**
 * Replays a time-axis chart of the agent-optimizer-anatomy post: a playhead moves along the chart, a curtain hides
 * what has not happened yet, and lines under the chart say what each side could see at that moment.
 * The chart itself (`children`) stays a static SVG; the overlay uses the same viewBox, so its x scale matches.
 */

export type ReplaySegment = { from: number; to: number; text: string };
export type ReplayLane = { label: string; icon: DiagramIconName; segments: ReplaySegment[] };
/** A configuration arriving at an agent process: an icon that drops onto (x, y) of the chart when the playhead reaches `at`. */
export type ReplayArrival = { at: number; y: number; rewritten: boolean };
export type ReplayProps = {
  lang: "ja" | "en";
  /** The chart's viewBox, the x range its time axis spans, and the height the curtain covers. */
  width: number;
  height: number;
  x0: number;
  x1: number;
  bottom: number;
  /** The end of the time axis, in `unit`s, and how long a full replay takes. */
  end: number;
  unit: "min" | "s";
  duration: number;
  /** Each stretch between two moments in the lanes plays for at least this much chart time, so short events can be read. */
  minSpan?: number;
  minWidth: number;
  lanes: ReplayLane[];
  counter?: { label: string; total: number; steps: { at: number; value: number }[] };
  arrivals?: ReplayArrival[];
  children: ReactNode;
};

const TEXT = {
  ja: {
    play: "再生",
    pause: "一時停止",
    replay: "最初から再生",
    time: "時刻",
    hint: "スライダーで時刻を動かせる",
    clock: (value: number, unit: "min" | "s") => (unit === "min" ? `${value.toFixed(1)} 分` : `${Math.round(value)} 秒`),
  },
  en: {
    play: "Play",
    pause: "Pause",
    replay: "Play from the start",
    time: "Time",
    hint: "Drag the slider to move through time",
    clock: (value: number, unit: "min" | "s") => (unit === "min" ? `${value.toFixed(1)} min` : `${Math.round(value)} s`),
  },
};

const at = <T extends ReplaySegment>(segments: T[], t: number) =>
  segments.find((s, i) => t >= s.from && (t < s.to || (i === segments.length - 1 && t <= s.to)));

/**
 * Playback progress (0–1) and chart time, when every stretch between two moments plays for at least `minSpan`:
 * the playhead slows down over short events and keeps its pace elsewhere.
 */
export function playbackClock(lanes: ReplayLane[], end: number, minSpan: number) {
  const points = [...new Set([0, end, ...lanes.flatMap((lane) => lane.segments.flatMap((s) => [s.from, s.to]))])]
    .filter((value) => value >= 0 && value <= end)
    .sort((a, b) => a - b);
  const weights = points.slice(1).map((point, i) => Math.max(point - points[i], minSpan));
  const total = weights.reduce((sum, w) => sum + w, 0);
  const toTime = (progress: number) => {
    let left = Math.min(1, Math.max(0, progress)) * total;
    for (const [i, w] of weights.entries()) {
      if (left <= w) return points[i] + (left / w) * (points[i + 1] - points[i]);
      left -= w;
    }
    return end;
  };
  const toProgress = (time: number) => {
    let before = 0;
    for (const [i, w] of weights.entries()) {
      if (time <= points[i + 1]) return (before + ((time - points[i]) / Math.max(points[i + 1] - points[i], 1e-9)) * w) / total;
      before += w;
    }
    return 1;
  };
  return { toTime, toProgress };
}

export function TimelineReplay({
  lang,
  width,
  height,
  x0,
  x1,
  bottom,
  end,
  unit,
  duration,
  minSpan = 0,
  minWidth,
  lanes,
  counter,
  arrivals = [],
  children,
}: ReplayProps) {
  const words = TEXT[lang];
  const rootRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const clock = useMemo(() => playbackClock(lanes, end, minSpan), [lanes, end, minSpan]);
  // The chart starts whole, as on the server; it replays from the start once it comes into view.
  const [t, setT] = useState(end);
  const [playing, setPlaying] = useState(false);
  if (playing && t >= end) setPlaying(false);

  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const step = (now - last) / duration;
      last = now;
      setT((value) => Math.min(end, clock.toTime(clock.toProgress(value) + step)));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, duration, end, clock]);

  const started = useRef(false);
  useEffect(() => {
    const root = rootRef.current;
    if (!root || reducedMotion || started.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting) || started.current) return;
        started.current = true;
        observer.disconnect();
        setT(0);
        setPlaying(true);
      },
      { threshold: 0.5 },
    );
    observer.observe(root);
    return () => observer.disconnect();
  }, [reducedMotion]);

  const toggle = () => {
    started.current = true;
    if (playing) setPlaying(false);
    else {
      if (t >= end) setT(0);
      setPlaying(true);
    }
  };

  const x = (value: number) => x0 + (value / end) * (x1 - x0);
  const head = x(t);
  const moving = t < end;
  const count = counter ? (counter.steps.filter((s) => s.at <= t).at(-1)?.value ?? 0) : 0;
  // Arrivals are timed in playback, not chart time, so an icon lands while the moment it marks is on screen.
  const progress = clock.toProgress(t);
  const DROP = 0.03;

  return (
    <div ref={rootRef}>
      <div className="overflow-x-auto">
        <div className="relative" style={{ minWidth }}>
          {children}
          <svg aria-hidden viewBox={`0 0 ${width} ${height}`} className="pointer-events-none absolute inset-0 h-full w-full">
            {moving && (
              <>
                <rect x={head} y={0} width={Math.max(0, x1 + 12 - head)} height={bottom} className="fill-background" opacity={0.86} />
                <line x1={head} x2={head} y1={2} y2={bottom} className="stroke-accent" strokeWidth={1.5} />
                <circle cx={head} cy={bottom} r={3} className="fill-accent" />
              </>
            )}
            {arrivals.map((arrival) => {
              const since = (progress - clock.toProgress(arrival.at)) / DROP;
              if (since < 0 || since > 8) return null;
              const drop = Math.min(1, since);
              const fade = since > 5 ? Math.max(0, 1 - (since - 5) / 3) : 1;
              return (
                <g
                  key={arrival.at}
                  transform={`translate(${x(arrival.at) - 7}, ${arrival.y - 7 - (1 - drop) * 16})`}
                  opacity={drop * fade}
                >
                  <rect x={0.5} y={0.5} width={13} height={13} rx={3.2} className={arrival.rewritten ? "fill-[#8a72b5] dark:fill-[#a996d4]" : "fill-stone-500 dark:fill-stone-400"} />
                  <path d="M3.2 4.3h7.6M3.2 7h7.6M3.2 9.7h7.6" fill="none" strokeWidth={1} strokeLinecap="round" className="stroke-white/70 dark:stroke-black/40" />
                  <circle cx={5.3} cy={4.3} r={1.5} className="fill-white dark:fill-[#1c1a18]" />
                  <circle cx={9.1} cy={7} r={1.5} className="fill-white dark:fill-[#1c1a18]" />
                  <circle cx={6.5} cy={9.7} r={1.5} className="fill-white dark:fill-[#1c1a18]" />
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      <div className="mt-3 rounded-lg border border-border px-3 py-2.5">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggle}
            aria-label={playing ? words.pause : t >= end ? words.replay : words.play}
            title={playing ? words.pause : t >= end ? words.replay : words.play}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border text-foreground transition-colors hover:border-muted-foreground"
          >
            {playing ? (
              <svg aria-hidden viewBox="0 0 16 16" className="h-3 w-3 fill-current">
                <rect x="3.5" y="3" width="3" height="10" rx="0.8" />
                <rect x="9.5" y="3" width="3" height="10" rx="0.8" />
              </svg>
            ) : t >= end ? (
              <svg aria-hidden viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M2.5 8a5.5 5.5 0 1 0 1.6-3.9" />
                <path d="M2.5 2.5v3h3" />
              </svg>
            ) : (
              <svg aria-hidden viewBox="0 0 16 16" className="h-3 w-3 fill-current">
                <path d="M4.5 2.8v10.4a.6.6 0 0 0 .9.5l8.2-5.2a.6.6 0 0 0 0-1L5.4 2.3a.6.6 0 0 0-.9.5z" />
              </svg>
            )}
          </button>
          <input
            type="range"
            min={0}
            max={end}
            step={end / 400}
            value={t}
            onChange={(event) => {
              started.current = true;
              setPlaying(false);
              setT(Number(event.target.value));
            }}
            aria-label={words.time}
            aria-valuetext={words.clock(t, unit)}
            title={words.hint}
            className="h-1.5 min-w-0 flex-1 cursor-pointer accent-[var(--accent)]"
          />
          <span className="w-14 shrink-0 text-right text-xs tabular-nums text-muted-foreground">{words.clock(t, unit)}</span>
        </div>
        <dl className="mt-2 space-y-1 text-xs">
          {lanes.map((lane) => (
            <div key={lane.label} className="grid grid-cols-[minmax(0,auto)_minmax(0,1fr)] items-baseline gap-x-2 sm:grid-cols-[11rem_minmax(0,1fr)]">
              <dt className="inline-flex items-center gap-1 text-muted-foreground">
                <DiagramIcon name={lane.icon} className="h-3 w-3 self-center" />
                {lane.label}
              </dt>
              <dd className="text-foreground">{at(lane.segments, t)?.text ?? "—"}</dd>
            </div>
          ))}
          {counter && (
            <div className="grid grid-cols-[minmax(0,auto)_minmax(0,1fr)] items-baseline gap-x-2 sm:grid-cols-[11rem_minmax(0,1fr)]">
              <dt className="text-muted-foreground">{counter.label}</dt>
              <dd className="tabular-nums text-foreground">
                {count} / {counter.total}
              </dd>
            </div>
          )}
        </dl>
      </div>
    </div>
  );
}
