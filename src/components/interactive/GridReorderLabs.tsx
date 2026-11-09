"use client";

import { useMemo, useState } from "react";
import {
  InteractiveDemo,
  StepPlayerControls,
  stepPlayerAriaLabels,
  useStepPlayer,
} from "@/components/interactive";
import {
  type LabState,
  type ScrollStep,
  type StrategyId,
  type ViewerState,
  PAGE_SIZE,
  STRATEGIES,
  hammerSameGap,
  initialLabState,
  labKey,
  longestFraction,
  moveInLab,
  scrollScenario,
  summarizeViewer,
} from "@/lib/grid-reorder";

type Props = { locale?: string };

/* ──────────────────────────────────────────────────────────
 * 1. How many rows does one move write?
 *
 * The same 12-post grid is kept under three key schemes at once.
 * Readers pick a post, move it, and compare the rows each scheme
 * has to write. "Same gap ×5" repeats the adversarial pattern
 * from the article: moving the third post to the second slot
 * always inserts into the gap below the top post.
 * ────────────────────────────────────────────────────────── */

const NAMES: Record<StrategyId, { ja: string; en: string }> = {
  dense: { ja: "連番", en: "Dense ranks" },
  gap: { ja: "間隔を空けた整数", en: "Gapped integers" },
  fraction: { ja: "可変長の小数", en: "Fractional keys" },
};

function longestKey(state: LabState, s: StrategyId): number {
  if (s === "fraction") return longestFraction(state);
  return Math.max(...state.order.map((id) => labKey(state, s, id).length));
}

