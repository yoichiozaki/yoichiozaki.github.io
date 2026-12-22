"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type Dispatch, type RefObject, type SetStateAction } from "react";
import { flushSync } from "react-dom";

/**
 * Motion for the explanatory figures of the agent-optimizer-anatomy and what-is-agentic posts.
 *
 * A figure names the elements that take part with data-motion-el and draws a layer above itself for copies of them.
 * A plan first hides some keys (the figure draws those parts as not there yet), then reveals them beat by beat:
 * sheets fly as if blown by the wind (`fly`), a configuration's icon hops onto each item it works on (`run`),
 * a pen rewrites a copy of a configuration (`rewrite`). Durations are in milliseconds and scaled by the plan's tempo.
 */

export type Fly = { kind: "fly"; from: string[]; to: string[]; motion: "wind" | "drop"; vanish?: boolean; shrink?: number; show?: string };
/** `skip` lists the items the icon jumps over without working on them; each still reveals its key. */
export type Run = { kind: "run"; runner: string; on: string[]; reveal: string[]; quick?: boolean; skip?: string[] };
export type Rewrite = { kind: "rewrite"; pen: string; from: string; to: string; reveal: string };
export type Beat =
  | { kind: "wait"; ms: number }
  | { kind: "stage"; n: number }
  | { kind: "show"; key: string }
  | { kind: "pulse"; el: string }
  | Fly
  | Run
  | Rewrite;
/** Every plan starts with a wait, so that no state changes run inside the effect that starts it. */
export type Plan = { hide: string[]; stage?: number; tempo?: number; beats: Beat[] };

type Point = { x: number; y: number };
type Area = Point & { w: number; h: number };
/** What a playing plan works with; `alive` turns false once the plan is replaced or the figure unmounts. */
type Scene = {
  box: HTMLElement;
  layer: HTMLElement;
  tempo: number;
  animations: Animation[];
  reveal: (key: string) => void;
  alive: () => boolean;
};

export const NOTHING: ReadonlySet<string> = new Set();
export const names = (prefix: string, count: number) => Array.from({ length: count }, (_, j) => `${prefix}${j}`);

