// MYCELIUM ROOM — black & white, the mycelium inside an endless living room
// Room:   (after the screen recording in this folder) a corridor of nested
//         frames running deep into a vanishing point. Its walls are a grid of
//         tiles; when the visitor moves, the tiles fill in as a checkerboard.
//         The walls are alive: they swell and narrow in slow waves that travel
//         down the corridor, and the whole room flows toward you, faster the
//         more you move. Left/right and up/down turn the camera, so the
//         vanishing point swings across the screen.
// (Based on Team 2's "Mycelium 3D"; the earlier Team 12 sketch is in
//  "sketch before room.js".)
// Roots:  3D mycelium growing along the walls of the room, from right next to
//         you deep down the corridor
//         (redrawn in perspective every frame). A hidden growth map steers
//         it: freshly generated lightning bolts (new ones every restart), or
//         the photo images/mycelium-map.jpg (see MAP_SOURCE). Strands seek the
//         bright parts of the map and die off in its dark parts. Thin ends grow
//         feathery side shoots (motion idea from " -4.gif").
// Motion trails: the faster the visitor moves, the longer everything smears,
// white fading into black (motion idea from " -2.gif").
// Life cycle: after a while (LIFE_TIME) the roots dissolve into spores that
// swirl off down the hall into the distance; then it all grows again from the start.
// People: the RealSense hangs above the room, so it sees where you are along
// the screen and how close you stand (mouse when no camera runs).
//   walking by     -> roots sprout and race along the wall strip in front of you,
//                     more the faster and closer you walk
//   standing still -> thick roots sprout at eye height in front of you
//   left / right   -> the room turns;  coming close -> it tilts and zooms in
//   a second person comes in -> the roots dissolve into spores and it starts again
// Twist and turn: deeper than the screen the hall bends like a snake and twists
// around itself, slowly changing, quicker while people move.
// When nobody moves for a while, the camera drifts slowly by itself.
// Click to plant new mycelium.   Keys:  R = restart   S = save PNG

// ── settings ──
const BREATH_BASE = 0.2;    // calm breathing speed
const BREATH_MOUSE = 0.004;  // how much movement speeds up the breathing
const CAM_YAW = 0.32;        // how far the camera turns left/right (radians)
const CAM_PITCH = 0.2;       // how far the camera turns up/down (radians)
const FOCAL = 900;           // camera lens: smaller = stronger perspective
const ZOOM_TOP = 1.35;       // zoom when the visitor is at the top (zoomed in)
const ZOOM_BOTTOM = 0.95;    // zoom when the visitor is at the bottom (zoomed out)
const CAM_BREATH_RATE = 0.035; // breaths of the camera (phase per frame at full movement)
const CAM_BREATH_DOLLY = 70; // how far the camera moves in and out with each breath
const CAM_BREATH_SWAY = 0.035; // how much the camera sways and nods (radians)
const CAM_BREATH_ROLL = 0.025; // how much the camera rolls (radians)
const CAM_BREATH_WAKE = 6;   // movement speed at which the camera breathes fully
const GROW_SPEED = 0.1;      // 0..1, how fast the mycelium grows on its own
const MAX_TIPS = 500;        // max growing mycelium tips at once
const MAP_STEER = 0.9;       // how strongly strands follow the hidden photo
const FEATHER = 0.18;        // chance per step that a thin end grows a feather shoot
const ROOT_INSET = 0.96;     // how close the roots lie to the walls (1 = on the wall, smaller = further in)
const ROOT_BREATH = 14;      // how far the roots rise and sink with the breath
const MAX_SEGS = 40000;      // max root segments (keeps drawing fast)
const TRAIL_CALM = 255;      // background alpha when calm (255 = no trails)
const TRAIL_FAST = 150;      // background alpha when moving fast (lower = longer trails)
const BG = [0, 0, 0];        // black: white trails fade into it
const IDLE_AFTER = 12000;    // ms without movement before the camera drifts by itself
const DWELL_START = 700;     // ms a person must stand still before roots sprout in front of them
const DWELL_RADIUS = 25;     // how still a person must be (pixels) to count as standing
const DWELL_MAX_W = 12;      // thickest root a long rest can grow
const IDLE_DRIFT = 0.75;     // how far the idle camera wanders (0..1)
const MAP_SOURCE = 'photo'; // growth map: 'photo' (images/mycelium-map.jpg) or 'lightning'
const BOLTS = 3;             // lightning bolts in the growth map
// life cycle: the roots grow, turn into spores that fly off down the hall, then it all starts again
const LIFE_TIME = 90;        // seconds the roots grow before they turn into spores
const ROOT_DISSOLVE = 2.5;   // seconds the roots take to dissolve into spores
const SPORE_COUNT = 1800;    // how many spores the roots break into
const SPORE_TIME = 9;        // seconds the spores fly before everything starts again
const SPORE_PULL = 0.35;     // how hard the hall pulls the spores into the distance
const SPORE_SIZE = 2.2;      // size of a spore up close (px)
// twist and turn: the hall bends like a snake and twists around itself, more the deeper it goes
const TURN = 0.22;           // how far the hall bends left/right and up/down
const TWIST = 0.07;          // how much the hall twists around itself (per step of depth)
const TURN_SPEED = 0.12;     // how fast the bends and twists change when calm
const TURN_MOVE = 0.04;      // how much movement speeds them up
// a second person
const SECOND_HOLD = 600;     // ms a second person must be there before the roots are cleared
const SECOND_REARM = 2000;   // ms with fewer than two people before it can happen again
// people (RealSense above the room; without it the mouse is one person)
const NEAR_IS_TOP = true;    // the camera's top edge is the side next to the screen (false = bottom edge)
const FLIP_X = false;        // extra left/right mirror; the tracker already flips its image, so leave off
const FLIP_Y = false;        // extra near/far mirror; same
const WALK_COLUMN = 90;      // half width (px) of the strip in front of a person where roots grow
const WALK_SPROUT = 0.6;     // new shoots per frame a person sprouts when walking at full speed
const WALK_FULL = 10;        // walking speed (px per frame) that counts as full speed
const EYE_Y = 0.35;          // where a standing person's roots sprout (part of the height from the top)
// room
const ROOM_DEPTH = 10000;    // how far the corridor runs into the distance
const ROOM_CELL = 80;        // size of one wall tile
const ROOM_FLOW = 0.6;       // how fast the walls flow toward you when calm
const ROOM_FLOW_MOVE = 0.25; // extra flow for every bit of movement
const ROOM_SWELL = 0.12;     // how much the walls swell in and out (part of the room size)
const ROOM_CHECK_MAX = 0.12; // brightest the checkerboard tiles get (0..1), low keeps the room dark
const ROOM_CHECK_WAKE = 25;  // movement speed at which the checkerboard is fully there
const ROOM_LINES = 0.35;     // brightness of the wall grid lines near you
const ROOM_BANDS = 8;        // depth steps for fading (more = smoother, slower)