export function SortKeyStrategyLab({ locale = "ja" }: Props) {
  const isJa = locale === "ja";
  const [state, setState] = useState<LabState>(() => initialLabState());
  const [prev, setPrev] = useState<LabState | null>(null);
  const [selected, setSelected] = useState<string | null>("L");
  const [shown, setShown] = useState<StrategyId>("gap");
  const [message, setMessage] = useState("");

  const n = state.order.length;
  const pos = selected ? state.order.indexOf(selected) : -1;

  const summary = (next: LabState) =>
    STRATEGIES.map((s) =>
      isJa
        ? `${NAMES[s].ja} ${next.last?.[s].writes ?? 0} 行`
        : `${NAMES[s].en}: ${next.last?.[s].writes ?? 0} rows`,
    ).join(isJa ? "、" : "; ");

  const commit = (next: LabState, action: string) => {
    if (next === state) return;
    setPrev(state);
    setState(next);
    setMessage(`${action}${isJa ? "。書き込んだ行数: " : ". Rows written: "}${summary(next)}`);
  };

  const move = (to: number, labelJa: string, labelEn: string) => {
    if (!selected) return;
    commit(moveInLab(state, selected, to), isJa ? `${selected} を${labelJa}` : `Moved ${selected} ${labelEn}`);
  };

  const reset = () => {
    setState(initialLabState());
    setPrev(null);
    setSelected("L");
    setMessage(isJa ? "最初の並びに戻しました" : "Back to the initial order");
  };

  const btn =
    "rounded-md border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-40 disabled:hover:bg-background";

  return (
    <InteractiveDemo
      title={isJa ? "1 回の移動で何行書き換わるか" : "How many rows does one move rewrite?"}
      description={
        isJa
          ? "同じ 12 件のグリッドを 3 つの方式で同時に管理します。投稿を選んで動かし、各方式が書き換える行数を比べてください。A が最新、L が最古の投稿です。"
          : "The same 12-post grid is kept under three key schemes at once. Pick a post, move it, and compare how many rows each scheme rewrites. A is the newest post and L the oldest."
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">
            {isJa ? "タイルに表示するキー:" : "Key shown on tiles:"}
          </span>
          {STRATEGIES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setShown(s)}
              aria-pressed={shown === s}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                shown === s
                  ? "bg-accent text-accent-foreground"
                  : "border border-border bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              {isJa ? NAMES[s].ja : NAMES[s].en}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {state.order.map((id, i) => {
            const isSel = id === selected;
            const key = labKey(state, shown, id);
            const changed = prev !== null && labKey(prev, shown, id) !== key;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSelected(isSel ? null : id)}
                aria-pressed={isSel}
                aria-label={
                  isJa
                    ? `投稿 ${id}、${i + 1} 番目、キー ${key}${changed ? "、直前の操作で書き換え" : ""}`
                    : `Post ${id}, position ${i + 1}, key ${key}${changed ? ", rewritten by the last action" : ""}`
                }
                className={`rounded-md border px-2 py-1.5 text-left transition-colors ${
                  isSel
                    ? "border-accent bg-accent/20"
                    : changed
                      ? "border-[#e8a55a] bg-[#e8a55a]/15"
                      : "border-border bg-background hover:bg-muted"
                }`}
              >
                <div className="flex items-baseline justify-between gap-1">
                  <span className="font-mono text-base font-semibold text-foreground">{id}</span>
                  <span className="text-[10px] tabular-nums text-muted-foreground">{i + 1}</span>
                </div>
                <div className="mt-0.5 break-all font-mono text-[11px] leading-tight text-muted-foreground">
                  {key}
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-foreground">
            {selected
              ? isJa
                ? `選択中: ${selected}`
                : `Selected: ${selected}`
              : isJa
                ? "タイルを押して投稿を選んでください"
                : "Press a tile to select a post"}
          </span>
          <button type="button" className={btn} disabled={pos <= 0} onClick={() => move(0, "先頭へ移動", "to the top")}>
            {isJa ? "先頭へ" : "To top"}
          </button>
          <button type="button" className={btn} disabled={pos <= 0} onClick={() => move(pos - 1, "1 つ上へ移動", "up one")}>
            {isJa ? "1 つ上へ" : "Up one"}
          </button>
          <button
            type="button"
            className={btn}
            disabled={pos < 0 || pos >= n - 1}
            onClick={() => move(pos + 1, "1 つ下へ移動", "down one")}
          >
            {isJa ? "1 つ下へ" : "Down one"}
          </button>
          <button
            type="button"
            className={btn}
            disabled={pos < 0 || pos >= n - 1}
            onClick={() => move(n - 1, "末尾へ移動", "to the bottom")}
          >
            {isJa ? "末尾へ" : "To bottom"}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={btn}
            onClick={() =>
              commit(
                hammerSameGap(state, 5),
                isJa ? "3 番目の投稿を 2 番目へ 5 回移動" : "Moved the third post to second place five times",
              )
            }
          >
            {isJa ? "同じ隙間に 5 回挿入" : "Same gap ×5"}
          </button>
          <button type="button" className={btn} onClick={reset}>
            {isJa ? "リセット" : "Reset"}
          </button>
        </div>

        <div className="overflow-x-auto rounded-lg border border-border bg-background">
          <table className="w-full min-w-[480px] text-xs">
            <thead>
              <tr className="border-b border-border text-left text-muted-foreground">
                <th className="px-3 py-2 font-medium">{isJa ? "方式" : "Scheme"}</th>
                <th className="px-3 py-2 text-right font-medium">{isJa ? "直前の操作で書いた行" : "Rows, last action"}</th>
                <th className="px-3 py-2 text-right font-medium">{isJa ? "累計" : "Total rows"}</th>
                <th className="px-3 py-2 text-right font-medium">{isJa ? "再採番" : "Relabels"}</th>
                <th className="px-3 py-2 text-right font-medium">{isJa ? "最長のキー（桁）" : "Longest key (digits)"}</th>
              </tr>
            </thead>
            <tbody>
              {STRATEGIES.map((s) => (
                <tr key={s} className={`border-b border-border last:border-0 ${s === shown ? "bg-accent/10" : ""}`}>
                  <th scope="row" className="px-3 py-1.5 text-left font-medium text-foreground">
                    {isJa ? NAMES[s].ja : NAMES[s].en}
                  </th>
                  <td className="px-3 py-1.5 text-right font-mono tabular-nums text-foreground">
                    {state.last ? state.last[s].writes : "—"}
                  </td>
                  <td className="px-3 py-1.5 text-right font-mono tabular-nums text-foreground">
                    {state.totals[s].writes}
                  </td>
                  <td className="px-3 py-1.5 text-right font-mono tabular-nums text-foreground">
                    {s === "gap" ? state.totals[s].relabels : "—"}
                  </td>
                  <td className="px-3 py-1.5 text-right font-mono tabular-nums text-foreground">
                    {longestKey(state, s)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="min-h-[1.25rem] text-xs text-foreground" aria-live="polite">
          {message}
        </p>

        <p className="text-xs leading-relaxed text-muted-foreground">
          {isJa
            ? "間隔を空けた整数は 1,000 刻みで始めています。記事の設計では 64 ビットの投稿 ID をそのまま使うので、1 秒違いで投稿された 2 件のあいだにも 32 回挿入できます。隙間がなくなると、周りの数件のキーを等間隔に振り直します（再採番）。先頭へ移すときは新しく発行した ID を上限に使います。小数キーは読みやすさのため 10 進で表示しています。実装では 62 進などを使うので、桁の増え方はもっと緩やかです。"
            : "Gapped integers start 1,000 apart here. The article's design uses 64-bit post IDs directly, so even two posts made one second apart leave room for 32 inserts. When a gap runs out, a few neighboring keys are spread out evenly again (a relabel). Moving a post to the top uses a freshly issued ID as the upper bound. Fractional keys are shown in base 10 for readability; real implementations use base 62 or similar, so keys grow more slowly."}
        </p>
      </div>
    </InteractiveDemo>
  );
}

/* ──────────────────────────────────────────────────────────
 * 2. Paging through a grid that is being reordered
 *
 * One viewer pages with OFFSET, another with a keyset cursor.
 * The owner moves J to the top and B to just after I between page loads.
 * The scenario and its outcome are fixed in src/lib/grid-reorder.ts
 * and pinned by tests.
 * ────────────────────────────────────────────────────────── */

const CAPTIONS: { ja: string; en: string }[] = [
  {
    ja: "12 件の投稿が新しい順（A が最新）に並んでいます。閲覧者は 1 ページ 3 件、つまりグリッド 1 段ずつ読み込みます。OFFSET で読む端末（オレンジ）と、直前に受け取った投稿のキーをカーソルにして読む端末（緑）を比べます。",
    en: "Twelve posts, newest first (A is the newest). The viewer loads three posts per page, one row of the grid at a time. The device marked orange pages with OFFSET; the one marked green uses the key of the last post it received as the cursor.",
  },
  {
    ja: "1 ページ目。どちらの端末にも A・B・C が届きます。OFFSET の端末は次に先頭から 3 件飛ばし、キーセットの端末は C のキーより小さい投稿を求めます。",
    en: "Page 1. Both devices receive A, B and C. Next time, the OFFSET device skips the first three posts and the keyset device asks for posts with keys below C's.",
  },
  {
    ja: "所有者が J を先頭へ移動しました。A〜I が 1 つずつ後ろへずれます。",
    en: "The owner moves J to the top. A to I each shift back by one.",
  },
  {
    ja: "2 ページ目。OFFSET の端末は先頭から 3 件飛ばすので、後ろへずれてきた C をもう一度受け取ります。キーセットの端末は C の次から読むので D・E・F が届きます。先頭へ移った J はどちらにも届きません。",
    en: "Page 2. The OFFSET device skips the first three posts, so it receives C again, which has shifted back. The keyset device continues after C and receives D, E and F. Neither device receives J, which moved to the top.",
  },
  {
    ja: "所有者が B を I の後ろへ移動しました。C〜I が 1 つずつ前へ詰まります。",
    en: "The owner moves B to just after I. C to I each move forward by one.",
  },
  {
    ja: "3 ページ目。OFFSET の端末は先頭から 6 件飛ばすので、前へ詰まってきた F を読み飛ばします。キーセットの端末は F の次から G・H・I を受け取ります。",
    en: "Page 3. The OFFSET device skips the first six posts and so skips F, which has moved forward. The keyset device continues after F and receives G, H and I.",
  },
  {
    ja: "4 ページ目。どちらの端末も、後ろへ移った B をもう一度受け取ります。",
    en: "Page 4. Both devices receive B again at its new, later position.",
  },
  {
    ja: "OFFSET の端末では、誰も動かしていない C が重複し、F が抜けました。キーセットの端末で影響を受けたのは、動かした B と J だけです。B の重複は投稿 ID で取り除けますが、J は読み直すまで表示されません。",
    en: "The OFFSET device received C twice and never received F, although nobody moved either post. On the keyset device only the moved posts, B and J, are affected. The duplicate B can be dropped by post ID; J does not appear until the viewer reloads.",
  },
];

const OFFSET_COLOR = "#e8a55a";
const KEYSET_COLOR = "#5db8a6";

function lastPage(v: ViewerState): string[] {
  return v.pages.length > 0 ? v.pages[v.pages.length - 1] : [];
}

function ViewerPanel({
  title,
  color,
  viewer,
  step,
  moved,
  cursorText,
  isJa,
}: {
  title: string;
  color: string;
  viewer: ViewerState;
  step: ScrollStep;
  moved: string[];
  cursorText: string;
  isJa: boolean;
}) {
  const seenBefore = new Set<string>();
  const summary = summarizeViewer(viewer, step.order, moved);
  return (
    <div className="rounded-lg border border-border bg-background p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
          <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
          {title}
        </span>
        <span className="font-mono text-[10px] text-muted-foreground">{cursorText}</span>
      </div>
      {viewer.pages.length === 0 ? (
        <p className="text-xs text-muted-foreground">{isJa ? "まだ何も読み込んでいません" : "Nothing loaded yet"}</p>
      ) : (
        <ol className="space-y-1">
          {viewer.pages.map((page, p) => (
            <li key={p} className="flex items-center gap-1.5">
              <span className="w-8 shrink-0 font-mono text-[10px] text-muted-foreground">p{p + 1}</span>
              {page.map((id) => {
                const dup = seenBefore.has(id);
                seenBefore.add(id);
                const unrelated = dup && !moved.includes(id);
                const note = !dup
                  ? undefined
                  : unrelated
                    ? isJa
                      ? "動かしていない投稿の重複"
                      : "duplicate of a post nobody moved"
                    : isJa
                      ? "動かした投稿の重複"
                      : "duplicate of a moved post";
                return (
                  <span
                    key={`${p}-${id}`}
                    className={`inline-flex h-7 w-9 items-center justify-center rounded border font-mono text-xs ${
                      dup
                        ? unrelated
                          ? "border-2 border-[#cc785c] bg-[#cc785c]/20 font-semibold text-foreground"
                          : "border-[#e8a55a] bg-[#e8a55a]/20 text-foreground"
                        : "border-border text-foreground"
                    }`}
                    title={note}
                  >
                    {id}
                    {unrelated && (
                      <span aria-hidden="true" className="ml-0.5 text-[10px] font-bold text-[#a9583e] dark:text-[#cc785c]">
                        !
                      </span>
                    )}
                    {note && <span className="sr-only">{isJa ? `（${note}）` : ` (${note})`}</span>}
                  </span>
                );
              })}
            </li>
          ))}
        </ol>
      )}
      {step.kind === "summary" && (
        <div className="mt-2 space-y-0.5 text-[11px] leading-relaxed text-foreground">
          <p>
            {isJa ? "重複: " : "Duplicates: "}
            <span className="font-mono">{summary.duplicates.join(", ") || "—"}</span>
          </p>
          <p>
            {isJa ? "届かなかった投稿: " : "Never received: "}
            <span className="font-mono">{summary.missing.join(", ") || "—"}</span>
          </p>
          <p
            className={
              summary.unrelated.length > 0
                ? "font-semibold text-[#a9583e] dark:text-[#cc785c]"
                : "text-muted-foreground"
            }
          >
            {isJa ? "動かしていないのに影響を受けた投稿: " : "Affected although nobody moved them: "}
            <span className="font-mono">{summary.unrelated.join(", ") || "—"}</span>
          </p>
        </div>
      )}
    </div>
  );
}

export function GridPaginationVisualizer({ locale = "ja" }: Props) {
  const isJa = locale === "ja";
  const steps = useMemo(() => scrollScenario(), []);
  const player = useStepPlayer({ totalSteps: steps.length, intervalMs: 3200 });
  const idx = Math.min(player.step, steps.length - 1);
  const s = steps[idx];
  const moved = steps
    .slice(0, idx + 1)
    .filter((x) => x.kind === "move" && x.moved)
    .map((x) => x.moved as string);
  const offsetPage = s.kind === "load" ? lastPage(s.offset) : [];
  const keysetPage = s.kind === "load" ? lastPage(s.keyset) : [];
  const keyOwner = (cursor: number | null) =>
    cursor === null ? null : Object.keys(s.keys).find((id) => s.keys[id] === cursor) ?? null;
  const ksOwner = keyOwner(s.keyset.cursor);

  const stepLabel = (i: number) => {
    const st = steps[i];
    if (st.kind === "load") return isJa ? `${st.page} ページ目を読み込む` : `Load page ${st.page}`;
    if (st.kind === "move") return isJa ? `${st.moved} を移動` : `Move ${st.moved}`;
    if (st.kind === "summary") return isJa ? "結果" : "Result";
    return isJa ? "開始" : "Start";
  };

  return (
    <InteractiveDemo
      title={isJa ? "並べ替えの途中でページを読み込むとどうなるか" : "Paging through a grid while it is being reordered"}
      description={
        isJa
          ? `閲覧者が 1 ページ ${PAGE_SIZE} 件ずつ読み込む合間に、所有者が投稿を 2 回動かします。OFFSET とキーセットの 2 つの方式で、閲覧者に届く投稿を比べます。`
          : `The owner moves two posts while a viewer loads the grid ${PAGE_SIZE} posts at a time. Compare what reaches the viewer with OFFSET paging and with keyset paging.`
      }
    >
      <div className="flex flex-col gap-4">
        <div className="rounded-lg border border-border bg-background p-3">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-semibold text-foreground">
              {isJa ? "所有者のグリッド（現在の並び）" : "Owner's grid (current order)"}
            </span>
            <span className="font-mono text-[10px] text-muted-foreground">
              {isJa ? `グリッドの版 v${s.version}` : `grid version v${s.version}`}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {s.order.map((id, i) => {
              const isMoved = s.kind === "move" && s.moved === id;
              const inOffset = offsetPage.includes(id);
              const inKeyset = keysetPage.includes(id);
              return (
                <div
                  key={id}
                  className={`relative flex h-11 items-center justify-between rounded-md border px-2 transition-colors ${
                    isMoved ? "border-accent bg-accent/25" : "border-border bg-muted/40"
                  }`}
                >
                  <span className="font-mono text-sm font-semibold text-foreground">{id}</span>
                  <span className="flex items-center gap-1">
                    {inOffset && (
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: OFFSET_COLOR }}
                        title={isJa ? "OFFSET の端末に返した投稿" : "returned to the OFFSET device"}
                      >
                        <span className="sr-only">{isJa ? "OFFSET の端末に返した" : "returned to the OFFSET device"}</span>
                      </span>
                    )}
                    {inKeyset && (
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: KEYSET_COLOR }}
                        title={isJa ? "キーセットの端末に返した投稿" : "returned to the keyset device"}
                      >
                        <span className="sr-only">{isJa ? "キーセットの端末に返した" : "returned to the keyset device"}</span>
                      </span>
                    )}
                    <span className="text-[10px] tabular-nums text-muted-foreground">{i + 1}</span>
                  </span>
                </div>
              );
            })}
          </div>
          <p className="mt-2 text-[10px] text-muted-foreground">
            {isJa
              ? "点は、このステップで各端末に返した投稿です。右下の数字は現在の位置です。"
              : "Dots mark the posts returned to each device in this step. The number is the current position."}
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <ViewerPanel
            title={isJa ? "OFFSET で読む端末" : "Device paging with OFFSET"}
            color={OFFSET_COLOR}
            viewer={s.offset}
            step={s}
            moved={moved}
            cursorText={s.offset.cursor === null ? "OFFSET 0" : `OFFSET ${s.offset.cursor}`}
            isJa={isJa}
          />
          <ViewerPanel
            title={isJa ? "キーセットで読む端末" : "Device paging with a keyset cursor"}
            color={KEYSET_COLOR}
            viewer={s.keyset}
            step={s}
            moved={moved}
            cursorText={
              ksOwner === null
                ? isJa
                  ? "カーソルなし"
                  : "no cursor"
                : isJa
                  ? `${ksOwner} のキーより小さいキー`
                  : `key < key of ${ksOwner}`
            }
            isJa={isJa}
          />
        </div>
        <p className="-mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <span aria-hidden="true" className="inline-block h-2.5 w-2.5 rounded-sm border border-[#e8a55a] bg-[#e8a55a]/20" />
            {isJa ? "動かした投稿の重複" : "duplicate of a moved post"}
          </span>
          <span className="inline-flex items-center gap-1">
            <span
              aria-hidden="true"
              className="inline-flex h-3 w-3.5 items-center justify-center rounded-sm border-2 border-[#cc785c] bg-[#cc785c]/20 text-[8px] font-bold leading-none text-[#a9583e] dark:text-[#cc785c]"
            >
              !
            </span>
            {isJa ? "動かしていない投稿の重複（!）" : "duplicate of a post nobody moved (!)"}
          </span>
        </p>

        <p className="min-h-[3.5rem] rounded-lg border border-border bg-background p-3 text-xs leading-relaxed text-foreground" aria-live="polite">
          {isJa ? CAPTIONS[idx].ja : CAPTIONS[idx].en}
        </p>

        <StepPlayerControls
          {...player}
          step={idx}
          isFirst={idx === 0}
          isLast={idx === steps.length - 1}
          label={stepLabel}
          ariaLabels={stepPlayerAriaLabels(locale)}
        />
      </div>
    </InteractiveDemo>
  );
}
