"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useTheme } from "@/components/ThemeProvider";

type Labels = {
  open: string;
  openLabel: string;
  newTab: string;
  close: string;
};

type Props = {
  title: string;
  embedSrc: string;
  viewerSrc: string;
  width: number;
  wide: boolean;
  aspect: { width: number; height: number; padding: number };
  labels: Labels;
};

const NODE_ID = /^[A-Za-z][\w-]*$/;

export function ArchifyDiagramFrame({ title, embedSrc, viewerSrc, width, wide, aspect, labels }: Props) {
  const { theme } = useTheme();
  const titleId = useId();
  const frameRef = useRef<HTMLIFrameElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [viewerUrl, setViewerUrl] = useState<string | null>(null);

  const applyTheme = useCallback(() => {
    frameRef.current?.contentDocument?.documentElement?.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    // Archify pages read this key before first paint, so embeds and the viewer open in the site theme.
    try {
      window.localStorage.setItem("archify-theme", theme);
    } catch {}
    applyTheme();
  }, [theme, applyTheme]);

  const openViewer = useCallback(
    (focus?: string) => {
      const hash = focus ? `#focus=${encodeURIComponent(focus)}` : "";
      setViewerUrl(`${viewerSrc}&theme=${theme}${hash}`);
      document.documentElement.style.overflow = "hidden";
      dialogRef.current?.showModal();
    },
    [viewerSrc, theme],
  );

  useEffect(() => {
    // The embed posts { type: "archify:open", focus } when a reader clicks a node.
    function onMessage(event: MessageEvent) {
      if (event.source !== frameRef.current?.contentWindow) return;
      const data = event.data as { type?: unknown; focus?: unknown } | null;
      if (data?.type !== "archify:open") return;
      openViewer(typeof data.focus === "string" && NODE_ID.test(data.focus) ? data.focus : undefined);
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [openViewer]);

  const onClose = () => {
    setViewerUrl(null);
    document.documentElement.style.overflow = "";
  };

  // An open <dialog> removed by a client-side navigation (e.g. Back) never fires
  // `close`, so release the page scroll on unmount as well.
  useEffect(
    () => () => {
      document.documentElement.style.overflow = "";
    },
    [],
  );

  const onViewerLoad = (event: React.SyntheticEvent<HTMLIFrameElement>) => {
    // The viewer takes focus, so Escape no longer reaches the dialog. Archify calls
    // preventDefault on the Escape presses it uses itself (menus, focus, route…).
    event.currentTarget.contentWindow?.addEventListener("keydown", (keyEvent) => {
      if (keyEvent.key === "Escape" && !keyEvent.defaultPrevented) dialogRef.current?.close();
    });
  };

  const figureWidth = wide ? `max(100%, min(${width}px, calc(100vw - 4rem)))` : `min(${width}px, 100%)`;
  const { padding } = aspect;

  return (
    <>
      <figure
        data-archify-diagram=""
        aria-labelledby={titleId}
        className={`not-prose my-8 ${wide ? "relative left-1/2 -translate-x-1/2" : "mx-auto"}`}
        style={{ width: figureWidth }}
      >
        <div className="overflow-hidden rounded-xl border border-border" style={{ containerType: "inline-size" }}>
          <iframe
            ref={frameRef}
            src={embedSrc}
            title={title}
            loading="lazy"
            onLoad={applyTheme}
            className="block w-full border-0"
            style={{
              aspectRatio: `${aspect.width + padding} / ${aspect.height + padding}`,
              // The embed pads the SVG by `padding` and scales it to the frame width.
              height: `calc((100cqw - ${padding}px) * ${aspect.height / aspect.width} + ${padding}px)`,
            }}
          />
        </div>
        <figcaption className="mt-2 flex items-start justify-between gap-4 px-1 text-sm text-muted-foreground">
          <span id={titleId} className="min-w-0">
            {title}
          </span>
          <button
            type="button"
            onClick={() => openViewer()}
            aria-label={labels.openLabel.replace("{title}", title)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-border px-2 py-0.5 text-xs transition-colors hover:border-accent hover:text-accent"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              className="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path d="M10 2.5h3.5V6M6 13.5H2.5V10M13.5 2.5 9 7M2.5 13.5 7 9" />
            </svg>
            {labels.open}
          </button>
        </figcaption>
      </figure>
      <dialog
        ref={dialogRef}
        aria-label={title}
        onClose={onClose}
        onClick={(event) => {
          if (event.target === event.currentTarget) dialogRef.current?.close();
        }}
        className="m-auto h-[min(92vh,1000px)] max-h-none w-[min(96vw,1440px)] max-w-none overflow-hidden rounded-2xl border border-border bg-background p-0 text-foreground shadow-2xl backdrop:bg-black/60"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center gap-3 border-b border-border px-4 py-2 text-sm">
            <span className="min-w-0 flex-1 truncate font-medium">{title}</span>
            {viewerUrl && (
              <a
                href={viewerUrl}
                target="_blank"
                rel="noopener"
                className="shrink-0 text-xs text-muted-foreground transition-colors hover:text-accent"
              >
                {labels.newTab} ↗
              </a>
            )}
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label={labels.close}
              className="shrink-0 rounded-md px-2 py-0.5 text-lg leading-none text-muted-foreground transition-colors hover:text-accent"
            >
              ×
            </button>
          </div>
          {viewerUrl && (
            <iframe
              src={viewerUrl}
              title={title}
              allow="fullscreen; clipboard-write"
              onLoad={onViewerLoad}
              className="min-h-0 w-full flex-1 border-0"
            />
          )}
        </div>
      </dialog>
    </>
  );
}
