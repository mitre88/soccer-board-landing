// After `next build`: the pages must have been written, with the board, the app block and the store link in them.
// Run with `npm run check:build`.
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";

const root = path.resolve(import.meta.dirname, "..");
const built = path.join(root, ".next/server/app");
const page = (name) => {
  const file = path.join(built, `${name}.html`);
  assert.ok(fs.existsSync(file), `${name}.html was not built: run \`npm run build\` first`);
  return fs.readFileSync(file, "utf8");
};
const source = fs.readFileSync(path.join(root, "lib/appStore.ts"), "utf8");
const appId = source.match(/export const appId = "(\d+)"/)[1];
const token = source.match(/export const providerToken = "([^"]*)"/)[1];
const campaign = source.match(/export const campaign = "([^"]+)"/)[1];
const store = `https://apps.apple.com/app/id${appId}`;
const link = store + (token ? `?pt=${token}&ct=${campaign}&mt=8` : "");

const board = page("board");
// The board is in the HTML before any script runs: one pitch for each way of holding the screen, 22 players and a ball on each.
assert.equal(board.match(/class="board-svg board-(landscape|portrait)-only"/g)?.length, 2, "both pitches");
assert.equal(board.match(/<g transform="translate\(/g)?.length, 46, "22 players and the ball, twice");
for (const label of ["Move", "Draw", "Arrow", "Undo", "Clear", "Save as PNG", "Reset board", "Add step", "Sample plays", "3D"]) {
  assert.ok(board.includes(label), `control: ${label}`);
}
for (const formation of ["4-4-2", "4-3-3", "3-5-2", "4-2-3-1", "5-3-2", "3-4-3"]) {
  assert.equal(board.split(`>${formation}</button>`).length - 1, 2, `${formation} for both teams`);
}
assert.ok(board.includes('id="get-app-title"') && board.includes("/app/qr.svg") && board.includes("/app/badge-en.svg"), "the app block, with badge and QR");

const home = page("en");
assert.ok(home.includes('href="/board"'), "the home page leads to the board");
for (const id of ["3d", "wing-cross", "through-ball", "corner"]) assert.ok(home.includes(`href="/board#${id}"`), `a link to /board#${id}`);
assert.ok(home.includes("Open the free board"), "the call to action of the home page");

for (const name of ["index", "en", "pizarra", "board", "support", "privacy-policy", "terms-of-service"]) {
  const html = page(name);
  assert.ok(html.includes(`name="apple-itunes-app" content="app-id=${appId}"`), `${name}: the Safari banner of the app`);
  for (const [address] of html.matchAll(/https:\/\/apps\.apple\.com[^"'\\<\s]*/g)) {
    assert.ok(address.startsWith(store), `${name}: ${address} is not the listing`);
  }
  // Every button carries the whole link, campaign included.
  for (const [, href] of html.matchAll(/href="(https:\/\/apps\.apple\.com[^"]*)"/g)) {
    assert.equal(href.replaceAll("&amp;", "&"), link, `${name}: a store button without the campaign link`);
  }
}
assert.ok([home, board, page("support")].every((html) => html.includes(`href="${store}`)), "the store link on the pages that offer the app");

console.log("ok: board, home and store links in the build");
const academy = page("index"), training = page("pizarra");
for(const h of [academy, training]){
  assert.ok(h.includes('/app/qr.svg') && h.includes('href="'+store));
}
for (const [tag] of academy.matchAll(/href="\/analisis\/[a-z-]+"/g)) {
  const slug=tag.split('/')[2].replace('"','');
  const reading=page('analisis/'+slug);
  assert.ok(reading.includes('href="/pizarra#'+slug+'"') && reading.includes("Informe técnico"));
}
assert.equal(academy.match(/href="\/analisis\/[a-z-]+"/g).length,6);
for (const label of ["Mover","Dibujar","Flecha","Deshacer","Guardar PNG","Añadir paso","Simular pases con mi once","Editar equipos y nombres"]) assert.ok(training.includes(label),label);
for (const id of ["wing-cross","through-ball","corner"]) assert.ok(academy.includes('href="/pizarra#'+id+'"'));
console.log("ok: Spanish index, board, exercises, articles and QR links");
