import { createElement, memo } from "react";
import type { Node } from "@/lib/board/scene";

/** Draws a list of SVG elements from `lib/board/scene`. The PNG export writes the same list as text. */
function NodesImpl({ list }: { list: Node[] }) {
  return <>{list.map(({ tag, attrs, text }, i) => createElement(tag, { key: i, ...attrs }, text))}</>;
}

export const Nodes = memo(NodesImpl);
