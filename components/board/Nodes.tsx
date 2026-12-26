import { createElement, memo } from "react";
import type { Node } from "@/lib/board/scene";

/** Draws a list of SVG elements from `lib/board/scene`. The PNG export writes the same list as text. */
function NodesImpl({ list, className, pathLength }: { list: Node[]; className?: string; pathLength?: number }) {
  return (
    <>
      {list.map(({ tag, attrs, text }, i) => {
        const outlined = attrs.fill === "none";
        return createElement(
          tag,
          { key: i, ...attrs, ...(outlined && className ? { className, pathLength } : null) },
          text,
        );
      })}
    </>
  );
}

export const Nodes = memo(NodesImpl);