// ── state ──
let mapImg;                  // hidden growth map
let gmap;                    // its brightness per grid cell, 0..1
let breathPhase = 0;
let mouseSpeed = 0;
let px = 0, py = 0;          // smoothed viewer direction (-1 .. 1)
let lastMove = 0;            // time of the visitor's last movement
let idleBlend = 0;           // 0 = visitor steers the camera, 1 = camera drifts alone
let isIdle = false;
let people = [];             // everyone the camera sees: x, closeness, speed, how long standing
let crowdSince = 0;          // when a second person came in (ms), 0 = fewer than two
let loneSince = 0;           // when it went back to fewer than two (ms)
let crowdArmed = true;       // false after a clear, until people have been alone a while
let warpT = 0;               // time of the bends and twists
let warpX = 0, warpY = 0, warpTw = 0; // this frame's bend phases and twist
let U = 1;                   // world unit, scales with the canvas
let zoom = 1;                // current camera zoom (follows the visitor's height)
let cosY = 1, sinY = 0, cosP = 1, sinP = 0, cosR = 1, sinR = 0;
let camPhase = 0;            // the camera's own breath, only advances while the visitor moves
let camLife = 0;             // 0..1, how strongly the camera breathes right now
let dolly = 0;              // camera moved toward the scene by this much
const P = { x: 0, y: 0, s: 1 }; // result of project()
let sheet;                   // screen transform of the depth z = 0 (to map the mouse onto the roots)

let bw = 0, bh = 0;          // size of the growth area (screen plus a border)
const M = 90;                // extra border, so turning the camera never shows an edge
let segs = new Float32Array(MAX_SEGS * 7); // root segments in 3D: x0 y0 z0 x1 y1 z1 width
let segCount = 0;
let rootAlpha = 1;           // fades the roots out before a restart
let zSeed = 0;
const CELL = 5;
let grid, cols, rows;
let tips = [];
let anchors = [];            // points along grown strands, new shoots sprout from here
let totalSteps = 0;
let nextId = 1;
let idleFrames = 0;
let lifeStart = 0;           // when the current roots started growing (ms)
let sporing = false;         // true while the roots fly off as spores
let sporeStart = 0;          // when the spores were released (ms)
let spores = [];
let startFrame = 0;
let roomScroll = 0;          // how far the room has flowed toward the viewer
let roomCheck = 0;           // 0 = grid only, 1 = full checkerboard
let roomX, roomY, roomD;     // projected wall points and their depth (0 near .. 1 far)


async function setup() {
  createPosterCanvas();
  if (MAP_SOURCE === 'photo') mapImg = await loadImage('images/mycelium-map.jpg');
  build();
}

function build() {
  U = height / 1200;
  noiseSeed(floor(random(100000)));
  updateCamera();
  startMycelium();
  background(...BG);
}

function windowResized() {
  resizeCanvas(...posterCanvasSize());
  if (gmap) build();
}

function keyPressed() {
  if (key === 'r' || key === 'R') build();
  if (key === 's' || key === 'S') saveCanvas('mycelium', 'png');
}

function mousePressed() {
  if (!gmap) return;
  // plant new mycelium where you click
  const b = toSheet(mouseX, mouseY);
  idleFrames = 0;
  for (let k = 0; k < 3; k++) addTip(b.x, b.y, random(TWO_PI), random(8, 14));
}

