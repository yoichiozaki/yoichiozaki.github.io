"use client";

import { useState } from "react";
import { ANSWER_YEN, YEN_PER_TOKEN } from "@/lib/forty-yen-answer";
import { fill, focus, Seen, soft, Tokens, type Copy, type ScreenProps } from "./FortyYenParts";

/**
 * The employee's screen in 「四十円の答え」: company mail. The answer arrives with everything anybody wrote on the way
 * still attached, and the other messages can be opened, too. On a wide screen the open message stands beside the list;
 * on a phone it unfolds in its place in the list.
 */

const press = `relative min-h-12 cursor-pointer rounded-md border border-[#1f5061] bg-white px-3 py-2.5 text-sm font-semibold text-[#16303b] transition-colors hover:bg-[#e6f0f1] disabled:cursor-default disabled:opacity-50 motion-reduce:transition-none sm:text-base ${focus}`;

/** What only the first message has: the attachment, the messages under it, and the box for questions. */
function Trail({ t }: { t: Copy }) {
  const c = t.staff;
  return (
    <>
      <details className="rounded-md border border-[#9db1b6] bg-[#f7f9f9]">
        <summary className={`min-h-11 cursor-pointer px-3 py-2.5 text-sm wrap-anywhere ${focus}`}>{soft(c.file)} <span className="whitespace-nowrap text-[#4c5f66]">{fill(t.tokens, { n: String(ANSWER_YEN / YEN_PER_TOKEN) })}</span></summary>
        <div className="px-3 pb-4 text-center"><Tokens words={t.answer} t={t} /></div>
      </details>
      <ol className="space-y-3 text-[0.8125rem] leading-normal" aria-label={c.trail}>
        {c.thread.map(([from, to, when, said, note], i) => (
          <li key={when + from} className="border-l-2 border-[#9db1b6] pl-3" style={{ marginLeft: `${i * 0.35}rem` }}>
            <p className="text-xs text-[#4c5f66]">{from} → {to}　<span className="whitespace-nowrap">{when}</span></p>
            <p>{said}</p>
            {note && <p className="text-xs text-[#5d7076]">{note}</p>}
          </li>
        ))}
      </ol>
      <p className="text-xs text-[#5d7076]">{c.notice}</p>
      <p className="flex flex-wrap gap-x-3 rounded-sm border border-dashed border-[#9db1b6] px-3 py-2 text-sm"><span className="font-semibold">{c.quiz}</span><span className="text-[#5d7076]">{c.quizEmpty}</span></p>
    </>
  );
}

export function StaffDesk({ read, ending, onEnd, t }: ScreenProps) {
  const c = t.staff;
  const [open, setOpen] = useState(0);
  const actions = [["reply", c.reply], ["box", c.box], ["home", c.home]] as const;
  const show = (i: number, row: HTMLElement) => {
    setOpen(i);
    // On a phone the message that closes may be above this one, and would pull it off the screen.
    if (!matchMedia("(min-width: 48rem)").matches) requestAnimationFrame(() => row.scrollIntoView({ block: "start" }));
  };
  return (
    <div role="group" aria-label={c.title} className="overflow-hidden rounded-lg border border-[#1f5061]/50 bg-[#eef3f3] text-[#16303b] shadow-xl">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 bg-[#1f5061] px-3 py-2 text-[#f7ebcd] sm:px-4">
        <span className="font-semibold">{c.app}</span>
        <span className="font-mono text-xs">{ending === "home" ? c.out : c.in}</span>
      </div>
      <div className="md:grid md:grid-cols-[15rem_minmax(0,1fr)] md:grid-rows-[repeat(7,auto)_1fr]">
        <p className="flex justify-between px-3 py-2 text-xs text-[#3f545c]"><span className="font-semibold">{c.inbox}</span><span>{c.unread}</span></p>
        <ul aria-label={c.inbox} className="md:contents">
          {c.mails.map((mail, i) => (
            <li key={mail.subject} className="md:contents">
              <button
                type="button" aria-current={i === open} onClick={(event) => show(i, event.currentTarget)}
                className={`block w-full scroll-mt-20 cursor-pointer border-t border-l-4 border-t-[#d6dfe1] py-2 pr-3 pl-2 text-left text-[0.8125rem] leading-snug transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#c4310f] md:col-start-1 ${i === open ? "border-l-[#c4310f] bg-white" : "border-l-transparent hover:bg-white/70"}`}
              >
                <span className="flex items-baseline justify-between gap-2"><span className="min-w-0 truncate font-semibold">{mail.from}</span><span className="shrink-0 font-mono text-[0.7rem] text-[#4c5f66]">{mail.time}</span></span>
                <span className="line-clamp-2">{mail.subject}</span>
              </button>
              {i === open && (
                <div role="region" aria-label={mail.subject} className="min-w-0 space-y-4 bg-white px-3 pt-1 pb-5 text-[0.9375rem] leading-relaxed sm:px-5 md:col-start-2 md:row-start-1 md:row-end-9 md:border-l md:border-[#c6d2d5] md:pt-4">
                  <div className="border-b border-[#c6d2d5] pb-2 md:pb-3">
                    <p className="text-lg leading-snug font-semibold wrap-anywhere max-md:hidden">{mail.subject}</p>
                    <p className="mt-1 text-xs text-[#4c5f66]">{mail.from} → {mail.to}</p>
                  </div>
                  <div className="space-y-1">{mail.body.map((line) => <p key={line} className="wrap-anywhere">{line}</p>)}</div>
                  {i === 0 && <Trail t={t} />}
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
      <div className="grid gap-2.5 border-t border-[#c6d2d5] bg-[#dfe8e9] p-3 sm:grid-cols-3 sm:p-4">
        {actions.map(([id, label]) => (
          <button key={id} type="button" className={`${press} ${ending === id ? "border-[#c4310f] bg-[#ffe8b0] opacity-100!" : ""}`} disabled={!!ending} onClick={() => onEnd(id)}>
            {label}<Seen when={!ending && read.has(id)} t={t} />
          </button>
        ))}
      </div>
    </div>
  );
}
