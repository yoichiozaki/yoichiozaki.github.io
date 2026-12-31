/**
 * The paths and the sums of 「四十円の答え」 (content/blog/{ja,en}/forty-yen-answer.mdx), kept apart from the screens.
 * One answer climbs the consulting firm, crosses the street, and comes down through the client, one person at a time.
 */

/** In the order the answer reaches them. */
export const people = [
  { id: "rookie", side: "firm", floor: "low", endings: ["forty", "doubt", "others"] },
  { id: "manager", side: "firm", floor: "middle", endings: ["short", "buried", "preface"] },
  { id: "partner", side: "firm", floor: "top", endings: ["aloud", "silence", "cards"] },
  { id: "director", side: "client", floor: "top", endings: ["glasses", "elsewhere", "approve"] },
  { id: "chief", side: "client", floor: "middle", endings: ["upright", "tilted", "deep"] },
  { id: "staff", side: "client", floor: "low", endings: ["home", "reply", "box"] },
] as const;

export type Person = (typeof people)[number];
export type PersonId = Person["id"];
export type EndingId = Person["endings"][number];
/** The endings the reader has seen. */
export type Read = ReadonlySet<EndingId>;

/** The windows as they stand in the two towers: top floor first, the firm on the left. */
export const windows: readonly Person[] = (["top", "middle", "low"] as const).flatMap((floor) =>
  (["firm", "client"] as const).map((side) => people.find((p) => p.floor === floor && p.side === side)!),
);

/** Whoever the answer goes to next; nobody after the last one. */
export const nextPerson = (person: Person): Person | undefined => people[people.indexOf(person) + 1];

/** A window goes dark once one of its endings has been read. */
export const isDark = (person: Person, read: Read) => person.endings.some((id) => read.has(id));
export const allDark = (read: Read) => people.every((person) => isDark(person, read));

export const YEN_PER_TOKEN = 10;
/** この / 契約 / です / 。 and, in English, In / this / contract / . */
export const ANSWER_YEN = 4 * YEN_PER_TOKEN;
export const BUDGET_YEN = 300_000_000;

/** How often the new recruit can ask 「本当にそうですか」 before the budget is gone. */
export const DOUBTS = 3;
export const doubtYen = (doubts: number) => (doubts === 0 ? ANSWER_YEN : (BUDGET_YEN / DOUBTS) * doubts);
export const doubtsFor = (yen: number) => Math.floor(yen / (BUDGET_YEN / DOUBTS));
/** Her place in a firm of 8,412, by what she has spent. Somebody's machine has been thinking for three years. */
export const rankOf = (yen: number) => [8_412, 311, 26, 2][doubtsFor(yen)];

/** The manager's courtesy knob: what the report costs at each notch. The last one uses up the budget. */
export const REPORT_YEN = [ANSWER_YEN, 90, 380, 48_000, 3_600_000, 72_000_000, BUDGET_YEN] as const;
export const COURTESY_MAX = REPORT_YEN.length - 1;
/** A page holds a thousand tokens, so the whole budget prints thirty thousand pages. */
export const pagesFor = (yen: number) => Math.max(1, Math.ceil(yen / YEN_PER_TOKEN / 1_000));
/** The answer settles in the middle of the report. The longest one is all preface, and never gets as far as the answer. */
export const answerPage = (courtesy: number) =>
  courtesy === COURTESY_MAX ? undefined : Math.ceil(pagesFor(REPORT_YEN[courtesy]) / 2);
export function reportEnding(courtesy: number): EndingId {
  if (courtesy === COURTESY_MAX) return "preface";
  return pagesFor(REPORT_YEN[courtesy]) === 1 ? "short" : "buried";
}

/** The section chief's seal: how far it bows, in degrees. */
export const BOW_MAX = 90;
/** What is customary, from the section chief up to the president, who bows to nobody. */
export const CUSTOMARY_BOW = [12, 8, 5, 3, 1, 0] as const;
export type SealEnding = "upright" | "tilted" | "deep";
export function sealEnding(bow: number): SealEnding {
  if (bow < 8) return "upright";
  return bow <= 45 ? "tilted" : "deep";
}
/** Everybody bows as is customary, until somebody starts too low: then each bows lower still, and the last seal stands on its head. */
export function bowAt(step: number, bow: number) {
  if (step === 0) return bow;
  const top = CUSTOMARY_BOW.length - 1;
  return sealEnding(bow) === "deep" ? Math.round(bow + ((180 - bow) * step) / top) : CUSTOMARY_BOW[step];
}
/** Minutes past nine at which each seal goes on. The fiscal year ends at midnight. */
export const SEAL_MINUTES: Record<SealEnding, readonly number[]> = {
  upright: [0, 1, 3, 4, 6, 7], tilted: [0, 14, 27, 39, 50, 60], deep: [0, 6, 11, 17, 22, 31],
};
export const MINUTES_LEFT = 180;