function draw() {
  if (!gmap) return; // still loading

  updatePeople();
  checkCrowd();
  // the fastest walker drives the breathing and the trails;
  // where people stand turns the camera, the closest one brings it near
  let v = 0, sumX = 0, closest = 0;
  for (const p of people) {
    v = max(v, p.speed);
    sumX += p.x;
    closest = max(closest, p.close);
  }
  mouseSpeed = lerp(mouseSpeed, min(v * 3, 80), 0.06);
  breathPhase += BREATH_BASE + mouseSpeed * BREATH_MOUSE;

  // nobody moving for a while: the camera takes over and drifts by itself
  if (v > 1.5) lastMove = millis();
  const idle = isIdle = millis() - lastMove > IDLE_AFTER;
  idleBlend = lerp(idleBlend, idle ? 1 : 0, idle ? 0.005 : 0.05); // ease in slowly, hand back quickly
  const tt = millis() * 0.0001;
  const driftX = (noise(tt, 11) - 0.5) * 2 * IDLE_DRIFT + 0.25 * sin(tt * 3.1);
  const driftY = (noise(tt, 77) - 0.5) * 2 * IDLE_DRIFT + 0.25 * sin(tt * 2.3);

  // smoothed viewer direction moves the camera: left/right turns it,
  // coming close (-1) tilts it and zooms in
  const vx = constrain((sumX / people.length - width / 2) / (width / 2), -1, 1);
  const vy = 1 - 2 * closest;
  px = lerp(px, lerp(vx, constrain(driftX, -1, 1), idleBlend), 0.06);
  py = lerp(py, lerp(vy, constrain(driftY, -1, 1), idleBlend), 0.06);
  updateWarp();
  breatheCamera();
  updateCamera();

  // motion trails: fade the last frame into a dark warm grey
  noStroke();
  fill(...BG, map(mouseSpeed, 0, 30, TRAIL_CALM, TRAIL_FAST, true));
  rect(0, 0, width, height);

  drawRoom();            // the living room around everything
  walkGrow();            // people walking by / standing still sprout roots
  growMycelium();        // middle layer
  drawRoots();
  drawSpores();
}

// ─────────────────────────────────────────────
// 3D CAMERA
// World: origin at the centre of the screen, y down, z toward the viewer.
// The roots lie around z = 0, inside the room.
// ─────────────────────────────────────────────

// the camera breathes like a living thing while the visitor moves.
// Movement wakes it up; when the movement stops, its breathing slows down and
// it settles back to rest, holding still.
function breatheCamera() {
  const awake = constrain(mouseSpeed / CAM_BREATH_WAKE, 0, 1);
  // wakes up quickly, calms down slowly
  camLife = lerp(camLife, awake, awake > camLife ? 0.05 : 0.02);
  // the breath only moves on while the camera is awake, so it truly stops
  camPhase += CAM_BREATH_RATE * camLife;
}

function updateCamera() {
  // breath shape: quicker in-breath, longer out-breath, never quite regular
  const irregular = 0.85 + 0.3 * noise(camPhase * 0.3, 500);
  const br = sin(camPhase + 0.4 * sin(camPhase)) * irregular;  // -1 .. 1
  const sway = noise(camPhase * 0.5, 900) - 0.5;                // slow wandering
  const life = camLife;

  // far things shift with the viewer, near things against: real parallax.
  // Up/down tilts the view, and the top zooms in.
  // On top of that the breath: drift in on the in-breath, nod, sway and roll.
  const yaw = -px * CAM_YAW + life * CAM_BREATH_SWAY * 2 * sway;
  const pitch = -py * CAM_PITCH + life * CAM_BREATH_SWAY * br;
  const roll = life * CAM_BREATH_ROLL * sin(camPhase * 0.5 + 1.3);
  dolly = life * CAM_BREATH_DOLLY * U * (0.5 + 0.5 * br);
  zoom = map(py, -1, 1, ZOOM_TOP, ZOOM_BOTTOM);
  cosY = cos(yaw); sinY = sin(yaw);
  cosP = cos(pitch); sinP = sin(pitch);
  cosR = cos(roll); sinR = sin(roll);

  // transform of the flat depth z = 0, used to find where the mouse points among the roots
  project(0, 0, 0);
  const e = P.x, f = P.y;
  project(100, 0, 0);
  const a = (P.x - e) / 100, b = (P.y - f) / 100;
  project(0, 100, 0);
  const c = (P.x - e) / 100, d = (P.y - f) / 100;
  const det = a * d - b * c;
  sheet = { a, b, c, d, e, f, ia: d / det, ib: -b / det, ic: -c / det, id: a / det };
}

// world point -> screen; result in P (x, y and perspective scale s)
function project(x, y, z) {
  // bent space: deeper than the screen the hall twists around its middle
  // and bends sideways, so everything in it (walls, roots, spores) goes along
  if (z < 0) {
    const u = -z / (FOCAL * U);                      // depth in lens lengths
    const a = u * warpTw;
    const ca = Math.cos(a), sa = Math.sin(a);
    const xr = x * ca - y * sa;
    y = x * sa + y * ca;
    x = xr;
    const f = FOCAL * U * TURN * u;
    x += f * Math.sin(u * 0.45 + warpX);
    y += f * Math.sin(u * 0.35 + warpY);
  }
  const x1 = x * cosY + z * sinY;
  const z1 = -x * sinY + z * cosY;
  const y1 = y * cosP - z1 * sinP;
  const z2 = y * sinP + z1 * cosP;
  const f = FOCAL * U;
  const s = (f / max(f - z2 - dolly, 1)) * zoom;   // dolly: camera moved closer
  const sx = x1 * s, sy = y1 * s;
  P.x = width / 2 + sx * cosR - sy * sinR;           // roll around the view axis
  P.y = height / 2 + sx * sinR + sy * cosR;
  P.s = s;
}

