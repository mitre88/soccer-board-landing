// Checks the board's logic, the store link and what the pages claim. Run with `npm run check`.
// The board modules are plain TypeScript that Node 22.18 or later loads as they are.
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";

const root = path.resolve(import.meta.dirname, "..");
const load = (file) => import(path.join(root, "lib/board", file));
const { FORMATIONS, PLAYERS, lineup, roles, isFormation } = await load("formations.ts");
const state = await load("state.ts");
const { serialize, parse, STORAGE_KEY } = await load("storage.ts");
const view = await load("view.ts");
const scene = await load("scene.ts");
const { SAMPLES, sampleBoard } = await import(path.join(root, "lib/play/samples.ts"));
const { Timeline } = await import(path.join(root, "lib/play/timeline.ts"));
const camera = await import(path.join(root, "lib/play/camera.ts"));
const { PITCH } = await import(path.join(root, "lib/play/math.ts"));
const { boardSvg, exportSize, exportName } = await load("svg.ts");

// ---- formations: eleven players, where the name says, inside the pitch and in their own half
assert.deepEqual([...FORMATIONS], ["4-4-2", "4-3-3", "3-5-2", "4-2-3-1", "5-3-2", "3-4-3"], "the six 11-a-side presets of the app");
for (const formation of FORMATIONS) {
  assert.ok(isFormation(formation));
  const line = roles(formation);
  assert.equal(line.length, PLAYERS, `${formation}: eleven players`);
  assert.equal(line[0], "GK", `${formation}: the goalkeeper comes first`);
  assert.equal(line.filter((r) => r === "GK").length, 1, `${formation}: one goalkeeper`);
  const digits = formation.split("-").map(Number);
  assert.equal(digits.reduce((a, b) => a + b, 0), 10, `${formation}: ten outfield players`);
  assert.equal(line.filter((r) => r === "DEF").length, digits[0], `${formation}: defenders`);
  assert.equal(line.filter((r) => r === "FWD").length, digits.at(-1), `${formation}: forwards`);
  assert.equal(line.filter((r) => r === "MID").length, digits.slice(1, -1).reduce((a, b) => a + b, 0), `${formation}: midfielders`);

  for (const side of ["home", "away"]) {
    const slots = lineup(formation, side);
    assert.equal(slots.length, PLAYERS);
    for (const [i, { point: [x, y] }] of slots.entries()) {
      assert.ok(x >= 0 && x <= 1 && y >= 0 && y <= 1, `${formation} ${side} ${i + 1}: inside the pitch`);
      assert.ok(side === "home" ? y <= 0.5 : y >= 0.5, `${formation} ${side} ${i + 1}: in its own half`);
      for (const other of slots.slice(i + 1)) {
        assert.ok(state.metres([x, y], other.point) > 6, `${formation} ${side}: two players on the same spot`);
      }
    }
    // The goalkeeper stands nearest to his own goal line.
    const depth = slots.map(({ point }) => (side === "home" ? point[1] : 1 - point[1]));
    assert.equal(Math.min(...depth), depth[0], `${formation} ${side}: goalkeeper deepest`);
  }
}
assert.ok(!isFormation("4-4-3") && !isFormation(null));
// The numbers the app uses, on both sides of the pitch.
assert.deepEqual(lineup("4-4-2", "home")[9].point, [0.33, 0.3656]);
assert.deepEqual(lineup("4-4-2", "away")[9].point, [0.33, 0.6344]);
assert.deepEqual(lineup("4-3-3", "home")[0].point, [0.5, 0.044]);

// ---- the board: first visit, moves, formations, drawings
const first = state.defaultBoard();
assert.equal(first.home.players.length, PLAYERS);
assert.equal(first.away.players.length, PLAYERS);
assert.deepEqual(first.ball, [0.5, 0.5], "the ball starts on the centre spot");
assert.equal(first.strokes.length, 0);
assert.notEqual(first.home.formation, first.away.formation, "two different shapes on a first visit");

