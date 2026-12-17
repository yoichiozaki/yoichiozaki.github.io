"use client";

import { useEffect, useRef, useState } from "react";
import { DiagramIcon, type DiagramIconName } from "./DiagramIcon";
import { ConfigIcon } from "./figure-icons";
import { NOTHING, useMotionPlan, useReducedMotion, type Beat, type Plan } from "./figure-motion";
import { stepPlayerAriaLabels } from "./interactive/stepPlayerAriaLabels";

/**
 * Chapter 10 of agent-optimizer-anatomy: what each azd command changes in the repository, the azd environment and
 * Foundry, from deploying the agent to deploying a candidate. Submitting is what the experiment recorded; the later
 * steps are read from azd's code (azure.ai.agents 1.3.0) and were not run.
 *
 * Usage in MDX: <AgentOptimizerVersionFlow />
 */

type Lang = "ja" | "en";
type Text = Record<Lang, string>;
export type Area = "repo" | "env" | "foundry";
export type Change = "added" | "changed" | "removed";
export type Evidence = "observed" | "code" | "inferred";
/** A configuration folder is drawn grey while it holds the configuration as written, purple once it holds a rewritten one. */
type Tone = "baseline" | "rewritten";

type RowDef = { area: Area; label: Text; icon: DiagramIconName | "config"; depth?: number; mono?: boolean };

const same = (text: string): Text => ({ ja: text, en: text });

export const ROWS = {
  code: { area: "repo", label: { ja: "main.py ほか", en: "main.py etc." }, icon: "code", mono: true },
  azure: { area: "repo", label: same("azure.yaml"), icon: "file", mono: true },
  configs: { area: "repo", label: same(".agent_configs/"), icon: "folder", mono: true },
  baseline: { area: "repo", label: same("baseline/"), icon: "config", depth: 1, mono: true },
  candidate: { area: "repo", label: { ja: "<候補 ID>/", en: "<candidate ID>/" }, icon: "config", depth: 1, mono: true },
  archive: { area: "repo", label: { ja: "baseline_<ジョブ ID>/", en: "baseline_<job ID>/" }, icon: "config", depth: 1, mono: true },
  "env-version": { area: "env", label: same("…_VERSION"), icon: "env", mono: true },
  "env-job": { area: "env", label: same("…_OPTIMIZATION_JOB_ID"), icon: "env", mono: true },
  "env-candidate": { area: "env", label: same("…_OPTIMIZATION_CANDIDATE_ID"), icon: "env", mono: true },
  "version-n": { area: "foundry", label: { ja: "バージョン n", en: "Version n" }, icon: "version" },
  job: { area: "foundry", label: { ja: "最適化ジョブ", en: "Optimization job" }, icon: "optimizer" },
  drafts: { area: "foundry", label: { ja: "ドラフト版（試行ごとに 1 つ）", en: "Draft versions (one per trial)" }, icon: "version" },
  "version-next": { area: "foundry", label: { ja: "バージョン n+1", en: "Version n+1" }, icon: "version" },
  "next-job": { area: "foundry", label: { ja: "次の最適化ジョブ", en: "Next optimization job" }, icon: "optimizer" },
  "version-direct": { area: "foundry", label: { ja: "バージョン n+1", en: "Version n+1" }, icon: "version" },
} satisfies Record<string, RowDef>;
export type RowId = keyof typeof ROWS;

/** What a row shows: a note under its name, a value after it (environment variables) and, for configurations, a tone. */
type Look = { note?: Text; value?: Text; tone?: Tone };
/** A row at one step; a changed row shows `before` until its change is acted out. */
export type Row = Look & { id: RowId; change?: Change; before?: Look };