// screen point -> mycelium buffer point
function toSheet(sx, sy) {
  const dx = sx - sheet.e, dy = sy - sheet.f;
  const wx = sheet.ia * dx + sheet.ic * dy;
  const wy = sheet.ib * dx + sheet.id * dy;
  return { x: wx + width / 2 + M, y: wy + height / 2 + M };
}

// ─────────────────────────────────────────────
// MIDDLE LAYER — mycelium steered by the hidden photo
// ─────────────────────────────────────────────

function startMycelium() {
  bw = width + 2 * M;
  bh = height + 2 * M;
  segCount = 0;
  rootAlpha = 1;
  zSeed = random(1000);
  cols = ceil(bw / CELL);
  rows = ceil(bh / CELL);
  grid = new Int32Array(cols * rows).fill(0);
  tips = [];
  anchors = [];
  totalSteps = 0;
  idleFrames = 0;
  startFrame = frameCount;
  lifeStart = millis();
  sporing = false;
  spores = [];
  buildGrowthMap();

  // main trunk from the brightest spot at the bottom, plus a few from the sides
  const bottom = brightest((u) => [bw * lerp(0.3, 0.7, u), bh - 8]);
  addTip(bottom[0], bottom[1], -HALF_PI, 26);
  const left = brightest((u) => [8, bh * lerp(0.4, 0.95, u)]);
  addTip(left[0], left[1], -0.4, 18);
  const right = brightest((u) => [bw - 8, bh * lerp(0.3, 0.9, u)]);
  addTip(right[0], right[1], PI + 0.4, 18);
  const top = brightest((u) => [bw * lerp(0.15, 0.85, u), 8]);
  addTip(top[0], top[1], HALF_PI, 14);
}

// the growth map, one value per grid cell (never drawn): either freshly
// generated lightning (new bolts every restart) or the photo
function buildGrowthMap() {
  const g = createGraphics(cols, rows);
  g.pixelDensity(1);
  g.background(0);
  if (MAP_SOURCE === 'photo' && mapImg) {
    // cover the buffer, like CSS background-size: cover
    const s = max(cols / mapImg.width, rows / mapImg.height);
    const w = mapImg.width * s, h = mapImg.height * s;
    g.image(mapImg, (cols - w) / 2, (rows - h) / 2, w, h);
  } else {
    drawLightning(g);
  }
  g.loadPixels();

  let m = new Float32Array(cols * rows);
  let lo = 1, hi = 0;
  for (let i = 0; i < cols * rows; i++) {
    const v = (g.pixels[i * 4] + g.pixels[i * 4 + 1] + g.pixels[i * 4 + 2]) / 765;
    m[i] = v;
    lo = min(lo, v);
    hi = max(hi, v);
  }
  g.remove();

  // stretch the contrast, then soften so strands can "feel" a vein nearby
  for (let i = 0; i < m.length; i++) m[i] = constrain((m[i] - lo) / max(hi - lo, 0.001), 0, 1);
  for (let pass = 0; pass < 2; pass++) m = blurMap(m);
  gmap = m;
}

// lightning: a few bolts striking down from the top, each zig-zagging and
// forking into thinner side branches. Drawn at grid size (1 px = 1 cell).
function drawLightning(g) {
  g.strokeCap(ROUND);
  g.blendMode(LIGHTEST); // overlapping strokes keep the brightest value
  for (let b = 0; b < BOLTS; b++) {
    const x = cols * random(0.15, 0.85);
    // main bolt aims at a point near the bottom, side bolts end sooner
    const len = rows * (b === 0 ? random(0.95, 1.1) : random(0.5, 0.85));
    bolt(g, x, -2, HALF_PI + random(-0.25, 0.25), len, b === 0 ? 3.2 : 2.2, 0);
  }
}

function bolt(g, x, y, a, len, w, depth) {
  const home = a;
  let travelled = 0;
  while (travelled < len && w > 0.4) {
    // sharp zig-zags, always pulled back toward the bolt's own direction
    a = home + random(-0.7, 0.7);
    const step = random(2, 5);
    const nx = x + cos(a) * step, ny = y + sin(a) * step;
    // faint wide glow (lets strands nearby find the bolt), then the bright core
    g.stroke(45);
    g.strokeWeight(w * 5);
    g.line(x, y, nx, ny);
    g.stroke(255 * min(1, 0.45 + w / 3));
    g.strokeWeight(w);
    g.line(x, y, nx, ny);
    x = nx;
    y = ny;
    travelled += step;
    // fork: a thinner branch splits off and heads out sideways and down
    if (depth < 3 && random() < 0.09) {
      const side = random() < 0.5 ? -1 : 1;
      bolt(g, x, y, home + side * random(0.4, 0.9), (len - travelled) * random(0.3, 0.7), w * 0.6, depth + 1);
    }
    w *= 0.997;
  }
}

function blurMap(src) {
  const out = new Float32Array(src.length);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      let sum = 0, n = 0;
      for (let j = -1; j <= 1; j++) {
        for (let i = -1; i <= 1; i++) {
          const gx = x + i, gy = y + j;
          if (gx >= 0 && gy >= 0 && gx < cols && gy < rows) {
            sum += src[gy * cols + gx];
            n++;
          }
        }
      }
      out[y * cols + x] = sum / n;
    }
  }
  return out;
}

function mapAt(x, y) {
  const cx = floor(x / CELL), cy = floor(y / CELL);
  if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) return 0;
  return gmap[cy * cols + cx];
}