const moved = state.moveToken(first, "home-8", [1.4, -0.2]);
assert.deepEqual(moved.home.players[8], [1, 0], "a token cannot leave the pitch");
assert.deepEqual(first.home.players[8], lineup("4-3-3", "home")[8].point, "the board before the move is untouched");
assert.deepEqual(state.moveToken(first, "ball", [0.25, 0.75]).ball, [0.25, 0.75]);
assert.equal(state.tokenName(first, "home-0"), "Home 1, goalkeeper");
assert.equal(state.tokenName(first, "away-10"), "Away 11, forward");
assert.equal(state.tokenName(first, "ball"), "Ball");
assert.equal(state.zone("home-9", [0.9, 0.9]), "attacking third, left");
assert.equal(state.zone("away-9", [0.9, 0.9]), "defensive third, right");

const reshaped = state.setFormation(moved, "home", "3-5-2");
assert.equal(reshaped.home.formation, "3-5-2");
assert.deepEqual(reshaped.home.players, lineup("3-5-2", "home").map((s) => s.point));
assert.deepEqual(reshaped.away, moved.away, "the other team stays where it was");

assert.equal(state.makeStroke("arrow", "chalk", [[0.5, 0.5]]), null, "a tap is not an arrow");
assert.equal(state.makeStroke("arrow", "chalk", [[0.5, 0.5], [0.501, 0.501]]), null, "nor is a slip of the finger");
assert.equal(state.makeStroke("free", "sun", [[0.5, 0.5], [0.5, 0.501], [0.5, 0.502]]), null);
const arrow = state.makeStroke("arrow", "sun", [[0.2, 0.3], [0.25, 0.35], [0.4, 0.6]]);
assert.deepEqual(arrow.points, [[0.2, 0.3], [0.4, 0.6]], "an arrow keeps its two ends");
const scribble = Array.from({ length: 900 }, (_, i) => [0.1 + (i / 900) * 0.8, 0.5 + 0.2 * Math.sin(i / 20)]);
const line = state.makeStroke("free", "sky", scribble);
assert.ok(line.points.length <= state.MAX_POINTS && line.points.length > 10, `a long line is thinned: ${line.points.length} points`);
assert.deepEqual(line.points[0], state.clampPoint(scribble[0]));
assert.deepEqual(line.points.at(-1), state.clampPoint(scribble.at(-1)));
assert.equal(state.simplify([[0, 0], [0.5, 0.5], [1, 1]]).length, 2, "points on a straight line are dropped");

let drawn = state.addStroke(state.addStroke(reshaped, arrow), line);
assert.equal(drawn.strokes.length, 2);
assert.equal(state.clearStrokes(drawn).strokes.length, 0);
assert.equal(state.clearStrokes(first), first, "clearing an empty board changes nothing");
let crowded = first;
for (let i = 0; i < state.MAX_STROKES + 5; i++) crowded = state.addStroke(crowded, arrow);
assert.equal(crowded.strokes.length, state.MAX_STROKES, "old drawings give way to new ones");

// ---- storage: what is written comes back the same, and bad data falls back to the default
assert.match(STORAGE_KEY, /\.v1$/);
assert.deepEqual(parse(serialize(drawn)), drawn, "a board survives being stored");
assert.deepEqual(parse(serialize(first)), first);
assert.equal(serialize(parse(serialize(drawn))), serialize(drawn));
for (const bad of [null, undefined, "", "{", "[]", "42", '{"v":2}', serialize(first).replace('"v":1', '"v":9')]) {
  assert.equal(parse(bad), null, `not a board: ${bad}`);
}
const stored = JSON.parse(serialize(drawn));
assert.equal(parse(JSON.stringify({ ...stored, home: { ...stored.home, p: stored.home.p.slice(1) } })), null, "ten players are not a team");
assert.equal(parse(JSON.stringify({ ...stored, away: { ...stored.away, f: "9-9-9" } })), null, "an unknown formation");
assert.equal(parse(JSON.stringify({ ...stored, ball: ["a", 1] })), null);
const outside = parse(JSON.stringify({ ...stored, ball: [7, -3] }));
assert.deepEqual(outside.ball, [1, 0], "a stored point outside the pitch is brought back in");
const dirty = parse(JSON.stringify({ ...stored, strokes: [...stored.strokes, { k: "zone", c: "chalk", p: [[0, 0], [1, 1]] }, { k: "arrow", c: "pink", p: [[0, 0], [1, 1]] }] }));
assert.equal(dirty.strokes.length, 2, "a drawing that cannot be read is dropped and the rest is kept");

