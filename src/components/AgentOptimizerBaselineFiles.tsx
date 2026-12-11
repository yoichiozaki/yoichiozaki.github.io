import rawBaseline from "@/data/agent-optimizer-anatomy-baseline-files.json";
import type { DiagramIconName } from "./DiagramIcon";
import { AgentOptimizerFileViewer, type FileViewerLabels, type ViewerEntry } from "./AgentOptimizerFileViewer";

/**
 * The five baseline files of the agent-optimizer-anatomy experiment, as written (section 2.3 of the post).
 *
 * The data is src/data/agent-optimizer-anatomy-baseline-files.json, a copy of
 * data/derived/baseline-files.json in https://github.com/yoichiozaki/agent-optimizer-anatomy
 * (`uv run python -m analysis.baseline_files`). Regenerate it there; do not edit it by hand.
 *
 * Usage in MDX: <AgentOptimizerBaselineFiles />
 */

type Lang = "ja" | "en";
type BaselineFile = {
  path: string;
  content: string;
  chars?: number;
  tools?: number;
  description_chars?: number;
  body_chars?: number;
};

const baseline = rawBaseline as unknown as { revision: string; files: BaselineFile[] };

const LABELS: Record<Lang, FileViewerLabels> = {
  ja: {
    caption: "ベースラインの設定（.agent_configs/baseline/）。最初に書いたときの 5 つのファイルで、ファイル名を押すと中身が表示される。",
    files: "ベースラインのファイル",
    lines: "行",
  },
  en: {
    caption:
      "The baseline configuration (.agent_configs/baseline/): the five files as first written. Select a file name to see its contents. The files are in Japanese, as the agent used them.",
    files: "Baseline files",
    lines: "lines",
  },
};

function file(path: string): BaselineFile {
  const found = baseline.files.find((item) => item.path === path);
  if (!found) throw new Error(`baseline-files.json has no ${path}`);
  return found;
}

/* What each file is, with the icons the article's other figures use; anything else is a plain file. */
const ICONS: Record<string, DiagramIconName> = {
  "instructions.md": "instructions",
  "SKILL.md": "skill",
  "tools.json": "tool",
};

/** The tree the viewer shows, with each file's summary and note. Exported for tests. */
export function baselineEntries(lang: Lang): ViewerEntry[] {
  const ja = lang === "ja";
  const n = (value: number | undefined) => new Intl.NumberFormat(ja ? "ja-JP" : "en-US").format(value ?? 0);
  const entry = (path: string, depth: number, meta: string, note: string | null = null): ViewerEntry => {
    const name = path.split("/").pop() ?? path;
    return { kind: "file", path, name, depth, meta, note, content: file(path).content, icon: ICONS[name] ?? "file" };
  };
  const instructions = file("instructions.md");
  const tools = file("tools.json");
  const skill = (name: string) => {
    const path = `skills/${name}/SKILL.md`;
    return entry(path, 3, ja ? `本文 ${n(file(path).body_chars)} 文字` : `body: ${n(file(path).body_chars)} characters`);
  };
  return [
    { kind: "folder", name: "baseline/", depth: 0 },
    entry(
      "metadata.yaml",
      1,
      ja ? "モデル・temperature・ファイル名" : "model, temperature, file names",
      ja
        ? "最適化ジョブを投入すると、azd がこのファイルを 4 項目で書き直し、temperature の行が消えた（6.4 節）。"
        : "When the job was submitted, azd rewrote this file with four keys, and the temperature line disappeared (section 6.4).",
    ),
    entry(
      "instructions.md",
      1,
      ja ? `${n(instructions.chars)} 文字：役割と回答の形式` : `${n(instructions.chars)} characters: role and answer format`,
    ),
    entry(
      "tools.json",
      1,
      ja
        ? `ツール ${n(tools.tools)} つ、説明は計 ${n(tools.description_chars)} 文字`
        : `${n(tools.tools)} tools, ${n(tools.description_chars)} characters of descriptions`,
      ja
        ? "Agent Optimizer は、引数のない get_common_rules の説明の末尾に「(no parameters)」を書き足して配った（6.3 節）。"
        : 'Agent Optimizer appended "(no parameters)" to the description of get_common_rules, which takes no arguments (section 6.3).',
    ),
    { kind: "folder", name: "skills/", depth: 1 },
    { kind: "folder", name: "foreign-currency/", depth: 2 },
    skill("foreign-currency"),
    { kind: "folder", name: "per-person-check/", depth: 2 },
    skill("per-person-check"),
  ];
}

export function AgentOptimizerBaselineFiles({ locale }: { locale: string }) {
  const lang: Lang = locale === "en" ? "en" : "ja";
  return <AgentOptimizerFileViewer entries={baselineEntries(lang)} initial="instructions.md" labels={LABELS[lang]} />;
}
