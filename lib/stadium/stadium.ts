// The 3D pitch: ground, goals, stands, light, 22 articulated players, the ball and the camera.
// This file and models.ts are the only ones that need three.js, and pages load them on demand.

import {
  ACESFilmicToneMapping, AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, DataTexture, DirectionalLight,
  DoubleSide, EquirectangularReflectionMapping, Euler, Group, HemisphereLight, InstancedMesh, Matrix4, Mesh as Solid, MeshBasicMaterial,
  MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, Quaternion, RepeatWrapping, SRGBColorSpace, Scene, Sprite, SpriteMaterial,
  TextureLoader, Vector2, Vector3, WebGLRenderer,
} from "three";
import type { Material, Texture } from "three";
import { PLAYERS } from "../board/formations.ts";
import type { Point } from "../board/formations.ts";
import { COLORS } from "../board/scene.ts";
import type { Board, Stroke, TokenId } from "../board/state.ts";
import { RADIUS } from "../play/ball.ts";
import { FIELD_OF_VIEW, eye, figureScale, follow, orbit, preset, travel, zoom } from "../play/camera.ts";
import type { CameraName, Rig } from "../play/camera.ts";
import { IDENTITY, PITCH, clamp, smooth, toMetres } from "../play/math.ts";
import type { V2, V3 } from "../play/math.ts";
import { JOINTS, pose } from "../play/pose.ts";
import { Squad } from "../play/squad.ts";
import type { Moment, PlayerState } from "../play/timeline.ts";
import { DUGOUTS, FLAGS, FLOODLIGHTS, GOALS, boards, concourse, markings, net, paint, ring, stands, stripes, surroundings } from "./mesh.ts";
import type { Mesh, Placement } from "./mesh.ts";
import { ball as ballModel, figure, model, readModels } from "./models.ts";
import type { Models } from "./models.ts";

const COUNT = PLAYERS * 2;
const FILES = "/3d/";
const SKINS = ["#E3B48F", "#C68A5C", "#8D5A36", "#5E3A25", "#F0C9A6"];
const HAIRS = ["#1B1410", "#2E2018", "#5B4128", "#151212"];

export interface Options {
  /** Numbers floating over the players. */
  labels: boolean;
  /** Drags orbit the camera and move players. Without it the pitch ignores the pointer. */
  interactive: boolean;
  /** A camera of the page's own in place of the presets, for the shape of the frame it is shown in. */
  framing?: (aspect: number) => Rig;
  /** Moves the picture aside to leave room for words: shares of the width and the height. */
  shift?: (aspect: number) => V2;
  /** No breathing and no camera travel. */
  still: boolean;
  /** Called before each frame: the moment of the play to show, or null while players stand on the board. */
  tick: (seconds: number) => Moment | null;
  /** A player or the ball let go at a new spot. */
  onMove?: (id: TokenId, to: Point) => void;
  /** The browser took the graphics away. */
  onLost?: () => void;
}

interface Art {
  models: Models;
  turf: Texture;
  bump: Texture;
  crowd: Texture;
  ads: Texture;
  net: Texture;
  day: Texture;
  night: Texture;
}

let art: Promise<Art> | null = null;

/** Models and textures are fetched once and shared by every pitch of the visit. */
function loadArt(): Promise<Art> {
  const texture = async (name: string, color = true): Promise<Texture> => {
    const t = await new TextureLoader().loadAsync(`${FILES}${name}.webp`);
    t.wrapS = t.wrapT = RepeatWrapping;
    t.anisotropy = 8;
    if (color) t.colorSpace = SRGBColorSpace;
    return t;
  };
  art ??= (async () => {
    const pack = fetch(`${FILES}models.bin`).then((r) => {
      if (!r.ok) throw new Error(`models.bin: ${r.status}`);
      return r.arrayBuffer();
    });
    const [data, turf, bump, crowd, ads, netting, day, night] = await Promise.all([
      pack, texture("Turf"), texture("TurfNormal", false), texture("Crowd"), texture("PitchBoards"), texture("GoalNet"), texture("SkyDay"), texture("SkyNight"),
    ]);
    day.mapping = night.mapping = EquirectangularReflectionMapping;
    return { models: readModels(data), turf, bump, crowd, ads, net: netting, day, night };
  })();
  art.catch(() => (art = null));
  return art;
}

