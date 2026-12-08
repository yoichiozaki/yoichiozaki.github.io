import type { ComponentProps } from "react";
import messagesJa from "../../messages/ja.json";
import messagesEn from "../../messages/en.json";
import { ProseTableFrame } from "./ProseTableFrame";

/** Markdown tables in blog posts: the `table` entry of the MDX components. */
export function ProseTable({ locale, ...props }: ComponentProps<"table"> & { locale: string }) {
  return <ProseTableFrame {...props} labels={(locale === "en" ? messagesEn : messagesJa).proseTable} />;
}
