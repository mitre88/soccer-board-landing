/** SoccerBoard Tactics AI on the App Store. The price is left to the listing: it changes by country. */
export const appId = "6762029244";
export const appName = "SoccerBoard Tactics AI";

/**
 * Apple campaign link: `?pt=<provider token>&ct=<campaign>&mt=8`.
 * One campaign for the whole site, because Apple hides any figure under 5; the place of the click
 * travels in the analytics event instead. The provider token is made once in App Store Connect
 * (Analytics → Campaigns) and cannot be invented: while it is empty the link carries no campaign.
 * After a change, run `python3 scripts/qr.py`: a longer address makes a QR with more modules, and
 * `npm run check` says which size to show it at.
 */
export const providerToken = "127989938";
export const campaign = "soccerboardweb";

/** No country in the address: Apple sends each visitor to the store of their own country. */
export function storeLink(): string {
  const base = `https://apps.apple.com/app/id${appId}`;
  return providerToken ? `${base}?pt=${providerToken}&ct=${campaign}&mt=8` : base;
}

/** What the listing states. `npm run check:listing` compares these with the live listing. */
export const listing = {
  minimumOS: "26.4",
  languages: ["English", "Español", "Français", "中文", "العربية"],
} as const;
