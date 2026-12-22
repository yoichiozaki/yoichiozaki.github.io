"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * A scroll-driven walkthrough: paragraphs, and beside them (above them on narrow screens) a figure that stays in view
 * and shows the state the current paragraph describes. The prose stays in the MDX, one <WalkthroughStep id="...">
 * per paragraph inside the component that wraps <Walkthrough>.
 */

/** One paragraph of a walkthrough; its prose comes from the MDX. */
export function WalkthroughStep({ id, children }: { id: string; children?: ReactNode }) {
  return (
    <section
      data-walkthrough-step={id}
      className="group flex min-h-[58svh] items-start pt-3 lg:min-h-[78svh] lg:items-center lg:pt-0"
    >
      <div className="w-full rounded-xl border border-border bg-background px-4 opacity-50 transition-[opacity,border-color] duration-300 motion-reduce:transition-none group-aria-[current=step]:border-accent/70 group-aria-[current=step]:opacity-100 [&>p]:my-3 [&>p]:leading-relaxed">
        {children}
      </div>
    </section>
  );
}

export function Walkthrough({
  steps,
  figure,
  children,
}: {
  /** The ids of the steps, in the order the MDX writes them. */
  steps: readonly string[];
  /** Draws the figure for the step at this index. */
  figure: (step: number) => ReactNode;
  children?: ReactNode;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(steps[0]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const sections = Array.from(root.querySelectorAll<HTMLElement>("[data-walkthrough-step]"));
    const wide = window.matchMedia("(min-width: 1024px)");
    let frame = 0;
    const update = () => {
      frame = 0;
      // A step becomes current when it reaches mid-screen beside the figure, or just below the figure on phones.
      const line = window.innerHeight * (wide.matches ? 0.5 : 0.72);
      let index = 0;
      sections.forEach((section, i) => {
        if (section.getBoundingClientRect().top <= line) index = i;
      });
      sections.forEach((section, i) => {
        if (i === index) section.setAttribute("aria-current", "step");
        else section.removeAttribute("aria-current");
      });
      const id = sections[index]?.dataset.walkthroughStep;
      if (id && steps.includes(id)) setCurrent(id);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [steps]);

  return (
    <div
      ref={rootRef}
      className="relative left-1/2 my-10 -translate-x-1/2"
      style={{ width: "max(100%, min(1080px, calc(100vw - 2rem)))" }}
    >
      <div className="lg:grid lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:gap-8">
        <div className="not-prose sticky top-16 z-10 bg-background pb-2 pt-2 lg:order-2 lg:top-20 lg:self-start lg:bg-transparent lg:pb-0 lg:pt-0">
          {figure(steps.indexOf(current))}
        </div>
        <div className="lg:order-1">
          {children}
          <div aria-hidden className="h-[6svh] lg:h-[12svh]" />
        </div>
      </div>
    </div>
  );
}
