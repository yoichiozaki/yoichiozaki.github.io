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

/** The manager's courtesy knob: what the letter costs at each notch. The last one uses up the budget. */
export const LETTER_YEN = [ANSWER_YEN, 100, 300, 48_000, 3_600_000, 72_000_000, BUDGET_YEN] as const;
/** A page holds a thousand tokens, so the whole budget prints thirty thousand pages. */
export const pagesFor = (yen: number) => Math.max(1, Math.ceil(yen / YEN_PER_TOKEN / 1_000));
export const COURTESY_MAX = LETTER_YEN.length - 1;
export function letterEnding(courtesy: number): EndingId {
  if (courtesy === COURTESY_MAX) return "preface";
  return courtesy < 2 ? "short" : "buried";
}

/** The section chief's seal: how far it bows, in degrees. */
export const BOW_MAX = 90;
export function sealEnding(bow: number): EndingId {
  if (bow < 8) return "upright";
  return bow <= 45 ? "tilted" : "deep";
}