// try points along a line, return the one on the brightest part of the photo
function brightest(at) {
  let best = at(0.5), bv = -1;
  for (let i = 0; i < 40; i++) {
    const p = at(random());
    const v = mapAt(p[0], p[1]);
    if (v > bv) { bv = v; best = p; }
  }
  return best;
}

function addTip(x, y, a, w, feather = false, sprout = false) {
  if (tips.length >= MAX_TIPS) return;
  tips.push({
    x, y, a, home: a, w, id: nextId++, steps: 0,
    feather, life: feather ? floor(random(3, 10)) : Infinity, sprout,
  });
}

// everyone the RealSense sees (from above: x = where along the screen,
// y = how close to the screen). Each is matched to the nearest person of the
// last frame, so speed and standing time carry over.
function updatePeople() {
  const now = [];
  const blobs = poster.blobs;
  if (blobs && blobs.length) {
    for (const b of blobs) {
      let x = b.x <= 1.5 ? b.x * width : b.x;
      let y = b.y <= 1.5 ? b.y * height : b.y;
      if (FLIP_X) x = width - x;
      if (FLIP_Y) y = height - y;
      now.push({ x, y });
    }
  } else {
    now.push({ x: poster.position.x, y: poster.position.y });
  }
  for (const p of now) {
    let best = null, bd = (120 * U) ** 2;
    for (const o of people) {
      const d = (o.x - p.x) ** 2 + (o.y - p.y) ** 2;
      if (d < bd) { bd = d; best = o; }
    }
    p.speed = best ? lerp(best.speed, dist(p.x, p.y, best.x, best.y), 0.3) : 0;
    p.close = constrain(NEAR_IS_TOP ? 1 - p.y / height : p.y / height, 0, 1);
    if (best && dist(p.x, p.y, best.ax, best.ay) < DWELL_RADIUS * U) {
      p.ax = best.ax; p.ay = best.ay;
      p.dwell = best.dwell + deltaTime;
    } else {
      p.ax = p.x; p.ay = p.y;
      p.dwell = 0;
    }
  }
  people = now;
}

// the hall's bends and twists drift slowly, quicker while people move
function updateWarp() {
  warpT += (TURN_SPEED + mouseSpeed * TURN_MOVE) / 60;
  warpX = warpT * 0.9 + 6 * noise(warpT * 0.1, 3);
  warpY = warpT * 0.7 + 6 * noise(warpT * 0.1, 9);
  warpTw = TWIST * (2 * noise(warpT * 0.15, 21) - 1) * 2;
}

// a second person walks in: the roots dissolve into spores and fly off,
// and it all starts again. Only once per visit of two or more.
function checkCrowd() {
  const now = millis();
  if (people.length >= 2) {
    loneSince = 0;
    if (!crowdSince) crowdSince = now;
    if (crowdArmed && !sporing && now - crowdSince > SECOND_HOLD) {
      releaseSpores();
      crowdArmed = false;
    }
  } else {
    crowdSince = 0;
    if (!loneSince) loneSince = now;
    if (now - loneSince > SECOND_REARM) crowdArmed = true;
  }
}

// planting keeps the roots from turning into spores early
function wake() {
  idleFrames = 0;
}

// walking by sprouts roots all along the strip of wall in front of you, more
// the faster and closer you walk. Standing still grows thick roots at eye
// height in front of you: the longer you stand, the thicker.
function walkGrow() {
  if (sporing) return;
  const someone = poster.blobs && poster.blobs.length > 0;
  for (const p of people) {
    // walking
    const pace = constrain(p.speed / WALK_FULL, 0, 1);
    if (random() < WALK_SPROUT * pace * (0.4 + 0.6 * p.close)) {
      const b = toSheet(p.x + random(-WALK_COLUMN, WALK_COLUMN) * U, random(0.05, 0.95) * height);
      addTip(b.x, b.y, random(TWO_PI), random(2, 5) * (0.6 + 0.8 * p.close), false, true);
      wake();
    }

    // standing still (with the mouse: only while it is not idle)
    if (p.dwell < DWELL_START || (isIdle && !someone)) continue;
    const held = p.dwell - DWELL_START;
    const sx = p.ax, sy = EYE_Y * height;
    // a soft ring that grows while roots sprout, so the visitor sees it working
    const ring = min(1, held / 3000);
    noFill();
    stroke(255, 60 + 120 * ring);
    strokeWeight(1);
    circle(sx, sy, (14 + 30 * ring) * U * (1 + 0.08 * sin(millis() * 0.008)));
    if (random() < min(0.6, 0.08 + held / 5000)) {
      const b = toSheet(sx, sy);
      const w = min(DWELL_MAX_W, 2 + held / 500);
      addTip(b.x + random(-4, 4), b.y + random(-4, 4), random(TWO_PI), w, false, true);
      wake();
    }
  }
}

