// Compares what the pages say about the app with its live App Store listing. Needs the network.
// Run with `npm run check:listing` before changing any text about the app.
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";

const root = path.resolve(import.meta.dirname, "..");
const store = fs.readFileSync(path.join(root, "lib/appStore.ts"), "utf8");
const appId = store.match(/export const appId = "(\d+)"/)[1];
const appName = store.match(/export const appName = "([^"]+)"/)[1];
const minimumOS = store.match(/minimumOS: "([^"]+)"/)[1];

const response = await fetch(`https://itunes.apple.com/lookup?id=${appId}&country=us`);
assert.ok(response.ok, `lookup: HTTP ${response.status}`);
const { resultCount, results } = await response.json();
assert.equal(resultCount, 1, "the app is on the App Store");
const app = results[0];

assert.equal(app.trackName, appName, "name");
assert.equal(app.minimumOsVersion, minimumOS, "minimum iOS");
assert.deepEqual([...app.languageCodesISO2A].sort(), ["AR", "EN", "ES", "FR", "ZH"], "languages");
// The sentences of the listing that the pages repeat.
for (const phrase of [
  "Pay once. No in-app purchases.",
  "private, works offline",
  "up to 3 concrete adjustments",
  "High press",
  "Broadcast View or Behind the Goal",
  "volume, light and shadow",
  "11-a-side, 7-a-side and futsal",
  "New teams start with a full squad",
  "Saved setups remember where every player stands",
  "Add a photo of your field",
  "Draw arrows, curves and zones",
  "pinch to zoom",
  "rule-based",
]) {
  assert.ok(app.description.includes(phrase), `the listing no longer says: ${phrase}`);
}

console.log(`ok: ${app.trackName} ${app.version}, iOS ${app.minimumOsVersion}, ${app.languageCodesISO2A.length} languages`);
