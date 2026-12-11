/*
 * Icons shared by the figures of the agent-optimizer-anatomy post: an example is a sheet of paper, a configuration a
 * panel of sliders (grey for the baseline, purple once rewritten), a result a check or a cross, the reflector a pen.
 * Elements that animations move carry data-motion-el (see figure-motion.ts).
 */

export const FADE = "transition-[opacity,transform,background-color,border-color,box-shadow] duration-500 motion-reduce:transition-none";
export const RING = "ring-2 ring-accent ring-offset-1 ring-offset-background";

export type DocTone = "neutral" | "feedback" | "comparison";
export const DOC_TONE: Record<DocTone, string> = {
  neutral: "fill-stone-300 stroke-stone-400 dark:fill-stone-600 dark:stroke-stone-400",
  feedback: "fill-[#e4cc98] stroke-[#a6874c] dark:fill-[#c9aa6a] dark:stroke-[#ead6a8]",
  comparison: "fill-[#a9c3df] stroke-[#5b80a8] dark:fill-[#7f9fc2] dark:stroke-[#bcd0e6]",
};
export const DOC_SIZE = {
  lg: "h-[19px] w-[15px] lg:h-[22px] lg:w-[17px]",
  md: "h-[15px] w-3 lg:h-[17px] lg:w-[13px]",
  /** Fits a column of a 25-column row on a phone. */
  cell: "h-[14px] w-[11px] sm:h-[18px] sm:w-[14px]",
  xs: "h-[10px] w-2",
};

/** One example (one expense report to review), drawn as a sheet of paper; comparison examples carry their number. */
export function ExampleIcon({
  tone,
  label,
  ring = false,
  size = "lg",
  el,
}: {
  tone: DocTone;
  label?: number;
  ring?: boolean;
  size?: keyof typeof DOC_SIZE;
  /** Names the sheet for the animations (data-motion-el). */
  el?: string;
}) {
  return (
    <span aria-hidden data-motion-el={el} className={`inline-flex shrink-0 rounded-[3px] ${ring ? RING : ""} ${FADE}`}>
      <svg viewBox="0 0 14 18" className={`${DOC_SIZE[size]} ${DOC_TONE[tone]}`}>
        <path d="M2.2.7h6.6l4.5 4.5v10.6a1.5 1.5 0 0 1-1.5 1.5H2.2a1.5 1.5 0 0 1-1.5-1.5V2.2A1.5 1.5 0 0 1 2.2.7z" strokeWidth="1" />
        <path d="M8.8.7v4.5h4.5" fill="none" strokeWidth="1" />
        {label !== undefined ? (
          <text x="7" y="14.6" textAnchor="middle" fontSize="8.5" fontWeight="700" className="fill-[#1d3654] stroke-none dark:fill-[#0f1f33]">
            {label}
          </text>
        ) : size !== "xs" ? (
          <path d="M3.6 9h6.8M3.6 11.6h6.8M3.6 14.2h4.2" fill="none" strokeWidth="1.1" strokeLinecap="round" className="stroke-white/85 dark:stroke-black/35" />
        ) : null}
      </svg>
    </span>
  );
}

/**
 * The result of one example: a check when solved, a cross when not, a dashed circle before it is run.
 * A result that is not shown yet keeps the dashed circle; when shown, the mark pops in.
 */