function growMycelium() {
  if (sporing) return;
  // old enough, or everything has stopped growing: the roots turn into spores
  if (tips.length === 0) idleFrames++;
  if (idleFrames > 240 || millis() - lifeStart > LIFE_TIME * 1000) {
    releaseSpores();
    return;
  }

  // the strip in front of each person (in growth-grid coordinates)
  const lanes = people.map((p) => {
    const e = toSheet(p.x, EYE_Y * height);
    return { x: e.x, y: e.y, half: WALK_COLUMN * U * 1.5 };
  });

  // keep the network alive: new side shoots sprout from existing strands
  // (preferring bright parts of the photo) until the screen is full
  const full =
    totalSteps > (bw * bh) / 30 ||
    segCount > MAX_SEGS * 0.85 ||
    frameCount - startFrame > 60 * 120;
  if (!full && tips.length < 40 && anchors.length > 0) {
    let an = random(anchors);
    for (let k = 0; k < 3; k++) {
      const o = random(anchors);
      if (mapAt(o.x, o.y) > mapAt(an.x, an.y)) an = o;
    }
    const side = random() < 0.5 ? -1 : 1;
    addTip(an.x, an.y, an.a + side * random(0.6, 1.4), max(1.5, an.w * 0.6));
  }

  for (let i = tips.length - 1; i >= 0; i--) {
    const t = tips[i];
    let lane = null;
    for (const l of lanes) if (abs(t.x - l.x) < l.half) { lane = l; break; }
    const near = lane !== null;
    // the photo sets the pace: fast on bright veins, slow in the dark.
    // Near the visitor everything grows fast.
    const pace = GROW_SPEED * (0.25 + 1.5 * mapAt(t.x, t.y));
    const steps = near ? 3 : random() < pace ? 1 : 0;

    for (let s = 0; s < steps; s++) {
      if (!growTip(t, near && !t.sprout ? atan2(lane.y - t.y, lane.x - t.x) : null)) {
        tips.splice(i, 1);
        break;
      }
    }
  }
}

// returns false when the tip dies
function growTip(t, target) {
  // wander, but keep pulling back toward its own direction (no circles)
  t.a += (noise(t.x * 0.01, t.y * 0.01, t.id * 0.37) - 0.5) * 0.35;
  let back = t.home - t.a;
  back = atan2(sin(back), cos(back));
  t.a += back * 0.025;

  // follow the hidden photo: feel left and right, turn toward the brighter side
  const PROBE = 14;
  const mL = mapAt(t.x + cos(t.a - 0.6) * PROBE, t.y + sin(t.a - 0.6) * PROBE);
  const mR = mapAt(t.x + cos(t.a + 0.6) * PROBE, t.y + sin(t.a + 0.6) * PROBE);
  t.a += (mR - mL) * MAP_STEER;

  // lean toward the visitor
  if (target !== null) {
    let diff = target - t.a;
    diff = atan2(sin(diff), cos(diff));
    t.a += diff * 0.06;
  }

  const step = 3;
  const nx = t.x + cos(t.a) * step;
  const ny = t.y + sin(t.a) * step;

  const cx = floor(nx / CELL), cy = floor(ny / CELL);
  if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) return false;

  // fuse into another strand (makes the net-like loops)
  const owner = grid[cy * cols + cx];
  const fused = t.steps > 10 && owner !== 0 && owner !== t.id && random() < 0.5;

  if (!drawSegment(t.x, t.y, nx, ny, t.w)) return false;
  markGrid(nx, ny, t.w, t.id);

  t.x = nx;
  t.y = ny;
  t.steps++;
  t.w *= 0.998;
  totalSteps++;
  if (fused) return false;

  // feather shoots are short and do not branch further
  if (t.feather) return t.steps < t.life;

  if (t.steps % 8 === 0) anchors.push({ x: t.x, y: t.y, a: t.a, w: t.w });

  // strands starve in the dark parts of the photo
  const here = mapAt(t.x, t.y);
  if (t.steps > 20 && here < 0.12 && random() < 0.04) return false;

  // branch, more often on bright veins
  if (t.w > 1.1 && t.steps > 4 && random() < 0.04 + 0.08 * here) {
    const side = random() < 0.5 ? -1 : 1;
    addTip(t.x, t.y, t.a + side * random(0.35, 0.8), t.w * 0.7, false, t.sprout);
    t.w *= 0.9;
  }

  // thin ends grow feathery side shoots, like frost
  if (t.w < 2.2 && random() < FEATHER) {
    const side = random() < 0.5 ? -1 : 1;
    addTip(t.x, t.y, t.a + side * random(0.5, 1.1), max(0.7, t.w * 0.7), true);
  }
  return t.w > 0.6;
}

function markGrid(x, y, w, id) {
  const r = max(0, floor(w / 2 / CELL));
  const cx = floor(x / CELL), cy = floor(y / CELL);
  for (let j = -r; j <= r; j++) {
    for (let i = -r; i <= r; i++) {
      const gx = cx + i, gy = cy + j;
      if (gx >= 0 && gy >= 0 && gx < cols && gy < rows) grid[gy * cols + gx] = id;
    }
  }
}

// depth of the roots at a point of the grid: a smooth hilly field, so strands
// that meet in the grid also meet in 3D
// grid point -> world point on the room's walls (stored in W).
// The flat growth grid is wrapped onto the corridor: the edge of the grid lies
// on the walls right next to you, the middle of the grid lies deep down the
// corridor, and the very middle on its far end. Each point is put at the depth
// where the wall shows up at that spot on the screen, so with the camera at
// rest the roots appear where they grew, but in 3D they cling to the walls.
const W = { x: 0, y: 0, z: 0 };
function toWorld(x, y) {
  const fx = x - M - width / 2, fy = y - M - height / 2;
  const f = FOCAL * U;
  const rMin = f / (f + ROOM_DEPTH * U);            // the far end of the corridor
  // how far out the point is, 1 = at the screen's edge (rectangular, like the room)
  const r = max(abs(fx) / (width / 2), abs(fy) / (height / 2), rMin);
  W.x = (fx / r) * ROOT_INSET;
  W.y = (fy / r) * ROOT_INSET;
  W.z = f * (1 - 1 / r);                            // the wall appears at size r at this depth
}

