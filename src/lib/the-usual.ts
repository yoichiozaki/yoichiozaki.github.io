// Only what comes out on paper costs money. Private messages and coffee are separate.
const alreadyHere = ["already", "here", "stop"] as const;

export const seats = [
  {
    id: "sumi",
    choices: [
      {
        id: "pronoun", ink: ["me"],
        choices: [{ id: "rain", ink: ["stop"] }, { id: "porter", ink: ["stop"] }],
      },
      {
        id: "wait",
        choices: [{ id: "late", ink: alreadyHere }, { id: "absent", ink: alreadyHere }],
      },
    ],
  },
  {
    id: "seven",
    choices: [
      {
        id: "private",
        choices: [{ id: "refill", ink: ["more"] }, { id: "ring", ink: ["stop"] }],
      },
      {
        id: "public", ink: ["yes"],
        choices: [{ id: "knock" }, { id: "coin" }],
      },
    ],
  },
  {
    id: "owner",
    choices: [
      {
        id: "bill", ink: ["daily"],
        choices: [{ id: "double", ink: ["at", "three"] }, { id: "hour" }],
      },
      {
        id: "treat",
        choices: [{ id: "request" }, { id: "cancel" }],
      },
    ],
  },
] as const;

export type Seat = (typeof seats)[number];
type Branch = Seat["choices"][number];
export type Ending = Branch["choices"][number];
export type Decision = Seat | Branch;
export type Choice = Branch | Ending;
export type Scene = Seat | Choice;

export function receipt(path: readonly Scene[]) {
  const words = path.flatMap((page) => "ink" in page ? page.ink : []);
  return { words, yen: words.length * 100 };
}

export function endings(scene: Scene): Ending[] {
  return "choices" in scene ? scene.choices.flatMap(endings) : [scene];
}

export function visitCard(read: ReadonlySet<Ending>) {
  const counts = seats.map((seat) => endings(seat).filter((end) => read.has(end)).length);
  return { counts, canTurn: counts.every((n) => n > 0) };
}