// ---- steps: each one is a copy to move on from, and the others stay as they were
assert.equal(first.steps.length, 1);
const second = state.addStep(first);
assert.equal(second.steps.length, 2);
assert.equal(second.step, 1, "the new step is the one on screen");
const advanced = state.moveToken(second, "home-9", [0.5, 0.8]);
assert.deepEqual(state.goToStep(advanced, 0).home.players[9], first.home.players[9], "the first step keeps its place");
assert.deepEqual(state.goToStep(state.goToStep(advanced, 0), 1).home.players[9], [0.5, 0.8]);
assert.equal(state.removeStep(advanced).steps.length, 1);
assert.equal(state.removeStep(first).steps.length, 1, "the last step cannot be removed");
let long = first;
for (let i = 0; i < state.MAX_STEPS + 3; i++) long = state.addStep(long);
assert.equal(long.steps.length, state.MAX_STEPS);
const carried = state.moveToken(state.moveToken(first, "ball", first.home.players[9]), "home-9", [0.4, 0.7]);
assert.equal(state.holder(carried.steps[carried.step]), "home-9", "whoever has the ball takes it along");
assert.deepEqual(parse(serialize(advanced)), advanced, "the steps survive being stored");
const { steps: _steps, step: _step, ...before } = JSON.parse(serialize(first));
assert.deepEqual(parse(JSON.stringify(before)), first, "a board stored before there were steps still opens");

// ---- plays: every sample ends in a goal, without jumps on the way
for (const sample of SAMPLES) {
  const board = sampleBoard(sample);
  assert.deepEqual(parse(serialize(board)), board, `${sample.id}: survives being stored`);
  assert.ok(fs.existsSync(path.join(root, `public/3d/play-${sample.id}.webp`)), `${sample.id}: its picture`);
  const play = new Timeline(board.steps);
  assert.ok(play.goalTime !== null && play.goalTime < play.duration, `${sample.id}: ends in a goal`);
  let last = play.at(0);
  for (let t = 1 / 60; t <= play.duration; t += 1 / 60) {
    const now = play.at(t);
    assert.ok(now.ball.every(Number.isFinite), `${sample.id}: the ball is somewhere at ${t.toFixed(2)} s`);
    const jump = Math.hypot(...now.ball.map((v, i) => v - last.ball[i])) * 60;
    assert.ok(jump < 45, `${sample.id}: the ball jumps at ${t.toFixed(2)} s (${jump.toFixed(0)} m/s)`);
    for (const player of now.players) assert.ok(player.speed < 10, `${sample.id}: nobody runs that fast`);
    last = now;
  }
}

// ---- cameras: the whole pitch is in the frame on every shape of screen
for (const name of camera.CAMERAS) {
  for (const aspect of [0.5, 0.75, 1.1, 1.5, 2.2]) {
    const rig = camera.preset(name, aspect);
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const spot = camera.project(rig, [(x * PITCH.width) / 2, 0, (z * PITCH.length) / 2], aspect);
      assert.ok(spot.depth > 0 && Math.abs(spot.x) < 1 && Math.abs(spot.y) < 1, `${name} at ${aspect}: a corner is out of the frame`);
    }
  }
}