// store one root segment in 3D; returns false when the store is full
function drawSegment(x0, y0, x1, y1, w) {
  if (segCount >= MAX_SEGS) return false;
  const i = segCount * 7;
  toWorld(x0, y0);
  segs[i] = W.x; segs[i + 1] = W.y; segs[i + 2] = W.z;
  toWorld(x1, y1);
  segs[i + 3] = W.x; segs[i + 4] = W.y; segs[i + 5] = W.z;
  segs[i + 6] = w;
  segCount++;
  return true;
}

// draw every root segment in perspective. Segments are grouped by line width
// and depth shade, so the whole network costs only a few stroke calls.
function drawRoots() {
  const ctx = drawingContext;
  const paths = new Map();
  const wave = ROOT_BREATH * U;

  for (let k = 0; k < segCount; k++) {
    const i = k * 7;
    // roots slowly rise and sink with the breath
    const z0 = segs[i + 2] + wave * sin(breathPhase * 0.7 + segs[i + 1] * 0.01);
    const z1 = segs[i + 5] + wave * sin(breathPhase * 0.7 + segs[i + 4] * 0.01);
    project(segs[i], segs[i + 1], z0);
    const x0 = P.x, y0 = P.y, s0 = P.s;
    project(segs[i + 3], segs[i + 4], z1);

    const w = segs[i + 6] * (s0 + P.s) * 0.5;      // near roots look thicker
    const wi = min(24, round(w * 2));               // width in half pixels
    const near = (s0 + P.s) * 0.5 / zoom;           // 1 = at the screen, small = deep in the corridor
    const shade = near < 0.35 ? 0 : near < 0.7 ? 1 : 2; // far, middle, near
    const key = shade * 100 + wi;

    let path = paths.get(key);
    if (!path) { path = new Path2D(); paths.set(key, path); }
    path.moveTo(x0, y0);
    path.lineTo(P.x, P.y);
  }

  ctx.save();
  ctx.globalAlpha = rootAlpha;
  ctx.lineCap = 'round';
  for (const [key, path] of paths) {
    const shade = floor(key / 100), wi = key % 100;
    const g = [150, 205, 255][shade];   // far roots dimmer, near roots pure white
    ctx.strokeStyle = `rgb(${g},${g},${g})`;
    ctx.lineWidth = max(0.4, wi / 2);
    ctx.stroke(path);
  }

  // the growing front glows a little brighter
  ctx.fillStyle = '#fff';
  for (const t of tips) {
    toWorld(t.x, t.y);
    project(W.x, W.y, W.z + wave * sin(breathPhase * 0.7 + W.y * 0.01));
    const r = (t.feather ? 0.8 : 1 + t.w * 0.25) * P.s;
    ctx.beginPath();
    ctx.arc(P.x, P.y, r, 0, TWO_PI);
    ctx.fill();
  }
  ctx.restore();
}

// ─────────────────────────────────────────────
// ROOM — an endless corridor with living walls
// The cross-section is the poster's rectangle, cut into tiles. Rings of these
// tiles run from just in front of the screen deep into the distance and flow
// slowly toward the viewer. Every ring swells and narrows on its own, and the
// swelling travels down the corridor like a slow breath.
// ─────────────────────────────────────────────