const NOTE = {
  code: { ja: "エージェントのコード", en: "The agent's code" },
  azure: { ja: "環境変数に OPTIMIZATION_LOCAL_DIR", en: "Env: OPTIMIZATION_LOCAL_DIR" },
  azureApplied: { ja: "＋ OPTIMIZATION_CANDIDATE_ID", en: "+ OPTIMIZATION_CANDIDATE_ID" },
  written: { ja: "metadata.yaml に temperature: 0", en: "metadata.yaml has temperature: 0" },
  rewritten: { ja: "metadata.yaml を 4 項目で書き直し", en: "metadata.yaml rewritten with four keys" },
  advanced: { ja: "中身は <候補 ID>/ の写し", en: "Now a copy of <candidate ID>/" },
  rewrittenAgain: { ja: "metadata.yaml をまた書き直し", en: "metadata.yaml rewritten again" },
  candidate: { ja: "候補の設定（temperature なし）", en: "The candidate (no temperature)" },
  archive: { ja: "前のベースライン", en: "The previous baseline" },
  versionN: { ja: "作業フォルダーの zip。残るのはハッシュだけ", en: "A zip of the working folder, kept as its hash" },
  job: { ja: "対象は n。ベースラインとデータセットの版を記録", en: "Targets n; records the baseline and dataset versions" },
  promoted: { ja: "候補の昇格を記録", en: "Records the candidate's promotion" },
  drafts: { ja: "n の写し。設定は Resolver から", en: "Copies of n; configuration from the Resolver" },
  versionNext: { ja: "baseline/ と <候補 ID>/ が入り、<候補 ID>/ を読む", en: "Holds both folders; reads <candidate ID>/" },
  nextJob: { ja: "対象は n+1。新しい baseline/ から", en: "Targets n+1, from the new baseline/" },
  versionDirect: { ja: "n の定義＋OPTIMIZATION_CONFIG", en: "n's definition + OPTIMIZATION_CONFIG" },
} satisfies Record<string, Text>;

const VALUE = {
  n: same("n"),
  next: same("n+1"),
  job: { ja: "<ジョブ ID>", en: "<job ID>" },
  nextJob: { ja: "<次のジョブ ID>", en: "<next job ID>" },
  candidate: { ja: "<候補 ID>", en: "<candidate ID>" },
} satisfies Record<string, Text>;

export type FlowStep = {
  id: string;
  tab: Text;
  /** The azd command, or (for the step azd runs by itself) a description of it. */
  command: Text;
  isCommand: boolean;
  evidence: Evidence[];
  text: Text;
  git: Text;
  rows: Row[];
  /** What moves where while the step's changes appear. */
  beats: Beat[];
};

const fly = (from: RowId[], to: RowId, show: RowId, motion: "wind" | "drop" = "drop"): Beat => ({
  kind: "fly",
  from: from.map((id) => `icon:${id}`),
  to: from.map(() => `icon:${to}`),
  motion,
  show,
});
const settle = (id: RowId): Beat[] => [{ kind: "pulse", el: `icon:${id}` }, { kind: "show", key: id }];
const gap: Beat = { kind: "wait", ms: 260 };

const code: Row = { id: "code", note: NOTE.code };
const configs: Row = { id: "configs" };
const azure: Row = { id: "azure", note: NOTE.azure };
const azureApplied: Row = { id: "azure", note: NOTE.azureApplied };
const baselineRewritten: Row = { id: "baseline", note: NOTE.rewritten, tone: "baseline" };
const candidate: Row = { id: "candidate", note: NOTE.candidate, tone: "rewritten" };
const versionN: Row = { id: "version-n", note: NOTE.versionN };
const job: Row = { id: "job", note: NOTE.job };
const drafts: Row = { id: "drafts", note: NOTE.drafts };
const envVersion: Row = { id: "env-version", value: VALUE.n };
const envJob: Row = { id: "env-job", value: VALUE.job };