// ---- the two ways the pitch is turned
for (const orientation of ["landscape", "portrait"]) {
  const { width, height } = view.viewSize(orientation);
  assert.equal(width > height, orientation === "landscape");
  for (const point of [[0, 0], [1, 1], [0.5, 0.5], [0.13, 0.87], ...first.home.players, ...first.away.players]) {
    const [vx, vy] = view.toView(point, orientation);
    assert.ok(vx >= 0 && vx <= width && vy >= 0 && vy <= height, `${orientation}: ${point} is drawn inside the image`);
    const [bx, by] = view.toField(vx, vy, orientation);
    assert.ok(Math.abs(bx - point[0]) < 1e-9 && Math.abs(by - point[1]) < 1e-9, `${orientation}: there and back`);
  }
  // An arrow key moves the token the way it points on screen.
  const start = [0.5, 0.5];
  const [sx, sy] = view.toView(start, orientation);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const [nx, ny] = view.toView(view.nudge(start, dx, dy, 1, orientation), orientation);
    assert.ok(Math.abs(nx - sx - dx * view.UNIT) < 1e-6 && Math.abs(ny - sy - dy * view.UNIT) < 1e-6, `${orientation}: key ${dx},${dy}`);
  }
}
// Upright, home defends the top; sideways, the left.
assert.ok(view.toView(first.home.players[0], "portrait")[1] < view.toView(first.away.players[0], "portrait")[1]);
assert.ok(view.toView(first.home.players[0], "landscape")[0] < view.toView(first.away.players[0], "landscape")[0]);

// ---- arrows end on the point the finger reached
const { head, shaft } = scene.arrowGeometry([100, 100], [300, 100], 5);
assert.ok(head.startsWith("M300 100L"), `the head points at the end: ${head}`);
assert.ok(shaft.startsWith("M100 100L") && Number(shaft.split("L")[1].split(" ")[0]) < 300, "the shaft stops inside the head");
const tiny = scene.arrowGeometry([0, 0], [10, 0], 5);
assert.ok(Number(tiny.shaft.split("L")[1].split(" ")[0]) > 0, "a short arrow keeps a shaft");

