"use client";

import type { Person } from "@/lib/forty-yen-answer";
import { ChiefDesk } from "./FortyYenApproval";
import { ManagerDesk } from "./FortyYenDeck";
import { StaffDesk } from "./FortyYenMail";
import type { ScreenProps } from "./FortyYenParts";
import { DirectorDesk, PartnerDesk } from "./FortyYenTable";
import { RookieDesk } from "./FortyYenTerminal";

/**
 * The six desks of 「四十円の答え」. The higher the floor, the fewer the words: a terminal and an overflowing inbox on the
 * third, a slide editor and an approval form on the twentieth, a dinner table and a single sheet of paper on the fortieth.
 */
const desks = {
  rookie: RookieDesk, manager: ManagerDesk, partner: PartnerDesk, director: DirectorDesk, chief: ChiefDesk, staff: StaffDesk,
};

export function Desk({ person, ...props }: ScreenProps & { person: Person }) {
  const Screen = desks[person.id];
  return <Screen {...props} />;
}