export const FLOW_STEPS: FlowStep[] = [
  {
    id: "before",
    tab: { ja: "最適化の前", en: "Before" },
    command: same("azd deploy"),
    isCommand: true,
    evidence: ["observed"],
    text: {
      ja: "コードと設定をコミットしてから、デプロイする。バージョンに残るのは zip のハッシュだけなので、どのコミットをバージョン n にしたかは自分で記録する。",
      en: "Commit the code and the configuration, then deploy. A version keeps only the hash of its zip, so record yourself which commit became version n.",
    },
    git: { ja: "デプロイしたコミットとバージョン n の対応を残す", en: "Record which commit became version n" },
    rows: [
      code,
      azure,
      configs,
      { id: "baseline", note: NOTE.written, tone: "baseline" },
      { ...envVersion, change: "added" },
      { ...versionN, change: "added" },
    ],
    beats: [gap, fly(["code", "configs"], "version-n", "version-n", "wind"), gap, fly(["version-n"], "env-version", "env-version")],
  },
  {
    id: "submit",
    tab: { ja: "投入", en: "Submit" },
    command: same("azd ai agent optimize"),
    isCommand: true,
    evidence: ["observed"],
    text: {
      ja: "ジョブは、手元の baseline/ をベースラインにして、バージョン n を評価する。投入が受け付けられると、azd は baseline/metadata.yaml を書き直し、ジョブ ID を azd の環境に記録する。",
      en: "The job evaluates version n with the local baseline/ as its baseline. Once the job is accepted, azd rewrites baseline/metadata.yaml and records the job ID in the azd environment.",
    },
    git: { ja: "書き直された baseline/ をコミットし、メッセージにジョブ ID を書く", en: "Commit the rewritten baseline/, with the job ID in the message" },
    rows: [
      code,
      azure,
      configs,
      { ...baselineRewritten, change: "changed", before: { note: NOTE.written, tone: "baseline" } },
      envVersion,
      { ...envJob, change: "added" },
      versionN,
      { ...job, change: "added" },
      { ...drafts, change: "added" },
    ],
    beats: [
      gap,
      fly(["baseline"], "job", "job"),
      gap,
      fly(["job"], "env-job", "env-job"),
      ...settle("baseline"),
      fly(["version-n"], "drafts", "drafts"),
    ],
  },
  {
    id: "apply",
    tab: { ja: "適用", en: "Apply" },
    command: { ja: "azd ai agent optimize apply --candidate <候補 ID>", en: "azd ai agent optimize apply --candidate <candidate ID>" },
    isCommand: true,
    evidence: ["code"],
    text: {
      ja: "候補の設定を <候補 ID>/ に書き出し、azure.yaml の環境変数でその候補を指す。画面に出る差分は指示文だけである。",
      en: "Writes the candidate to <candidate ID>/ and points azure.yaml's environment variables at it. The diff it prints covers the instructions only.",
    },
    git: { ja: "プルリクエストにして、tools.json とスキルの差分も読む", en: "Open a pull request and review tools.json and the skills too" },
    rows: [
      code,
      { ...azureApplied, change: "changed", before: { note: NOTE.azure } },
      configs,
      baselineRewritten,
      { ...candidate, change: "added" },
      envVersion,
      envJob,
      { id: "env-candidate", value: VALUE.candidate, change: "added" },
      versionN,
      job,
      drafts,
    ],
    beats: [gap, fly(["job"], "candidate", "candidate"), ...settle("azure"), fly(["candidate"], "env-candidate", "env-candidate")],
  },
  {
    id: "deploy",
    tab: { ja: "デプロイ", en: "Deploy" },
    command: same("azd deploy"),
    isCommand: true,
    evidence: ["code"],
    text: {
      ja: "作業フォルダーから zip を作り、バージョン n+1 にする。エージェントは、azure.yaml の環境変数に従って <候補 ID>/ を読む。",
      en: "Zips the working folder into version n+1. Following azure.yaml's environment variables, the agent reads <candidate ID>/.",
    },
    git: { ja: "プルリクエストをマージしたコミットからデプロイする", en: "Deploy from the commit that merged the pull request" },
    rows: [
      code,
      azureApplied,
      configs,
      baselineRewritten,
      candidate,
      { id: "env-version", value: VALUE.next, change: "changed", before: { value: VALUE.n } },
      envJob,
      { id: "env-candidate", value: VALUE.candidate },
      versionN,
      job,
      drafts,
      { id: "version-next", note: NOTE.versionNext, change: "added" },
    ],
    beats: [
      gap,
      fly(["code", "configs", "baseline", "candidate"], "version-next", "version-next", "wind"),
      gap,
      fly(["version-next"], "env-version", "env-version"),
    ],
  },
  {
    id: "promote",
    tab: { ja: "デプロイのあと", en: "After deploying" },
    command: { ja: "azd deploy の後処理", en: "azd deploy's post-deploy step" },
    isCommand: false,
    evidence: ["code"],
    text: {
      ja: "候補の昇格をジョブに知らせ、<候補 ID>/ を baseline/ に写す。前の baseline/ は baseline_<ジョブ ID>/ として残り、azd の環境の候補 ID は消える。",
      en: "Reports the promotion to the job and copies <candidate ID>/ into baseline/. The old baseline/ stays as baseline_<job ID>/, and the candidate ID leaves the azd environment.",
    },
    git: { ja: "書き換わった baseline/ と baseline_<ジョブ ID>/ をコミットする", en: "Commit the new baseline/ and baseline_<job ID>/" },
    rows: [
      code,
      azureApplied,
      configs,
      { id: "baseline", note: NOTE.advanced, tone: "rewritten", change: "changed", before: { note: NOTE.rewritten, tone: "baseline" } },
      candidate,
      { id: "archive", note: NOTE.archive, tone: "baseline", change: "added" },
      { id: "env-version", value: VALUE.next },
      envJob,
      { id: "env-candidate", value: VALUE.candidate, change: "removed" },
      versionN,
      { id: "job", note: NOTE.promoted, change: "changed", before: { note: NOTE.job } },
      drafts,
      { id: "version-next", note: NOTE.versionNext },
    ],
    beats: [
      gap,
      fly(["version-next"], "job", "job"),
      gap,
      fly(["baseline"], "archive", "archive"),
      fly(["candidate"], "baseline", "baseline"),
      { kind: "wait", ms: 200 },
      { kind: "show", key: "env-candidate" },
    ],
  },
  {
    id: "resubmit",
    tab: { ja: "次の投入", en: "Next submit" },
    command: same("azd ai agent optimize"),
    isCommand: true,
    evidence: ["code"],
    text: {
      ja: "次の最適化は、新しい baseline/ から始まり、バージョン n+1 を評価する。baseline/metadata.yaml は、投入のたびに書き直される。",
      en: "The next optimization starts from the new baseline/ and evaluates version n+1. Every submission rewrites baseline/metadata.yaml.",
    },
    git: { ja: "最初の投入と同じく、書き直しをコミットする", en: "As after the first submission, commit the rewrite" },
    rows: [
      code,
      azureApplied,
      configs,
      { id: "baseline", note: NOTE.rewrittenAgain, tone: "rewritten", change: "changed", before: { note: NOTE.advanced, tone: "rewritten" } },
      candidate,
      { id: "archive", note: NOTE.archive, tone: "baseline" },
      { id: "env-version", value: VALUE.next },
      { id: "env-job", value: VALUE.nextJob, change: "changed", before: { value: VALUE.job } },
      versionN,
      { id: "job", note: NOTE.promoted },
      drafts,
      { id: "version-next", note: NOTE.versionNext },
      { id: "next-job", note: NOTE.nextJob, change: "added" },
    ],
    beats: [gap, fly(["baseline"], "next-job", "next-job"), gap, fly(["next-job"], "env-job", "env-job"), ...settle("baseline")],
  },
  {
    id: "direct",
    tab: { ja: "別の道：直接デプロイ", en: "Instead: direct deploy" },
    command: { ja: "azd ai agent optimize deploy --candidate <候補 ID>", en: "azd ai agent optimize deploy --candidate <candidate ID>" },
    isCommand: true,
    evidence: ["code", "inferred"],
    text: {
      ja: "投入のあと、適用とデプロイの代わりにこれを使うと、Foundry にだけ新しいバージョンができる。リポジトリーと azd の環境は変わらない。",
      en: "Run after submitting, in place of apply and deploy, it creates a new version in Foundry only. The repository and the azd environment stay as they were.",
    },
    git: {
      ja: "コミットするものがない。次に azd deploy すると、候補の設定は消えると考えられる",
      en: "There is nothing to commit; the next azd deploy would likely drop the candidate",
    },
    rows: [
      code,
      azure,
      configs,
      baselineRewritten,
      envVersion,
      envJob,
      versionN,
      { id: "job", note: NOTE.promoted, change: "changed", before: { note: NOTE.job } },
      drafts,
      { id: "version-direct", note: NOTE.versionDirect, change: "added" },
    ],
    beats: [gap, fly(["job"], "version-direct", "version-direct"), gap, fly(["version-direct"], "job", "job")],
  },
];