/** The keys and element names a beat uses, for tests that check a plan against the figure it plays on. */
export function beatParts(beat: Beat): { named: string[]; revealed: string[] } {
  switch (beat.kind) {
    case "fly":
      return { named: [...beat.from, ...beat.to], revealed: beat.show ? [beat.show] : [] };
    case "run":
      return { named: [beat.runner, ...beat.on, ...beat.reveal], revealed: beat.reveal };
    case "rewrite":
      return { named: [beat.pen, beat.from, beat.to], revealed: [beat.reveal] };
    case "pulse":
      return { named: [beat.el], revealed: [] };
    case "show":
      return { named: [], revealed: [beat.key] };
    default:
      return { named: [], revealed: [] };
  }
}

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
/** Whether the reader asked for reduced motion; false while rendering on the server. */
export function useReducedMotion() {
  return useSyncExternalStore(subscribeReducedMotion, () => window.matchMedia(REDUCED_MOTION).matches, () => false);
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const find = (scene: Scene, id: string) => scene.box.querySelector<HTMLElement>(`[data-motion-el="${id}"]`);
const centre = (a: Area): Point => ({ x: a.x + a.w / 2, y: a.y + a.h / 2 });
const shift = (p: Point, size = 1) => `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) scale(${size})`;
const transform = (x: number, y: number, turn: number, size: number) =>
  `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${turn.toFixed(1)}deg) scale(${size.toFixed(3)})`;

/** An element's box relative to the animation layer. */
function place(scene: Scene, el: Element): Area {
  const origin = scene.layer.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  return { x: r.left - origin.left, y: r.top - origin.top, w: r.width, h: r.height };
}

/** A copy of an element on the animation layer, over the element. */
function copy(scene: Scene, el: HTMLElement, at: Area): HTMLElement {
  const twin = el.cloneNode(true) as HTMLElement;
  for (const named of [twin, ...twin.querySelectorAll("[data-motion-el]")]) named.removeAttribute("data-motion-el");
  twin.style.cssText = `position:absolute;left:${at.x}px;top:${at.y}px;width:${at.w}px;height:${at.h}px;margin:0;box-shadow:none;transition:none;`;
  scene.layer.append(twin);
  return twin;
}

/** Plays keyframes at the scene's tempo; the promise settles when they finish (and rejects if they are cancelled). */
function animate(scene: Scene, el: Element, frames: Keyframe[], options: KeyframeAnimationOptions & { duration: number }) {
  const animation = el.animate(frames, {
    fill: "both",
    ...options,
    duration: options.duration * scene.tempo,
    delay: (options.delay ?? 0) * scene.tempo,
  });
  scene.animations.push(animation);
  return animation.finished;
}

/** A sheet caught by the wind: lifted, swept along a curve with a flutter that settles as it lands. */
function windFrames(dx: number, dy: number, scale: number, k: number, vanish: boolean): Keyframe[] {
  const cx = dx * 0.35 + (k % 2 ? 12 : -10);
  const cy = Math.min(0, dy) - 22 - (k % 3) * 6;
  const length = Math.hypot(dx, dy) || 1;
  const [nx, ny] = [-dy / length, dx / length];
  return Array.from({ length: 13 }, (_, i) => {
    const p = i / 12;
    const settle = 1 - p;
    const sway = Math.sin(p * Math.PI * 3 + k) * 7 * settle;
    const x = 2 * (1 - p) * p * cx + p * p * dx + nx * sway;
    const y = 2 * (1 - p) * p * cy + p * p * dy + ny * sway;
    const turn = Math.sin(p * Math.PI * 2.6 + k * 1.7) * 26 * settle;
    const size = (1 + (scale - 1) * p) * (1 + 0.16 * Math.sin(Math.PI * p));
    return { offset: p, opacity: vanish ? Math.min(1, settle / 0.18) : 1, transform: transform(x, y, turn, size) };
  });
}

/** Something handed on: a short curved drop. */
function dropFrames(dx: number, dy: number, scale: number, k: number, vanish: boolean): Keyframe[] {
  const cx = dx * 0.5 + 18 + k * 4;
  const cy = dy * 0.3;
  return Array.from({ length: 9 }, (_, i) => {
    const p = i / 8;
    const x = 2 * (1 - p) * p * cx + p * p * dx;
    const y = 2 * (1 - p) * p * cy + p * p * dy;
    return {
      offset: p,
      opacity: vanish ? Math.min(1, (1 - p) / 0.3) : 1,
      transform: transform(x, y, Math.sin(p * Math.PI * 2 + k) * 10 * (1 - p), 1 + (scale - 1) * p),
    };
  });
}

/** A hop from p to q; a high hop clears what lies between. */
function hopFrames(p: Point, q: Point, high = false): Keyframe[] {
  const lift = high ? 16 : 5 + Math.min(10, Math.hypot(q.x - p.x, q.y - p.y) * 0.12);
  return [0, 0.25, 0.5, 0.75, 1].map((t) => ({
    offset: t,
    transform: shift({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t - Math.sin(Math.PI * t) * lift }),
  }));
}

/** Short pen strokes back and forth around q. */
function scribbleFrames(q: Point): Keyframe[] {
  return Array.from({ length: 9 }, (_, i) => {
    const edge = i === 0 || i === 8;
    const x = q.x + (edge ? 0 : i % 2 ? 2.4 : -2);
    const y = q.y + (edge ? 0 : Math.sin(i * 1.3) * 1.5);
    return { offset: i / 8, transform: transform(x, y, edge ? 0 : i % 2 ? 8 : -6, 1) };
  });
}

const SVG_NS = "http://www.w3.org/2000/svg";

/** Three wavy strokes sweeping past the sheets in the direction they are blown. */
function gust(scene: Scene, area: Area, direction: number) {
  const width = area.w + 80;
  const height = Math.max(area.h + 16, 28);
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("width", `${width}`);
  svg.setAttribute("height", `${height}`);
  svg.setAttribute("class", "absolute overflow-visible text-muted-foreground");
  svg.style.left = `${area.x - 40}px`;
  svg.style.top = `${area.y + area.h / 2 - height / 2}px`;
  if (direction < 0) svg.style.transform = "scaleX(-1)";
  [0.22, 0.5, 0.78].forEach((row, i) => {
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", `M0 ${height * row} c6 -3 12 3 18 0 s12 -3 18 0`);
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", "1.4");
    path.setAttribute("stroke-linecap", "round");
    svg.append(path);
    animate(
      scene,
      path,
      [{ transform: "translateX(0px)", opacity: 0 }, { opacity: 0.75, offset: 0.3 }, { transform: `translateX(${width - 36}px)`, opacity: 0 }],
      { duration: 760, delay: i * 90, easing: "ease-out" },
    );
  });
  scene.layer.append(svg);
}

/** Flies a copy of each `from` element onto its `to` element; resolves when all have landed. */
async function fly(scene: Scene, beat: Fly) {
  const legs = beat.from.flatMap((id, k) => {
    const from = find(scene, id);
    const to = find(scene, beat.to[k]);
    return from && to ? [{ from, a: place(scene, from), b: place(scene, to) }] : [];
  });
  if (legs.length === 0) return;
  const wind = beat.motion === "wind";
  if (wind) {
    const left = Math.min(...legs.map(({ a }) => a.x));
    const right = Math.max(...legs.map(({ a }) => a.x + a.w));
    const top = Math.min(...legs.map(({ a }) => a.y));
    const bottom = Math.max(...legs.map(({ a }) => a.y + a.h));
    const drift = legs.reduce((sum, { a, b }) => sum + centre(b).x - centre(a).x, 0);
    gust(scene, { x: left, y: top, w: right - left, h: bottom - top }, drift < 0 ? -1 : 1);
  }
  await Promise.all(
    legs.map(({ from, a, b }, k) => {
      const [dx, dy] = [centre(b).x - centre(a).x, centre(b).y - centre(a).y];
      const scale = beat.shrink ?? b.w / a.w;
      const vanish = beat.vanish ?? false;
      return animate(scene, copy(scene, from, a), wind ? windFrames(dx, dy, scale, k, vanish) : dropFrames(dx, dy, scale, k, vanish), {
        duration: wind ? 1050 : 680,
        delay: 120 + k * 110,
        easing: "cubic-bezier(.3,.05,.25,1)",
      });
    }),
  );
}

/**
 * A configuration at work: its icon hops onto each item in turn and, while its sliders move and the result's circle
 * spins, the item is worked on. The result appears as the icon moves on. Items in `skip` are jumped over.
 */
async function run(scene: Scene, beat: Run) {
  const source = find(scene, beat.runner);
  if (!source) return;
  const start = place(scene, source);
  const runner = copy(scene, source, start);
  runner.style.filter = "drop-shadow(0 1px 1.5px rgb(0 0 0 / 0.3))";
  const sliders = [...runner.querySelectorAll("circle")];
  const skipped = new Set(beat.skip ?? []);
  let at: Point = { x: 0, y: 0 };
  for (const [j, id] of beat.on.entries()) {
    const target = find(scene, id);
    if (!target) continue;
    const goal = centre(place(scene, target));
    const jumpOver = skipped.has(id);
    const next = { x: goal.x - centre(start).x, y: goal.y - centre(start).y - (beat.quick ? 0 : 3) };
    if (jumpOver) {
      // Clear the item without landing on it, then let it show that it was left out.
      const beyond = { x: next.x, y: next.y - 14 };
      await animate(scene, runner, hopFrames(at, beyond, true), { duration: beat.quick ? 170 : 260, easing: "ease-in-out" });
      if (!scene.alive()) return;
      scene.reveal(beat.reveal[j]);
      at = beyond;
      continue;
    }
    await animate(scene, runner, hopFrames(at, next), { duration: beat.quick ? 150 : 250, easing: "ease-in-out" });
    const circle = find(scene, beat.reveal[j])?.querySelector("svg");
    const busy = sliders.map((knob, i) =>
      knob.animate([{ transform: "translateX(0px)" }, { transform: `translateX(${i % 2 ? -2.2 : 2.2}px)` }, { transform: "translateX(0px)" }], {
        duration: 260,
        delay: i * 70,
        iterations: Infinity,
      }),
    );
    if (circle && !beat.quick) busy.push(circle.animate([{ transform: "rotate(0deg)" }, { transform: "rotate(360deg)" }], { duration: 700, iterations: Infinity }));
    scene.animations.push(...busy);
    await wait((beat.quick ? 170 : 420) * scene.tempo);
    for (const animation of busy) animation.cancel();
    if (!scene.alive()) return;
    scene.reveal(beat.reveal[j]);
    at = next;
  }
  await animate(scene, runner, [{ transform: shift(at), opacity: 1 }, { transform: shift({ x: at.x, y: at.y - 5 }, 0.5), opacity: 0 }], {
    duration: 220,
  });
  runner.remove();
}

/** The pen writes on a copy of a configuration, which slides into another slot and turns into what that slot holds. */
async function rewrite(scene: Scene, beat: Rewrite) {
  const pen = find(scene, beat.pen);
  const from = find(scene, beat.from);
  const to = find(scene, beat.to);
  if (!pen || !from || !to) return;
  const [p, a, b] = [place(scene, pen), place(scene, from), place(scene, to)];
  const before = copy(scene, from, a);
  // The target slot is still empty, so its copy is made to show what it will hold.
  const after = copy(scene, to, a);
  after.querySelector("svg")?.style.setProperty("opacity", "0");
  after.querySelector<HTMLElement>("[data-motion-icon]")?.style.setProperty("opacity", "1");
  after.style.opacity = "0";
  const quill = copy(scene, pen, p);
  // The pen's tip, at the lower left of its icon, rests on the copy's upper right.
  const tip = { x: b.x + b.w * 0.62 - (p.x + p.w * 0.15), y: b.y + b.h * 0.4 - (p.y + p.h * 0.86) };
  const slide: Keyframe[] = [{ transform: shift({ x: 0, y: 0 }) }, { transform: shift({ x: b.x - a.x, y: b.y - a.y }) }];
  await Promise.all([
    animate(scene, before, slide, { duration: 360, easing: "ease-in-out" }),
    animate(scene, after, slide, { duration: 360, easing: "ease-in-out" }),
    animate(scene, quill, hopFrames({ x: 0, y: 0 }, tip), { duration: 420, easing: "ease-in-out" }),
  ]);
  await Promise.all([
    animate(scene, quill, scribbleFrames(tip), { duration: 760, easing: "linear" }),
    animate(scene, before, [{ opacity: 1 }, { opacity: 1, offset: 0.3 }, { opacity: 0, offset: 0.85 }, { opacity: 0 }], { duration: 760 }),
    animate(scene, after, [{ opacity: 0 }, { opacity: 0, offset: 0.3 }, { opacity: 1, offset: 0.85 }, { opacity: 1 }], { duration: 760 }),
  ]);
  if (!scene.alive()) return;
  scene.reveal(beat.reveal);
  before.remove();
  after.remove();
  await animate(scene, quill, [{ transform: shift(tip), opacity: 1 }, { transform: shift({ x: 0, y: 0 }), opacity: 0 }], {
    duration: 300,
    easing: "ease-in",
  });
  quill.remove();
}

/** A swell with a tilt, as if thinking over what was just taken in. */
async function pulse(scene: Scene, id: string) {
  const el = find(scene, id);
  if (!el) return;
  await animate(
    scene,
    el,
    [
      { transform: "scale(1) rotate(0deg)" },
      { transform: "scale(1.4) rotate(-14deg)", offset: 0.3 },
      { transform: "scale(1.25) rotate(10deg)", offset: 0.65 },
      { transform: "scale(1) rotate(0deg)" },
    ],
    { duration: 480, easing: "ease-in-out", fill: "none" },
  );
}

/**
 * Plays a plan on a figure: `box` holds the named elements, `layer` (inside `box`) receives the moving copies.
 * `setHidden` holds the keys not revealed yet; `onStage` follows stage beats. Replacing the plan stops the old one.
 */
export function useMotionPlan(
  plan: Plan | null,
  boxRef: RefObject<HTMLElement | null>,
  layerRef: RefObject<HTMLElement | null>,
  setHidden: Dispatch<SetStateAction<ReadonlySet<string>>>,
  onStage?: (n: number) => void,
) {
  // A new onStage on each render must not restart the plan, so the playing plan reads the latest one from a ref.
  const stageRef = useRef(onStage);
  useEffect(() => {
    stageRef.current = onStage;
  });
  useEffect(() => {
    const box = boxRef.current;
    const layer = layerRef.current;
    if (!plan || !box || !layer) return;
    let alive = true;
    const scene: Scene = {
      box,
      layer,
      tempo: plan.tempo ?? 1,
      animations: [],
      alive: () => alive,
      // The target appears in the same frame the moving copy is removed.
      reveal: (key) =>
        flushSync(() =>
          setHidden((current) => {
            const next = new Set(current);
            next.delete(key);
            return next;
          }),
        ),
    };
    const play = async () => {
      for (const beat of plan.beats) {
        if (beat.kind === "wait") await wait(beat.ms * scene.tempo);
        else if (beat.kind === "stage") flushSync(() => stageRef.current?.(beat.n));
        else if (beat.kind === "show") scene.reveal(beat.key);
        else if (beat.kind === "pulse") await pulse(scene, beat.el);
        else if (beat.kind === "run") await run(scene, beat);
        else if (beat.kind === "rewrite") await rewrite(scene, beat);
        else {
          await fly(scene, beat);
          if (!alive) return;
          if (beat.show) scene.reveal(beat.show);
          layer.replaceChildren();
        }
        if (!alive) return;
      }
    };
    // Leaving the plan cancels its animations, which rejects; whoever replaced the plan has already reset the figure.
    play().catch(() => {});
    return () => {
      alive = false;
      for (const animation of scene.animations) animation.cancel();
      layer.replaceChildren();
    };
  }, [plan, boxRef, layerRef, setHidden]);
}

/**
 * Plays a step's plan when the reader moves forward onto the step; moving back shows the step as it ends. What the
 * plan will reveal is hidden in the same render that draws the step, so nothing shows before it is acted out.
 */
export function useStepMotion(step: number, planOf: (step: number) => Plan | null | undefined) {
  const boxRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const [drawnStep, setDrawnStep] = useState(step);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [hidden, setHidden] = useState(NOTHING);
  const [stage, setStage] = useState<number | null>(null);

  if (step !== drawnStep) {
    const next = step > drawnStep && !reducedMotion ? (planOf(step) ?? null) : null;
    setDrawnStep(step);
    setPlan(next);
    setHidden(next ? new Set(next.hide) : NOTHING);
    setStage(next?.stage ?? null);
  }

  useMotionPlan(plan, boxRef, layerRef, setHidden, setStage);
  return { boxRef, layerRef, hidden, stage };
}

/**
 * Plays a plan the first time most of the figure is on screen, and again when `replay` is called. With reduced motion
 * the figure stands as the plan leaves it and there is nothing to replay. `plan` must be the same object each render.
 */
export function usePlayOnView(plan: Plan) {
  const figureRef = useRef<HTMLElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const [playing, setPlaying] = useState<Plan | null>(null);
  const [hidden, setHidden] = useState(NOTHING);
  const played = useRef(false);
  useMotionPlan(playing, boxRef, layerRef, setHidden);

  const play = useCallback(() => {
    played.current = true;
    // A new object restarts the plan even when it is already playing.
    setPlaying({ ...plan });
    setHidden(new Set(plan.hide));
  }, [plan]);

  useEffect(() => {
    const figure = figureRef.current;
    if (!figure || reducedMotion || played.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting) || played.current) return;
        observer.disconnect();
        play();
      },
      { threshold: 0.6 },
    );
    observer.observe(figure);
    return () => observer.disconnect();
  }, [reducedMotion, play]);

  return { figureRef, boxRef, layerRef, hidden, replay: reducedMotion ? null : play };
}
