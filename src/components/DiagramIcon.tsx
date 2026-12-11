import type { SVGProps } from "react";
import iconData from "@/data/diagram-icons.json";

type IconElement = [tag: string, attributes: Record<string, string | number>, fill?: "fill"];

const ICONS = iconData.icons as unknown as Record<string, IconElement[]>;

export type DiagramIconName = keyof typeof iconData.icons;

/**
 * One of the line icons the diagrams use for what a box is (agent, model, file, …).
 * Archify diagrams get the same shapes from scripts/diagram-icons.mjs; see diagrams/README.md.
 * Inside an SVG chart, place it with x, y, width and height like a nested <svg>.
 */
export function DiagramIcon({
  name,
  title,
  className = "h-4 w-4",
  strokeWidth = 1.4,
  ...rest
}: {
  name: DiagramIconName;
  title?: string;
  className?: string;
  strokeWidth?: number;
} & Omit<SVGProps<SVGSVGElement>, "name" | "children" | "viewBox">) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
      {...(title ? { role: "img", "aria-label": title } : { "aria-hidden": true })}
      {...rest}
    >
      {ICONS[name].map(([tag, attributes, fill], index) => {
        const Tag = tag as "path";
        const paint: SVGProps<SVGPathElement> = fill ? { fill: "currentColor", stroke: "none" } : {};
        return <Tag key={index} {...attributes} {...paint} vectorEffect="non-scaling-stroke" />;
      })}
    </svg>
  );
}