/** The animation of a step: the rows it changes start in their earlier state and change as the beats reach them. */
export function flowPlan(index: number): Plan {
  const step = FLOW_STEPS[index];
  return { hide: step.rows.filter((row) => row.change).map((row) => row.id), beats: step.beats };
}

const TEXT = {
  ja: {
    caption: "azd のコマンドごとに、リポジトリー、azd の環境、Foundry で変わるもの",
    steps: "表示する段階",
    areas: {
      repo: { title: "リポジトリー", sub: "git で管理する" },
      env: { title: "azd の環境", sub: ".azure/<環境名>/.env（git の外）" },
      foundry: { title: "Foundry", sub: "エージェントのバージョンと最適化ジョブ" },
    },
    envNote: "名前はどれも AGENT_<サービス名>_ で始まる",
    evidence: { observed: "実験で記録", code: "コードから", inferred: "推測を含む" },
    git: "git では",
    legend: { added: "新しくできたもの", changed: "書き換わったもの", removed: "消えたもの" },
    change: { added: "（新しくできた）", changed: "（書き換わった）", removed: "（消えた）" },
    note: "「最適化の前」と「投入」は実験で記録したこと。「適用」から先と「直接デプロイ」は azd のコード（azure.ai.agents 1.3.0。1.4.0 でも同じ）から読んだことで、実行はしていない。n は、投入のときにデプロイしてあったバージョンの番号。",
  },
  en: {
    caption: "What each azd command changes in the repository, the azd environment and Foundry",
    steps: "Step shown",
    areas: {
      repo: { title: "Repository", sub: "Tracked in git" },
      env: { title: "azd environment", sub: ".azure/<env>/.env (not in git)" },
      foundry: { title: "Foundry", sub: "Agent versions and optimization jobs" },
    },
    envNote: "Every name starts with AGENT_<service>_",
    evidence: { observed: "Recorded in the experiment", code: "From the code", inferred: "Includes inference" },
    git: "In git",
    legend: { added: "New", changed: "Rewritten", removed: "Removed" },
    change: { added: " (new)", changed: " (rewritten)", removed: " (removed)" },
    note: "Before and Submit are what the experiment recorded. Apply and the steps after it, and the direct deploy, are read from azd's code (azure.ai.agents 1.3.0, unchanged in 1.4.0) and were not run. n is the version deployed when the job was submitted.",
  },
};