const token = (k: number): TokenId => `${k < PLAYERS ? "home" : "away"}-${k % PLAYERS}`;
const kitOf = (k: number): string => (k < PLAYERS ? COLORS.home : COLORS.away);
const isKeeper = (k: number): boolean => k % PLAYERS === 0;

function toGeometry(mesh: Mesh): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(mesh.positions), 3));
  geometry.setAttribute("normal", new BufferAttribute(new Float32Array(mesh.normals), 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(mesh.uvs), 2));
  geometry.setIndex(mesh.indices);
  return geometry;
}

const matte = (options: ConstructorParameters<typeof MeshStandardMaterial>[0]) => new MeshStandardMaterial({ roughness: 0.9, ...options });

/** One row of colours for each player, in the order of SLOTS. */
function kitTexture(): DataTexture {
  const rows = Array.from({ length: COUNT }, (_, k) => {
    const kit = kitOf(k), skin = SKINS[(k * 7 + 2) % 5], hair = HAIRS[(k * 5) % 4];
    const cloth = isKeeper(k) ? [COLORS.keeper, kit, COLORS.keeper, COLORS.keeper] : [kit, "#F4F2EC", k < PLAYERS ? "#F4F2EC" : kit, kit];
    return [...cloth, skin, hair, "#17191C", "#F5F5F3"];
  });
  return colors(rows);
}

function colors(rows: string[][]): DataTexture {
  const data = rows.flat().flatMap((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).concat(255));
  const texture = new DataTexture(new Uint8Array(data), rows[0].length, rows.length);
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/** Makes an instanced material read its own part of a shared texture. */
function perInstance(material: MeshStandardMaterial, uv: string): MeshStandardMaterial {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace("#include <uv_vertex>", `#include <uv_vertex>\n{ float id = float(gl_InstanceID); vMapUv = ${uv}; }`);
  };
  material.customProgramCacheKey = () => uv;
  return material;
}

function draw(width: number, height: number, paintOn: (context: CanvasRenderingContext2D) => void): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d")!;
  context.textAlign = "center";
  context.textBaseline = "middle";
  paintOn(context);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

const digits = (size: number): string => `800 ${size}px system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif`;

/** The numbers of every shirt on one sheet: home on the lower row, away on the upper one. */
const numbers = () =>
  draw(PLAYERS * 96, 192, (c) => {
    c.font = digits(80);
    for (let k = 0; k < COUNT; k++) {
      c.fillStyle = isKeeper(k) ? kitOf(k) : "#FFFFFF";
      c.fillText(String((k % PLAYERS) + 1), (k % PLAYERS) * 96 + 48, (k < PLAYERS ? 96 : 0) + 53);
    }
  });