function drawRoom() {
  const ctx = drawingContext;
  const step = ROOM_CELL * U;
  const zNear = 260 * U, zFar = -ROOM_DEPTH * U;
  const n = ceil((zNear - zFar) / step);          // rings
  const RX = width / 2, RY = height / 2;
  const nx = max(2, round((2 * RX) / step)), ny = max(2, round((2 * RY) / step));
  const K = 2 * (nx + ny);                         // points around one ring

  // flow toward the viewer; movement speeds it up and wakes the checkerboard
  roomScroll += (ROOM_FLOW + mouseSpeed * ROOM_FLOW_MOVE) * U;
  roomCheck = lerp(roomCheck, constrain(mouseSpeed / ROOM_CHECK_WAKE, 0, 1), 0.04);
  const k0 = floor(roomScroll / step);
  const frac = roomScroll - k0 * step;

  const size = (n + 1) * K;
  if (!roomX || roomX.length !== size) {
    roomX = new Float32Array(size);
    roomY = new Float32Array(size);
    roomD = new Float32Array(n + 1);
  }

  // project every wall point
  const slow = breathPhase * 0.08;
  for (let i = 0; i <= n; i++) {
    const g = i + k0;                              // this ring's own number, it keeps it while flowing
    const z = zNear - i * step + frac;
    roomD[i] = constrain((zNear - z) / (zNear - zFar), 0, 1);
    const wave = 0.5 + 0.5 * sin(slow - g * 0.3);  // swelling that travels down the corridor
    for (let k = 0; k < K; k++) {
      let x, y;
      if (k < nx) { x = -RX + (2 * RX * k) / nx; y = -RY; }
      else if (k < nx + ny) { x = RX; y = -RY + (2 * RY * (k - nx)) / ny; }
      else if (k < 2 * nx + ny) { x = RX - (2 * RX * (k - nx - ny)) / nx; y = RY; }
      else { x = -RX; y = RY - (2 * RY * (k - 2 * nx - ny)) / ny; }
      // swell inward: a travelling wave times a lumpy noise, so no two rings match
      const lump = noise(g * 0.13, k * 0.3, zSeed + slow * 0.2);
      const sc = 1 - ROOM_SWELL * wave * (0.4 + 1.2 * lump);
      project(x * sc, y * sc, z);
      roomX[i * K + k] = P.x;
      roomY[i * K + k] = P.y;
    }
  }

  const band = (d) => min(ROOM_BANDS - 1, floor(d * ROOM_BANDS));
  ctx.save();

  // checkerboard tiles, only while the visitor moves
  if (roomCheck > 0.01) {
    const fills = [];
    for (let b = 0; b < ROOM_BANDS; b++) fills.push(new Path2D());
    for (let i = 0; i < n; i++) {
      const path = fills[band(roomD[i])];
      const a = i * K, c = (i + 1) * K;
      for (let k = 0; k < K; k++) {
        if (((i + k0 + k) & 1) !== 0) continue;
        const k1 = (k + 1) % K;
        path.moveTo(roomX[a + k], roomY[a + k]);
        path.lineTo(roomX[a + k1], roomY[a + k1]);
        path.lineTo(roomX[c + k1], roomY[c + k1]);
        path.lineTo(roomX[c + k], roomY[c + k]);
        path.closePath();
      }
    }
    for (let b = 0; b < ROOM_BANDS; b++) {
      const d = (b + 0.5) / ROOM_BANDS;
      ctx.fillStyle = `rgba(255,255,255,${roomCheck * ROOM_CHECK_MAX * (1 - 0.6 * d)})`;
      ctx.fill(fills[b]);
    }
  }

  // grid lines: the rings and the lines running down the corridor
  const lines = [];
  for (let b = 0; b < ROOM_BANDS; b++) lines.push(new Path2D());
  for (let i = 0; i <= n; i++) {
    const path = lines[band(roomD[i])];
    const a = i * K;
    path.moveTo(roomX[a], roomY[a]);
    for (let k = 1; k < K; k++) path.lineTo(roomX[a + k], roomY[a + k]);
    path.closePath();
    if (i < n) {
      const c = (i + 1) * K;
      for (let k = 0; k < K; k++) {
        path.moveTo(roomX[a + k], roomY[a + k]);
        path.lineTo(roomX[c + k], roomY[c + k]);
      }
    }
  }
  ctx.lineWidth = max(0.5, U);
  for (let b = 0; b < ROOM_BANDS; b++) {
    const d = (b + 0.5) / ROOM_BANDS;
    ctx.strokeStyle = `rgba(255,255,255,${ROOM_LINES * Math.pow(1 - d, 1.2) + 0.04})`;
    ctx.stroke(lines[b]);
  }
  ctx.restore();
}

// ─────────────────────────────────────────────
// SPORES — the end of a life: the roots break up into spores that drift off
// down the hall into the distance, then everything starts from the beginning
// ─────────────────────────────────────────────

function releaseSpores() {
  sporing = true;
  sporeStart = millis();
  tips = [];
  spores = [];
  if (segCount === 0) { startMycelium(); return; }
  const n = min(SPORE_COUNT, segCount);
  for (let k = 0; k < n; k++) {
    // a random point on a random root segment
    const i = floor(random(segCount)) * 7, u = random();
    spores.push({
      x: lerp(segs[i], segs[i + 3], u),
      y: lerp(segs[i + 1], segs[i + 4], u),
      z: lerp(segs[i + 2], segs[i + 5], u),
      vx: random(-0.5, 0.5) * U, vy: random(-0.5, 0.5) * U, vz: 0,
      delay: random(ROOT_DISSOLVE),   // thick and thin roots don't all let go at once
      seed: random(1000),
      size: random(0.5, 1.3),
    });
  }
}

function drawSpores() {
  if (!sporing) return;
  const age = (millis() - sporeStart) / 1000;
  rootAlpha = max(0, 1 - age / ROOT_DISSOLVE);      // the roots dissolve into the spores
  if (age > SPORE_TIME) { startMycelium(); return; }

  const far = ROOM_DEPTH * U;
  const BANDS = 6;
  const paths = [];
  for (let b = 0; b < BANDS; b++) paths.push(new Path2D());
  for (const s of spores) {
    if (age < s.delay) continue;
    const t = age - s.delay;
    // swirl like dust in a draught, drift to the middle of the hall,
    // and get pulled ever faster into the distance
    s.vx += (noise(s.seed, t * 0.6) - 0.5) * 0.8 * U - s.x * 0.0015;
    s.vy += (noise(s.seed + 50, t * 0.6) - 0.5) * 0.8 * U - s.y * 0.0015;
    s.vz -= SPORE_PULL * U * (0.5 + s.size);
    s.vx *= 0.96; s.vy *= 0.96;
    s.x += s.vx; s.y += s.vy; s.z += s.vz;
    if (s.z < -far) continue;
    project(s.x, s.y, s.z);
    const r = max(0.5, SPORE_SIZE * s.size * P.s);
    // bright up close, fading into the distance, flaring up as it lets go
    const d = constrain(-s.z / far, 0, 1);
    const a = (1 - d) * min(1, t * 3);
    const b = min(BANDS - 1, floor(a * BANDS));
    paths[b].rect(P.x - r / 2, P.y - r / 2, r, r);
  }
  const ctx = drawingContext;
  ctx.save();
  for (let b = 0; b < BANDS; b++) {
    ctx.fillStyle = `rgba(255,255,255,${(b + 0.5) / BANDS})`;
    ctx.fill(paths[b]);
  }
  ctx.restore();
}