// ---- export: one self-contained SVG with the whole board on it
for (const orientation of ["landscape", "portrait"]) {
  const svg = boardSvg(drawn, orientation);
  const size = exportSize(orientation);
  assert.equal(Math.max(size.width, size.height), 1600);
  assert.ok(svg.startsWith(`<svg xmlns="http://www.w3.org/2000/svg" width="${size.width}" height="${size.height}"`), "size written out");
  assert.ok(svg.endsWith("</svg>"));
  assert.equal(svg.match(/<g transform="translate\(/g).length, PLAYERS * 2 + 1, "22 players and the ball");
  for (let n = 1; n <= PLAYERS; n++) assert.equal(svg.match(new RegExp(`>${n}</text>`, "g")).length, 2, `number ${n} on both teams`);
  assert.ok(!/(href|url\(\s*["']?https?:|<image|<foreignObject|<style|class=|var\(--)/.test(svg), "nothing that an image cannot resolve");
  assert.ok(!/NaN|undefined|Infinity/.test(svg), "every number is a number");
  assert.ok(svg.includes(scene.INK.sun.color) && svg.includes(scene.INK.sky.color), "the drawings keep their colours");
  assert.ok(svg.includes("SoccerBoard Tactics AI"));
  // Every element opened is closed.
  const opened = (svg.match(/<(svg|g|defs|radialGradient|text)[ >]/g) ?? []).length;
  const closed = (svg.match(/<\/(svg|g|defs|radialGradient|text)>/g) ?? []).length;
  assert.equal(opened, closed, "balanced tags");
  // Tokens sit inside the image.
  for (const [, x, y] of svg.matchAll(/translate\(([\d.]+) ([\d.]+)\)/g)) {
    const { width, height } = view.viewSize(orientation);
    assert.ok(Number(x) > 0 && Number(x) < width && Number(y) > 0 && Number(y) < height);
  }
}
assert.equal(exportName(drawn), "soccerboard-3-5-2-vs-4-4-2.png");
assert.ok(scene.tokenSize(0.3) * 0.3 >= 26 && scene.tokenSize(3) * 3 <= 46.1, "tokens stay between 26 and 46 px on screen");

// ---- the store link, the QR and the badge
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const store = read("lib/appStore.ts");
const appId = store.match(/export const appId = "(\d+)"/)[1];
assert.equal(appId, "6762029244");
assert.equal(store.match(/export const campaign = "([^"]+)"/)[1], "soccerboardweb");
const token = store.match(/export const providerToken = "([^"]*)"/)[1];
const qr = read("public/app/qr.svg").match(/<title>([^<]+)<\/title>/)[1].replace(/&amp;/g, "&");
assert.equal(qr, `https://apps.apple.com/app/id${appId}` + (token ? `?pt=${token}&ct=soccerboardweb&mt=8` : ""), "the QR opens the same address as the buttons: run scripts/qr.py");
// The QR is shown at a whole number of pixels for each module, so every module is as wide as the next.
const modules = Number(read("public/app/qr.svg").match(/viewBox="0 0 (\d+) \1"/)[1]);
const shown = read("components/GetApp.tsx").match(/src="\/app\/qr\.svg"[^>]*width=\{(\d+)\} height=\{(\d+)\}/);
assert.ok(shown && shown[1] === shown[2], "the QR is square on the page");
assert.ok(Number(shown[1]) % modules === 0 && Number(shown[1]) / modules >= 3, `the QR has ${modules} modules a side: show it at a multiple of that, 3 px a module or more`);
assert.ok(read("public/app/badge-en.svg").includes("Download_on_the_App_Store_Badge"), "Apple's own badge");

// ---- the pages: every App Store link is built by storeLink(), and the price is left to the listing
const sources = ["app", "components", "lib"].flatMap((dir) =>
  fs.readdirSync(path.join(root, dir), { recursive: true }).filter((f) => /\.tsx?$/.test(f)).map((f) => path.join(dir, f)),
);
const rules = [
  [/https:\/\/apps\.apple\.com(?!\/app\/id\$\{appId\})/, "an App Store address written by hand: use storeLink()"],
  [/(?:US|MX)?\$\s?\d|\d\s?(?:USD|MXN|EUR)\b|€\s?\d/, "a price: the listing shows it in each country's currency"],
];
for (const file of sources) {
  const text = read(file);
  for (const [pattern, why] of rules) assert.ok(!pattern.test(text), `${file}: ${why}`);
}
assert.ok(read("app/layout.tsx").includes("<Analytics />"), "analytics in the layout");
assert.ok(/itunes:\s*\{\s*appId/.test(read("app/layout.tsx")), "the Safari banner of the app");

console.log(`ok: ${FORMATIONS.length} formations, board, storage, ${SAMPLES.length} plays, export, store link and ${sources.length} source files`);

const { clubs, lessons, styles } = await import(path.join(root, "lib/academy.ts"));
const { resolveLesson, exercises, passingDrill } = await import(path.join(root, "lib/play/training.ts"));
assert.equal(new Set(clubs.map(c => c.slug)).size, 6);
assert.deepEqual(exercises.map(e=>e.id).sort(), clubs.map(c=>c.slug).sort());
for (const club of clubs) {
  assert.match(club.source,/^https:\/\/www\.(uefa\.com|fifatrainingcentre\.com)\//);
  const study = resolveLesson(club.slug);
  assert.deepEqual(parse(serialize(study)), study);
  const sequence = new Timeline(study.steps);
  assert.ok(sequence.duration>0 && sequence.duration<90);
  for(let i=0;i<=50;i++){
    const frame=sequence.at(sequence.duration*i/50);
    assert.equal(frame.players.length,22);
    assert.ok(frame.ball.every(Number.isFinite));
    assert.ok(frame.players.every(p=>p.at.every(Number.isFinite)));
  }
}
for(const f of FORMATIONS){
  assert.ok(lessons[f]);
  const form=resolveLesson(f);
  const drill=passingDrill(form);
  assert.equal(form.home.formation,f);
  assert.equal(form.steps.length,1);
  assert.equal(drill.steps.length,4);
  assert.deepEqual(drill.home.players, form.home.players);
  assert.deepEqual(parse(serialize(drill)),drill);
}
for(const style of styles)assert.ok(resolveLesson(style.at(-1)));
assert.equal(resolveLesson("unknown"),undefined);
console.log("ok: 6 club exercises, 6 personalized drills, 5 coaching sessions");
