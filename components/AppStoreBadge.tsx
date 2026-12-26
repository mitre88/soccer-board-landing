import Image from "next/image";
import { appName } from "@/lib/appStore";
import { StoreLink } from "./StoreLink";

/** Apple's own badge, linked to the listing. The artwork is 119.66 by 40. */
export function AppStoreBadge({ place, height = 52 }: { place: string; height?: number }) {
  const label = `Download ${appName} on the App Store`;
  return (
    <StoreLink
      place={place}
      label={label}
      className="inline-block rounded-[10px] transition-transform duration-200 ease-out hover:-translate-y-0.5"
    >
      <Image src="/app/badge-en.svg" alt={label} width={Math.round((119.66407 / 40) * height)} height={height} unoptimized />
    </StoreLink>
  );
}