/** How long autoplay stays on a step once its animation has finished, to read its text. */
const STEP_MS = 4500;
const ICON = "h-3.5 w-3.5 text-[#5b80a8] dark:text-[#a9c3df]";
const EVIDENCE_LOOK: Record<Evidence, string> = {
  observed: "border-[#5f9a76]/60 text-[#3f7556] dark:border-[#86ad93]/60 dark:text-[#a9cdb4]",
  code: "border-[#5b80a8]/60 text-[#46698f] dark:border-[#a9c3df]/60 dark:text-[#bcd0e6]",
  inferred: "border-[#a6874c]/60 text-[#86692f] dark:border-[#ead6a8]/60 dark:text-[#ead6a8]",
};
const CHANGE_LOOK: Record<Change, string> = {
  added: "border-[#5f9a76] bg-[#5f9a76]/10 dark:border-[#86ad93] dark:bg-[#86ad93]/10",
  changed: "border-[#c19a4e] bg-[#e4cc98]/25 dark:border-[#c9aa6a] dark:bg-[#c9aa6a]/15",
  removed: "border-stone-400 dark:border-stone-500",
};

export function AgentOptimizerVersionFlow({ locale, initialStep = 0 }: { locale: string; initialStep?: number }) {
  const lang: Lang = locale === "en" ? "en" : "ja";
  const t = TEXT[lang];
  const aria = stepPlayerAriaLabels(lang);
  const figureRef = useRef<HTMLElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const [index, setIndex] = useState(initialStep);
  const [playing, setPlaying] = useState(false);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [hidden, setHidden] = useState(NOTHING);
  useMotionPlan(plan, boxRef, layerRef, setHidden);

  const touched = useRef(false);
  const show = (next: number, animate: boolean) => {
    touched.current = true;
    setIndex(next);
    const motion = animate && !reducedMotion ? flowPlan(next) : null;
    setPlan(motion);
    setHidden(motion ? new Set(motion.hide) : NOTHING);
  };

  // Autoplay moves on once a step's animation has finished and its text has had time, and stops at the last step.
  useEffect(() => {
    if (!playing || hidden.size > 0) return;
    const timer = setTimeout(() => {
      if (index + 1 >= FLOW_STEPS.length) setPlaying(false);
      else show(index + 1, true);
    }, STEP_MS);
    return () => clearTimeout(timer);
  });

  // The first time most of the figure is on screen, it acts out the step on show (unless the reader already moved).
  useEffect(() => {
    const figure = figureRef.current;
    if (!figure || reducedMotion || touched.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting) || touched.current) return;
        touched.current = true;
        observer.disconnect();
        const motion = flowPlan(index);
        setPlan(motion);
        setHidden(new Set(motion.hide));
      },
      { threshold: 0.5 },
    );
    observer.observe(figure);
    return () => observer.disconnect();
  }, [reducedMotion, index]);

  const step = FLOW_STEPS[index];
  const rows = (area: Area) => step.rows.filter((row) => ROWS[row.id].area === area);
  const go = (next: number) => {
    setPlaying(false);
    show(Math.max(0, Math.min(FLOW_STEPS.length - 1, next)), true);
  };
  const toggle = () => {
    if (playing) setPlaying(false);
    else {
      // Playing from the last step starts over.
      show(index + 1 >= FLOW_STEPS.length ? 0 : index, true);
      setPlaying(true);
    }
  };

  const panel = (area: Area) => (
    <section className="rounded-lg border border-border/80 bg-muted/30 px-3 py-2.5">
      <p className="text-xs font-semibold text-foreground">{t.areas[area].title}</p>
      <p className="font-mono text-[10.5px] leading-snug text-muted-foreground">{t.areas[area].sub}</p>
      <ul className="mt-2 space-y-1">
        {rows(area).map((row) => (
          <FlowRow key={row.id} row={row} lang={lang} pending={hidden.has(row.id)} changeLabel={row.change ? t.change[row.change] : ""} />
        ))}
      </ul>
      {area === "env" && <p className="mt-1.5 text-[10.5px] leading-snug text-muted-foreground">{t.envNote}</p>}
    </section>
  );

  return (
    <figure ref={figureRef} className="not-prose my-8">
      <div className="rounded-xl border border-border bg-background px-4 py-4 sm:px-5">
        {/* The controls sit above the panels, whose height changes from step to step, so that they stay put. */}
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <div role="group" aria-label={t.steps} className="flex flex-wrap gap-1.5">
            {FLOW_STEPS.map((item, i) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={i === index}
                onClick={() => go(i)}
                className={`rounded-md border px-2 py-0.5 text-xs transition-colors ${
                  i === index ? "border-foreground text-foreground" : "border-border text-muted-foreground hover:border-muted-foreground"
                } ${item.id === "direct" ? "border-dashed" : ""}`}
              >
                {item.tab[lang]}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => go(index - 1)}
              disabled={index === 0}
              aria-label={aria.backward}
              className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-30"
            >
              <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button
              type="button"
              onClick={toggle}
              aria-label={playing ? aria.pause : aria.play}
              className="rounded-md bg-accent p-1.5 text-accent-foreground transition-colors hover:bg-accent/90"
            >
              {playing ? (
                <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
                  <rect x="6" y="4" width="4" height="16" rx="1" />
                  <rect x="14" y="4" width="4" height="16" rx="1" />
                </svg>
              ) : (
                <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
                  <path d="M8 5v14l11-7z" />
                </svg>
              )}
            </button>
            <button
              type="button"
              onClick={() => go(index + 1)}
              disabled={index === FLOW_STEPS.length - 1}
              aria-label={aria.forward}
              className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-30"
            >
              <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 5l7 7-7 7" />
              </svg>
            </button>
            <span className="ml-0.5 text-xs tabular-nums text-muted-foreground">
              {index + 1} / {FLOW_STEPS.length}
            </span>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1.5">
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <DiagramIcon name="cli" className={ICON} />
            {step.isCommand ? (
              <code className="[overflow-wrap:anywhere] rounded bg-muted px-1.5 py-0.5 font-mono text-[11.5px] text-foreground">{step.command[lang]}</code>
            ) : (
              <span className="text-xs text-foreground">{step.command[lang]}</span>
            )}
          </span>
          {step.evidence.map((kind) => (
            <span key={kind} className={`rounded-full border px-2 py-px text-[10.5px] ${EVIDENCE_LOOK[kind]}`}>
              {t.evidence[kind]}
            </span>
          ))}
        </div>

        <div ref={boxRef} className="relative mt-3 grid gap-3 sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          <div className="space-y-3">
            {panel("repo")}
            {panel("env")}
          </div>
          {panel("foundry")}
          <div ref={layerRef} aria-hidden className="pointer-events-none absolute inset-0 z-20" />
        </div>

        <p aria-live="polite" className="mt-3 min-h-[3.2em] text-xs leading-relaxed text-foreground">
          {step.text[lang]}
        </p>
        <p className="mt-2 flex items-start gap-1.5 rounded-md border border-dashed border-border px-2.5 py-1.5 text-xs leading-relaxed text-foreground">
          <DiagramIcon name="commit" className={`${ICON} mt-0.5`} />
          <span>
            <span className="font-semibold">{t.git}</span>
            {lang === "ja" ? "：" : ": "}
            {step.git[lang]}
          </span>
        </p>

        <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
          {(Object.keys(CHANGE_LOOK) as Change[]).map((kind) => (
            <li key={kind} className="inline-flex items-center gap-1.5">
              <span aria-hidden className={`h-3 w-1 rounded-sm border-l-2 ${CHANGE_LOOK[kind]}`} />
              <span className={kind === "removed" ? "line-through" : ""}>{t.legend[kind]}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{t.note}</p>
      </div>
      <figcaption className="mt-2 px-1 text-sm text-muted-foreground">{t.caption}</figcaption>
    </figure>
  );
}

/** One file, folder, variable, version or job; a change shows once the animation reaches it. */
function FlowRow({ row, lang, pending, changeLabel }: { row: Row; lang: Lang; pending: boolean; changeLabel: string }) {
  const def: RowDef = ROWS[row.id];
  const look: Look = pending && row.before ? row.before : row;
  const appearing = pending && row.change === "added";
  const marked = row.change && !pending ? CHANGE_LOOK[row.change] : "border-transparent";
  const gone = row.change === "removed" && !pending;
  return (
    <li
      className={`flex items-start gap-1.5 rounded-r-md border-l-2 py-0.5 pl-1.5 pr-1 transition-[opacity,transform,background-color,border-color] duration-500 motion-reduce:transition-none ${marked} ${
        appearing ? "translate-y-1 opacity-0" : gone ? "opacity-55" : "opacity-100"
      }`}
      style={def.depth ? { marginLeft: `${def.depth * 0.9}rem` } : undefined}
    >
      <span data-motion-el={`icon:${row.id}`} className="mt-[3px] inline-flex shrink-0">
        {def.icon === "config" ? <ConfigIcon rewritten={look.tone === "rewritten"} /> : <DiagramIcon name={def.icon} className={ICON} />}
      </span>
      <span className="min-w-0">
        <span className={`block [overflow-wrap:anywhere] text-xs leading-snug text-foreground ${def.mono ? "font-mono text-[11.5px]" : ""} ${gone ? "line-through" : ""}`}>
          {def.label[lang]}
          {look.value && <span className="text-muted-foreground"> = {look.value[lang]}</span>}
        </span>
        {look.note && <span className="block text-[10.5px] leading-snug text-muted-foreground">{look.note[lang]}</span>}
      </span>
      {row.change && !pending && <span className="sr-only">{changeLabel}</span>}
    </li>
  );
}