/** The same disc as on the flat board. */
const disc = (k: number) =>
  draw(128, 128, (c) => {
    c.fillStyle = isKeeper(k) ? COLORS.keeper : kitOf(k);
    c.strokeStyle = isKeeper(k) ? kitOf(k) : "#FFFFFF";
    c.lineWidth = isKeeper(k) ? 13 : 8;
    c.beginPath();
    c.arc(64, 64, 56, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = isKeeper(k) ? kitOf(k) : "#FFFFFF";
    c.font = digits(66);
    c.fillText(String((k % PLAYERS) + 1), 64, 69);
  });

const glow = () =>
  draw(128, 128, (c) => {
    const light = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    light.addColorStop(0, "rgba(255,248,230,1)");
    light.addColorStop(0.18, "rgba(255,244,218,0.45)");
    light.addColorStop(1, "rgba(255,240,210,0)");
    c.fillStyle = light;
    c.fillRect(0, 0, 128, 128);
  });

export class Stadium {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.5, 1200);
  private readonly sun = new DirectionalLight();
  private readonly sky = new HemisphereLight("#CFE4FF", "#3A5A38");
  private readonly fills = [[50, -70], [-50, 70], [-50, -70]].map(([x, z]) => {
    const light = new DirectionalLight("#EEF4FF", 0);
    light.position.set(x, 45, z);
    return light;
  });
  private readonly lamp = new MeshStandardMaterial({ color: "#FFFFFF", emissive: "#FFF4DC", emissiveIntensity: 0 });
  private readonly glows = new Group();
  private readonly drawings = new Group();
  private readonly walls: { solid: Solid; hides: (eye: V3) => boolean }[] = [];
  private readonly joints: InstancedMesh[];
  private readonly backs: InstancedMesh;
  private readonly rings: InstancedMesh;
  private readonly labels: Sprite[];
  private readonly ball: Solid;
  private readonly watch: ResizeObserver;
  private readonly squad = new Squad();

  private targets: V2[] = [];
  private ballTarget: V3 = [0, RADIUS, 0];
  private ballAt: V3 | null = null;
  private players: PlayerState[] = [];
  private playing = false;
  private strokes: Stroke[] | null = null;
  private view: CameraName = "broadcast";
  private rig: Rig;
  private goal: Rig;
  private night = false;
  private seats!: MeshStandardMaterial;
  private clock = 0;
  private last = 0;
  private frame = 0;
  private slow = 0;
  private ratio = Math.min(window.devicePixelRatio || 1, 2);
  private awake = false;
  private held: { id: TokenId; pointer: number; dx: number; dz: number; at: V2 } | null = null;
  private readonly fingers = new Map<number, V2>();
  private spread = 0;

  static async open(host: HTMLElement, options: Options): Promise<Stadium> {
    return new Stadium(host, options, await loadArt());
  }

  private constructor(
    private readonly host: HTMLElement,
    private readonly options: Options,
    private readonly art: Art,
  ) {
    // Fails here, before anything is on the page, when the browser has no WebGL 2.
    this.renderer = new WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    const { renderer, scene } = this;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    this.sun.castShadow = true;
    // Cap fill rate on small canvases, including portrait phones with high DPR.
    const compact = host.clientWidth <= 640;
    if (compact) this.ratio = Math.min(this.ratio, 1.5);
    const shadowSize = compact ? 1024 : 2048;
    this.sun.shadow.mapSize.set(shadowSize, shadowSize);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.03;
    scene.add(this.sun, this.sun.target, this.sky, ...this.fills, this.drawings, this.glows);
    this.buildPitch();

    const kit = perInstance(matte({ map: kitTexture(), roughness: 0.72 }), `vec2(uv.x, (id + 0.5) / ${COUNT}.0)`);
    const crowd = (geometry: BufferGeometry, material: Material, casts: boolean) => {
      const mesh = new InstancedMesh(geometry, material, COUNT);
      mesh.castShadow = casts;
      mesh.receiveShadow = casts;
      mesh.frustumCulled = false;
      scene.add(mesh);
      return mesh;
    };
    this.joints = figure(art.models).map((geometry) => crowd(geometry, kit, true));
    this.backs = crowd(
      model(art.models, "number_patch"),
      perInstance(matte({ map: numbers(), transparent: true }), `(uv + vec2(mod(id, ${PLAYERS}.0), floor(id / ${PLAYERS}.0))) / vec2(${PLAYERS}.0, 2.0)`),
      false,
    );
    this.rings = crowd(toGeometry(ring()), new MeshBasicMaterial({ transparent: true, opacity: 0.85 }), false);
    for (let k = 0; k < COUNT; k++) this.rings.setColorAt(k, new Color(k < PLAYERS ? "#5AA0FF" : "#FF5A52"));
    this.labels = Array.from({ length: options.labels ? COUNT : 0 }, (_, k) => {
      const label = new Sprite(new SpriteMaterial({ map: disc(k), toneMapped: false }));
      scene.add(label);
      return label;
    });
    this.ball = new Solid(ballModel(art.models), matte({ map: colors([["#F6F6F4", "#F6F6F4", "#F6F6F4", "#F6F6F4", "#F6F6F4", "#F6F6F4", "#1B1D20", "#F6F6F4"]]), roughness: 0.35 }));
    this.ball.castShadow = true;
    scene.add(this.ball);

    this.rig = this.goal = this.framing();
    this.setNight(false);

    const canvas = renderer.domElement;
    canvas.style.cssText = `display:block;width:100%;height:100%;touch-action:${options.interactive ? "none" : "auto"}`;
    canvas.setAttribute("aria-hidden", "true");
    canvas.addEventListener("webglcontextlost", this.lost);
    if (options.interactive) this.listen(canvas);
    host.append(canvas);
    this.watch = new ResizeObserver(() => this.resize());
    this.watch.observe(host);
    this.resize();
    this.wake(true);
  }

  // ---------------------------------------------------------------- what the page asks for

  setBoard(board: Board): void {
    this.targets = [...board.home.players, ...board.away.players].map(toMetres);
    const [x, z] = toMetres(board.ball);
    this.ballTarget = [x, RADIUS, z];
    if (this.strokes === board.strokes) return;
    this.strokes = board.strokes;
    this.clearDrawings();
    board.strokes.forEach((stroke, i) => {
      const { mesh, color } = paint(stroke, i);
      this.drawings.add(new Solid(toGeometry(mesh), new MeshBasicMaterial({ color, toneMapped: false })));
    });
  }

  setCamera(view: CameraName): void {
    this.view = view;
    this.goal = this.framing();
  }

  private framing(): Rig {
    return this.options.framing?.(this.aspect) ?? preset(this.view, this.aspect);
  }

  setNight(night: boolean): void {
    this.night = night;
    const { scene, sun, art } = this;
    scene.background = scene.environment = night ? art.night : art.day;
    scene.environmentIntensity = night ? 0.5 : 0.75;
    this.sky.intensity = night ? 0.12 : 0.35;
    sun.color.set(night ? "#F1F5FF" : "#FFF1D6");
    sun.intensity = night ? 1.9 : 3.2;
    for (const fill of this.fills) fill.intensity = night ? 0.7 : 0;
    this.lamp.emissiveIntensity = night ? 7 : 0;
    this.glows.visible = night;
    // The crowd stays behind the players, and in the dark of the stands at night.
    this.seats.color.set(night ? "#868DA3" : "#A9AEB6");
    this.renderer.toneMappingExposure = night ? 0.95 : 0.88;
  }

  /** Stops drawing while nobody can see the pitch. */
  wake(awake: boolean): void {
    if (awake === this.awake) return;
    this.awake = awake;
    cancelAnimationFrame(this.frame);
    this.last = 0;
    if (awake) this.frame = requestAnimationFrame(this.loop);
  }

  /** What is on screen, as a PNG. */
  async picture(): Promise<Blob> {
    this.renderer.render(this.scene, this.camera);
    const blob = await new Promise<Blob | null>((resolve) => this.renderer.domElement.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("no image");
    return blob;
  }

  /** Draws one moment without the clock: the cover's still picture and the tests use it. */
  render(moment: Moment | null, seconds = 0): void {
    this.step(moment, seconds);
    this.renderer.render(this.scene, this.camera);
  }

  close(): void {
    this.wake(false);
    this.watch.disconnect();
    this.clearDrawings();
    const { domElement } = this.renderer;
    domElement.removeEventListener("webglcontextlost", this.lost);
    domElement.remove();
    // Textures and models of `art` stay for the next pitch; everything else goes with the context.
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  // ---------------------------------------------------------------- building

  private buildPitch(): void {
    const { art, scene } = this;
    const add = (geometry: BufferGeometry, material: Material, { casts = false, receives = true }, places?: Placement[]) => {
      for (const place of places ?? [{ at: [0, 0, 0] as V3, turn: 0 }]) {
        const solid = new Solid(geometry, material);
        solid.position.set(...place.at);
        solid.rotation.y = place.turn;
        solid.castShadow = casts;
        solid.receiveShadow = receives;
        scene.add(solid);
        if (!places) return solid;
      }
      return null;
    };
    const grass = (color: string) => matte({ color, map: art.turf, normalMap: art.bump, normalScale: new Vector2(0.7, 0.7), roughness: 0.95 });
    add(toGeometry(stripes(false)), grass("#4A9C50"), {});
    add(toGeometry(stripes(true)), grass("#37843F"), {});
    add(toGeometry(surroundings()), grass("#2B6E39"), {});
    add(toGeometry(concourse()), matte({ color: "#30373A" }), {});
    add(toGeometry(markings()), matte({ color: "#F8F7F1", roughness: 0.8 }), {});
    add(toGeometry(boards()), matte({ map: art.ads, roughness: 0.6 }), { casts: true });
    const seats = (this.seats = matte({ map: art.crowd }));
    const shell = matte({ color: "#8E989C", side: DoubleSide });
    for (const { crowd, shell: walls, hides } of stands()) {
      this.walls.push({ solid: add(toGeometry(crowd), seats, { receives: false })!, hides }, { solid: add(toGeometry(walls), shell, { receives: false })!, hides });
    }

    const part = (name: string) => model(art.models, name);
    add(part("goal_f11"), matte({ color: "#F4F4F2", roughness: 0.35 }), { casts: true }, GOALS);
    add(toGeometry(net()), matte({ map: art.net, transparent: true, side: DoubleSide, depthWrite: false }), {}, GOALS);
    add(part("corner_flag"), matte({ color: "#D8322F" }), { casts: true }, FLAGS);
    add(part("dugout"), matte({ color: "#CFD8DC", roughness: 0.3 }), { casts: true }, DUGOUTS);
    add(part("dugout_seats"), matte({ color: "#24508F" }), {}, DUGOUTS);
    // The masts rise from behind the stands.
    const masts = FLOODLIGHTS.map(({ at, turn }): Placement => ({ at: [at[0], 10.8, at[2]], turn }));
    add(part("floodlight"), matte({ color: "#69727A", roughness: 0.5, metalness: 0.5 }), {}, masts);
    add(part("floodlight_lamps"), this.lamp, {}, masts);
    const light = new SpriteMaterial({ map: glow(), blending: AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.8 });
    for (const { at } of FLOODLIGHTS) {
      const sprite = new Sprite(light);
      sprite.position.set(at[0] * 0.985, 35, at[2] * 0.985);
      sprite.scale.setScalar(26);
      this.glows.add(sprite);
    }
  }

  private clearDrawings(): void {
    for (const child of [...this.drawings.children]) {
      const solid = child as Solid;
      solid.geometry.dispose();
      (solid.material as Material).dispose();
      this.drawings.remove(solid);
    }
  }

  private get aspect(): number {
    return Math.max(this.host.clientWidth, 1) / Math.max(this.host.clientHeight, 1);
  }

  private resize(): void {
    const { clientWidth: width, clientHeight: height } = this.host;
    if (!width || !height) return;
    const turned = this.camera.aspect > 1 !== width > height;
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    const [right, up] = this.options.shift?.(width / height) ?? [0, 0];
    if (right || up) this.camera.setViewOffset(width, height, -right * width, up * height, width, height);
    this.camera.updateProjectionMatrix();
    if (turned || !this.players.length) {
      this.goal = this.framing();
      this.rig = this.goal;
    }
  }

  private lost = (event: Event): void => {
    event.preventDefault();
    this.wake(false);
    this.options.onLost?.();
  };

  // ---------------------------------------------------------------- each frame

  private loop = (now: number): void => {
    const seconds = this.last ? Math.min((now - this.last) / 1000, 0.1) : 0;
    this.last = now;
    // A device that cannot keep up gets fewer pixels, not fewer frames.
    this.slow = seconds > 0.03 ? this.slow + 1 : Math.max(this.slow - 0.5, 0);
    if (this.slow > 18 && this.ratio > 0.8) {
      this.ratio = Math.max(this.ratio * 0.8, 0.75);
      this.slow = 0;
      this.resize();
    }
    this.render(this.options.tick(seconds), seconds);
    this.frame = requestAnimationFrame(this.loop);
  };

  private step(moment: Moment | null, seconds: number): void {
    if (!this.options.still) this.clock += seconds;
    let ball: V3, turn = IDENTITY;
    if (moment) {
      this.players = moment.players;
      ({ ball, turn } = moment);
      this.playing = true;
      this.ballAt = ball;
    } else {
      if (this.playing) this.squad.enter(this.players);
      this.playing = false;
      const held = this.held;
      const spots = held && held.id !== "ball" ? this.targets.map((t, k) => (token(k) === held.id ? held.at : t)) : this.targets;
      const goal: V3 = held?.id === "ball" ? [held.at[0], RADIUS, held.at[1]] : this.ballTarget;
      const from = this.ballAt ?? goal;
      const share = held?.id === "ball" || this.options.still ? 1 : 1 - Math.exp(-7 * seconds);
      ball = [from[0] + (goal[0] - from[0]) * share, Math.max(from[1] + (goal[1] - from[1]) * share, RADIUS), from[2] + (goal[2] - from[2]) * share];
      this.ballAt = ball;
      const grip = held && held.id !== "ball" ? spots.findIndex((_, k) => token(k) === held.id) : null;
      this.players = this.squad.advance(this.options.still ? 0.1 : seconds, spots, ball, grip);
    }

    // The camera keeps still under a player in the visitor's hand.
    if (!this.held) {
      const goal = this.view === "ball" ? follow(this.goal, ball) : this.goal;
      this.rig = this.options.still ? goal : travel(this.rig, goal, seconds);
    }
    const at = eye(this.rig);
    this.camera.position.set(...at);
    this.camera.lookAt(...this.rig.target);
    this.camera.updateMatrixWorld();
    for (const { solid, hides } of this.walls) solid.visible = !hides(at);

    // Shadows follow the view: the closer the camera, the sharper they are.
    const reach = clamp(this.rig.distance * 0.75, 16, 66);
    const [tx, , tz] = reach > 60 ? [0, 0, 0] : this.rig.target;
    const [sx, sy, sz] = this.night ? [55, 48, 74] : [60, 88, 46];
    this.sun.target.position.set(tx, 0, tz);
    this.sun.position.set(tx + sx, sy, tz + sz);
    const lens = this.sun.shadow.camera;
    if (Math.abs(lens.right - reach) > 0.5) {
      Object.assign(lens, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 260 });
      lens.updateProjectionMatrix();
    }
    this.placePlayers();
    this.placeBall(ball, turn);
  }

  private placePlayers(): void {
    const grow = figureScale(this.rig.distance);
    const label = clamp(this.rig.distance * (this.host.clientWidth <= 640 ? 0.026 : 0.0205), 0.42, 3.65);
    this.players.forEach((player, k) => {
      const body = pose(player.speed, player.stride, this.clock + k * 0.7, player.action, isKeeper(k));
      root.compose(place.set(player.at[0], 0, player.at[1]), facing.setFromAxisAngle(UP, player.facing), scale.setScalar(grow));
      this.rings.setMatrixAt(k, root);
      JOINTS.forEach(({ parent, at }, j) => {
        const [x, y, z] = body.angles[j];
        const shift = parent < 0 ? body.shift : ZERO;
        local.compose(place.set(at[0] + shift[0], at[1] + shift[1], at[2] + shift[2]), facing.setFromEuler(angles.set(x, y, z, "YXZ")), ONE);
        bones[j].multiplyMatrices(parent < 0 ? root : bones[parent], local);
        this.joints[j].setMatrixAt(k, bones[j]);
      });
      this.backs.setMatrixAt(k, bones[1]);
      const sprite = this.labels[k];
      if (sprite) {
        sprite.position.set(player.at[0], 1.95 * grow + label * 0.62, player.at[1]);
        sprite.scale.setScalar(this.held?.id === token(k) ? label * 1.25 : label);
      }
    });
    for (const mesh of [...this.joints, this.backs, this.rings]) mesh.instanceMatrix.needsUpdate = true;
  }

  private placeBall(ball: V3, turn: readonly [number, number, number, number]): void {
    const grow = figureScale(this.rig.distance);
    // Players drawn larger than life need the ball a little further from their feet.
    let near = 3, owner: PlayerState | null = null;
    for (const player of this.players) {
      const distance = Math.hypot(player.at[0] - ball[0], player.at[1] - ball[2]);
      if (distance < near) [near, owner] = [distance, player];
    }
    const push = owner ? (grow - 1) * smooth((3 - near) / 2) : 0;
    const x = ball[0] + (owner ? (ball[0] - owner.at[0]) * push : 0), z = ball[2] + (owner ? (ball[2] - owner.at[1]) * push : 0);
    // From the stands the ball needs more help than the players to be seen.
    const size = 1 + (grow - 1) * 1.9;
    this.ball.position.set(x, ball[1] + RADIUS * (size - 1), z);
    this.ball.quaternion.set(...turn);
    this.ball.scale.setScalar(size);
  }

  // ---------------------------------------------------------------- the pointer

  private listen(canvas: HTMLCanvasElement): void {
    const leave = (event: PointerEvent, keep: boolean) => {
      this.fingers.delete(event.pointerId);
      this.spread = 0;
      const held = this.held;
      if (!held || held.pointer !== event.pointerId) return;
      this.held = null;
      canvas.style.cursor = "";
      if (keep) this.options.onMove?.(held.id, [held.at[0] / PITCH.width + 0.5, held.at[1] / PITCH.length + 0.5]);
    };
    canvas.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      canvas.setPointerCapture(event.pointerId);
      const id = this.fingers.size || this.playing || !this.options.onMove ? null : this.pick(event);
      if (id) {
        const k = id === "ball" ? -1 : this.targets.findIndex((_, i) => token(i) === id);
        const from: V2 = k < 0 ? [this.ballTarget[0], this.ballTarget[2]] : this.targets[k];
        const hit = this.ground(event);
        if (hit) {
          this.held = { id, pointer: event.pointerId, dx: from[0] - hit[0], dz: from[1] - hit[1], at: from };
          canvas.style.cursor = "grabbing";
          return;
        }
      }
      this.fingers.set(event.pointerId, [event.clientX, event.clientY]);
      this.spread = 0;
    });
    canvas.addEventListener("pointermove", (event) => {
      const { held } = this;
      if (held?.pointer === event.pointerId) {
        const hit = this.ground(event);
        if (hit) held.at = [clamp(hit[0] + held.dx, -PITCH.width / 2, PITCH.width / 2), clamp(hit[1] + held.dz, -PITCH.length / 2, PITCH.length / 2)];
        return;
      }
      const from = this.fingers.get(event.pointerId);
      if (!from) {
        if (event.pointerType === "mouse" && !held) canvas.style.cursor = !this.playing && this.pick(event) ? "grab" : "";
        return;
      }
      if (this.fingers.size === 1) this.goal = orbit(this.goal, event.clientX - from[0], event.clientY - from[1]);
      this.fingers.set(event.pointerId, [event.clientX, event.clientY]);
      if (this.fingers.size === 2) {
        const [a, b] = [...this.fingers.values()];
        const spread = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (this.spread) this.goal = zoom(this.goal, spread / this.spread);
        this.spread = spread;
      }
    });
    canvas.addEventListener("pointerup", (event) => leave(event, true));
    canvas.addEventListener("pointercancel", (event) => leave(event, false));
    canvas.addEventListener("dblclick", () => (this.goal = this.framing()));
    canvas.addEventListener(
      "wheel",
      (event) => {
        // Plain scrolling belongs to the page; a pinch on a trackpad arrives with ctrlKey.
        if (!event.ctrlKey && !event.metaKey) return;
        event.preventDefault();
        this.goal = zoom(this.goal, Math.exp(-event.deltaY * 0.01));
      },
      { passive: false },
    );
  }

  /** Moves the camera closer or further, for buttons and keys. */
  zoomBy(factor: number): void {
    this.goal = zoom(this.goal, factor);
  }

  private screen(x: number, y: number, z: number): V2 {
    place.set(x, y, z).project(this.camera);
    return [((place.x + 1) / 2) * this.host.clientWidth, ((1 - place.y) / 2) * this.host.clientHeight];
  }

  /** The player or the ball under the pointer: the nearest one, with room for a finger. */
  private pick(event: PointerEvent): TokenId | null {
    const box = this.host.getBoundingClientRect();
    const x = event.clientX - box.left, y = event.clientY - box.top;
    const { x: bx, y: by, z: bz } = this.ball.position;
    const ball = this.screen(bx, by, bz);
    if (Math.hypot(ball[0] - x, ball[1] - y) < (event.pointerType === "touch" ? 14 : 9)) return "ball";
    const top = this.labels[0] ? this.labels[0].position.y : 1.8 * figureScale(this.rig.distance);
    let best: TokenId | null = null;
    let reach = event.pointerType === "touch" ? 26 : 16;
    this.players.forEach((player, k) => {
      const feet = this.screen(player.at[0], 0, player.at[1]), head = this.screen(player.at[0], top, player.at[1]);
      const ux = head[0] - feet[0], uy = head[1] - feet[1];
      const t = clamp(((x - feet[0]) * ux + (y - feet[1]) * uy) / (ux * ux + uy * uy || 1), 0, 1);
      const distance = Math.hypot(feet[0] + ux * t - x, feet[1] + uy * t - y);
      if (distance < reach) [reach, best] = [distance, token(k)];
    });
    return best;
  }

  /** The spot of grass under the pointer. */
  private ground(event: PointerEvent): V2 | null {
    const box = this.host.getBoundingClientRect();
    place.set(((event.clientX - box.left) / box.width) * 2 - 1, 1 - ((event.clientY - box.top) / box.height) * 2, 0.5).unproject(this.camera);
    const { position } = this.camera;
    const drop = position.y - place.y;
    if (drop < 1e-4) return null;
    const t = position.y / drop;
    return [position.x + (place.x - position.x) * t, position.z + (place.z - position.z) * t];
  }
}

// Reused on every frame, so that drawing leaves nothing for the garbage collector.
const UP = new Vector3(0, 1, 0), ONE = new Vector3(1, 1, 1), ZERO: V3 = [0, 0, 0];
const root = new Matrix4(), local = new Matrix4(), place = new Vector3(), scale = new Vector3(), facing = new Quaternion(), angles = new Euler();
const bones = JOINTS.map(() => new Matrix4());
