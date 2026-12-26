"use client";

import { track } from "@vercel/analytics";
import type { ReactNode } from "react";
import { storeLink } from "@/lib/appStore";

/** A link to the App Store listing that records where on the site it was pressed. */
export function StoreLink({
  place,
  className,
  children,
  label,
}: {
  place: string;
  className?: string;
  children: ReactNode;
  label?: string;
}) {
  return (
    <a
      href={storeLink()}
      className={className}
      aria-label={label}
      rel="noopener"
      onClick={() => track("store_click", { place })}
    >
      {children}
    </a>
  );
}