export function ResultIcon({
  solved,
  ring = false,
  shown = true,
  el,
}: {
  solved: boolean | null;
  ring?: boolean;
  shown?: boolean;
  el?: string;
}) {
  const visible = solved !== null && shown;
  return (
    <span aria-hidden data-motion-el={el} className={`relative inline-flex shrink-0 rounded-full ${ring ? RING : ""} ${FADE}`}>
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 lg:h-4 lg:w-4">
        <circle
          cx="8"
          cy="8"
          r="6.6"
          fill="none"
          strokeWidth="1.2"
          strokeDasharray="2.2 2"
          className={`stroke-muted-foreground/50 transition-opacity duration-200 motion-reduce:transition-none ${visible ? "opacity-0" : "opacity-100"}`}
        />
      </svg>
      {solved !== null && (
        <svg
          viewBox="0 0 16 16"
          className={`absolute inset-0 h-3.5 w-3.5 transition-[opacity,scale] duration-300 ease-out motion-reduce:transition-none lg:h-4 lg:w-4 ${
            visible ? "scale-100 opacity-100" : "scale-50 opacity-0"
          }`}
        >
          {solved ? (
            <>
              <circle cx="8" cy="8" r="7.2" className="fill-[#5f9a76] dark:fill-[#86ad93]" />
              <path d="M4.7 8.4l2.2 2.2 4.4-4.7" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="stroke-white dark:stroke-[#15241b]" />
            </>
          ) : (
            <>
              <circle cx="8" cy="8" r="6.6" fill="none" strokeWidth="1.2" className="stroke-muted-foreground/60" />
              <path d="M5.9 5.9l4.2 4.2M10.1 5.9l-4.2 4.2" fill="none" strokeWidth="1.4" strokeLinecap="round" className="stroke-muted-foreground/80" />
            </>
          )}
        </svg>
      )}
    </span>
  );
}

/** A configuration (instructions, skills, tool descriptions), drawn as a panel of sliders: grey for the baseline, purple once rewritten. */
export function ConfigIcon({ rewritten }: { rewritten: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0 lg:h-4 lg:w-4">
      <rect x=".6" y=".6" width="14.8" height="14.8" rx="3.6" className={rewritten ? "fill-[#8a72b5] dark:fill-[#a996d4]" : "fill-stone-500 dark:fill-stone-400"} />
      <path d="M3.6 4.9h8.8M3.6 8h8.8M3.6 11.1h8.8" fill="none" strokeWidth="1.1" strokeLinecap="round" className="stroke-white/70 dark:stroke-black/40" />
      <circle cx="6" cy="4.9" r="1.7" className="fill-white dark:fill-[#1c1a18]" />
      <circle cx="10.4" cy="8" r="1.7" className="fill-white dark:fill-[#1c1a18]" />
      <circle cx="7.4" cy="11.1" r="1.7" className="fill-white dark:fill-[#1c1a18]" />
    </svg>
  );
}

/**
 * Where a configuration goes in a round: a dashed square until the configuration is there, then its icon.
 * The animations name slots with `el` and fly configurations into them.
 */
export function ConfigSlot({ rewritten, filled, el }: { rewritten: boolean; filled: boolean; el?: string }) {
  return (
    <span aria-hidden data-motion-el={el} className="relative inline-flex shrink-0">
      <svg viewBox="0 0 16 16" className={`h-3.5 w-3.5 lg:h-4 lg:w-4 ${filled ? "opacity-0" : "opacity-100"}`}>
        <rect x="1.2" y="1.2" width="13.6" height="13.6" rx="3.2" fill="none" strokeWidth="1.2" strokeDasharray="2.2 2" className="stroke-muted-foreground/50" />
      </svg>
      <span data-motion-icon className={`absolute inset-0 inline-flex ${filled ? "opacity-100" : "opacity-0"}`}>
        <ConfigIcon rewritten={rewritten} />
      </span>
    </span>
  );
}

/** The reflector, which rewrites one part of the parent's configuration. */
export function PenIcon() {
  return (
    <svg aria-hidden viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0 lg:h-4 lg:w-4">
      <path d="M11 1.9l3.1 3.1-7.9 7.9-3.9.9.9-3.9z" strokeWidth="1.3" strokeLinejoin="round" className="fill-accent/25 stroke-accent" />
      <path d="M9.4 3.5l3.1 3.1" fill="none" strokeWidth="1.3" className="stroke-accent" />
    </svg>
  );
}

