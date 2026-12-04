// MYCELIUM 3D — black & white, three layers in real depth
// Back:   a cluster of oyster-mushroom caps (after images/oyster-reference.jpg),
//         drawn in 3D: thick dark rims, wavy gills, each cap breathing on its own
// Middle: 3D mycelium roots rising and dipping through the depth of the scene
//         (redrawn in perspective every frame). A hidden photo
//         (images/mycelium-map.jpg) steers it: strands seek the bright veins of
//         the photo and die off in its dark parts. Thin ends grow feathery side
//         shoots (motion idea from " -4.gif").
// Front:  organic spores floating in depth in front of the mycelium
// Motion trails: the faster the visitor moves, the longer everything smears
// (motion idea from " -2.gif").
// The tracked position (mouse when no camera runs) moves the 3D camera.
// Click to plant new mycelium.   Keys:  R = restart   S = save PNG

// ── settings ──
const BREATH_BASE = 0.02;    // calm breathing speed
const BREATH_MOUSE = 0.004;  // how much movement speeds up the breathing
const CAM_YAW = 0.32;        // how far the camera turns left/right (radians)
const CAM_PITCH = 0.2;       // how far the camera turns up/down (radians)
const FOCAL = 900;           // camera lens: smaller = stronger perspective
const ZOOM_TOP = 1.35;       // zoom when the visitor is at the top (zoomed in)
const ZOOM_BOTTOM = 0.95;    // zoom when the visitor is at the bottom (zoomed out)
const GROW_SPEED = 0.5;      // 0..1, how fast the mycelium grows on its own
const MAX_TIPS = 500;        // max growing mycelium tips at once
const MAP_STEER = 0.9;       // how strongly strands follow the hidden photo
const FEATHER = 0.18;        // chance per step that a thin end grows a feather shoot
const ROOT_BACK = -60;       // depth of the deepest roots (caps sit further back)
const ROOT_FRONT = 220;      // depth of the roots closest to the viewer
const ROOT_BREATH = 14;      // how far the roots rise and sink with the breath
const MAX_SEGS = 40000;      // max root segments (keeps drawing fast)
const TRAIL_CALM = 210;      // background alpha when calm (high = no trails)
const TRAIL_FAST = 28;       // background alpha when moving fast (low = long trails)

// ── state ──
let mapImg;                  // hidden growth map
let gmap;                    // its brightness per grid cell, 0..1
let caps = [];
let stemBase;
let breathPhase = 0;
let mouseSpeed = 0;
let px = 0, py = 0;          // smoothed viewer direction (-1 .. 1)
let prevX = 0, prevY = 0;
let U = 1;                   // world unit, scales with the canvas
let zoom = 1;                // current camera zoom (follows the visitor's height)
let cosY = 1, sinY = 0, cosP = 1, sinP = 0;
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
let fading = 0;
let startFrame = 0;

let spores = [];

async function setup() {
  createPosterCanvas();
  mapImg = await loadImage('images/mycelium-map.jpg');
  build();
}

function build() {
  U = height / 1200;
  noiseSeed(floor(random(100000)));
  updateCamera();
  buildCaps();
  startMycelium();
  buildSpores();
  background(5);
}

function windowResized() {
  resizeCanvas(...posterCanvasSize());
  if (mapImg) build();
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

  const pos = poster.position;
  // movement speed (smoothed) drives the breathing and the trails
  const v = dist(pos.x, pos.y, prevX, prevY);
  prevX = pos.x;
  prevY = pos.y;
  mouseSpeed = lerp(mouseSpeed, min(v, 80), 0.06);
  breathPhase += BREATH_BASE + mouseSpeed * BREATH_MOUSE;

  // smoothed viewer direction moves the camera
  px = lerp(px, constrain((pos.x - width / 2) / (width / 2), -1, 1), 0.06);
  py = lerp(py, constrain((pos.y - height / 2) / (height / 2), -1, 1), 0.06);
  updateCamera();

  // motion trails: fade the last frame instead of clearing it
  noStroke();
  fill(5, map(mouseSpeed, 0, 30, TRAIL_CALM, TRAIL_FAST, true));
  rect(0, 0, width, height);

  drawCaps();            // back layer
  growMycelium();        // middle layer
  drawRoots();
  drawSpores();          // front layer
}

// ─────────────────────────────────────────────
// 3D CAMERA
// World: origin at the centre of the screen, y down, z toward the viewer.
// The roots lie around z = 0, the caps behind, the spores in front.
// ─────────────────────────────────────────────

function updateCamera() {
  // far things shift with the viewer, near things against: real parallax.
  // Up/down tilts so the top brings the caps closer, and the top zooms in.
  const yaw = -px * CAM_YAW, pitch = -py * CAM_PITCH;
  zoom = map(py, -1, 1, ZOOM_TOP, ZOOM_BOTTOM);
  cosY = cos(yaw); sinY = sin(yaw);
  cosP = cos(pitch); sinP = sin(pitch);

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
  const x1 = x * cosY + z * sinY;
  const z1 = -x * sinY + z * cosY;
  const y1 = y * cosP - z1 * sinP;
  const z2 = y * sinP + z1 * cosP;
  const f = FOCAL * U;
  const s = (f / max(f - z2, 1)) * zoom;
  P.x = width / 2 + x1 * s;
  P.y = height / 2 + y1 * s;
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
// BACK LAYER — oyster-mushroom caps in 3D
// ─────────────────────────────────────────────

function buildCaps() {
  // a cluster like the reference photo: big caps far back and high,
  // small caps close to the viewer and low, all stems meeting at the bottom
  stemBase = { x: 0, y: 700 * U, z: -280 * U };
  const layout = [
    // x,   y,    z,    R,   span, turn
    [-60, 120, -620, 520, 1.35, -0.25],
    [170, 10, -520, 330, 1.15, 0.4],
    [-170, 300, -420, 290, 1.1, -0.45],
    [110, 340, -330, 250, 1.05, 0.3],
    [-70, 480, -230, 200, 1.0, -0.2],
    [150, 560, -150, 150, 0.95, 0.45],
    [-150, 620, -80, 110, 0.9, -0.5],
  ];
  caps = layout.map(([x, y, z, R, span, turn], k) => ({
    x: (x + random(-20, 20)) * U,
    y: (y + random(-20, 20)) * U,
    z: z * U,
    R: R * random(0.9, 1.1) * U,
    span: PI * span,
    turn: turn + random(-0.1, 0.1),   // turned left/right around its stem
    tilt: random(0.35, 0.6),          // leaning back
    cup: random(0.18, 0.3),           // how much the rim curls toward you
    seed: random(1000),
    phase: k * 0.9,                   // each cap breathes a little later
  }));
}

// a point on a cap: angle a in the fan (0 = up), radius r -> screen (P)
function capPoint(c, a, r, R) {
  const lx = sin(a) * r;
  const ly = -cos(a) * r;
  const lz = c.cup * (r / R) * (r / R) * R;          // rim curls toward you
  const ct = cos(c.tilt), st = sin(c.tilt);          // lean back
  const y1 = ly * ct - lz * st;
  const z1 = ly * st + lz * ct;
  const cr = cos(c.turn), sr = sin(c.turn);          // turn around the stem
  const x2 = lx * cr + z1 * sr;
  const z2 = -lx * sr + z1 * cr;
  project(c.x + x2, c.y + y1, c.z + z2);
}

function drawCaps() {
  const ctx = drawingContext;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // stems first, so the caps cover them
  project(stemBase.x, stemBase.y, stemBase.z);
  const bx = P.x, by = P.y;
  for (const c of caps) {
    project(c.x, c.y, c.z);
    ctx.strokeStyle = 'rgb(48,48,48)';
    ctx.lineWidth = c.R * 0.1 * P.s;
    ctx.beginPath();
    ctx.moveTo(P.x, P.y);
    ctx.lineTo(bx, by);
    ctx.stroke();
  }

  for (const c of caps) drawCap(ctx, c); // far to near
  ctx.restore();
}

function drawCap(ctx, c) {
  const b = sin(breathPhase - c.phase);       // this cap's breath, -1 .. 1
  const R = c.R * (1 + 0.05 * b);
  const a0 = -c.span / 2, a1 = c.span / 2;
  const rim = (a) =>
    R * (0.82 + 0.28 * noise(cos(a * 3) + c.seed, sin(a * 3) + c.seed, breathPhase * 0.15));
  // far caps are dimmer: depth haze
  const haze = map(c.z, -620 * U, -80 * U, 0.55, 1, true);
  project(c.x, c.y, c.z);
  const s0 = P.s;

  // rim outline points
  const RIM_N = 70;
  const rimPts = [];
  for (let i = 0; i <= RIM_N; i++) {
    const a = lerp(a0, a1, i / RIM_N);
    capPoint(c, a, rim(a), R);
    rimPts.push(P.x, P.y);
  }

  // dark body, so caps in front hide caps behind
  project(c.x, c.y, c.z);
  ctx.fillStyle = 'rgb(9,9,9)';
  ctx.beginPath();
  ctx.moveTo(P.x, P.y);
  for (let i = 0; i < rimPts.length; i += 2) ctx.lineTo(rimPts[i], rimPts[i + 1]);
  ctx.closePath();
  ctx.fill();

  // gills: long, half and short, slightly wavy, swaying with the breath
  const n = floor(R / U * 0.75);
  const g = floor(215 * haze);
  ctx.strokeStyle = `rgb(${g},${g},${g})`;
  ctx.lineWidth = max(0.5, 0.9 * s0);
  ctx.beginPath();
  for (let k = 0; k < n; k++) {
    const a = lerp(a0 + 0.04, a1 - 0.04, k / (n - 1));
    const start = k % 3 === 0 ? 0.08 : k % 3 === 1 ? 0.38 : 0.62;
    const r1 = rim(a) * 0.95;
    const bend = 0.05 * b * sin(k * 0.3 + c.seed);
    for (let j = 0; j <= 5; j++) {
      const u = j / 5;
      const aa = a + bend * u + 0.012 * sin(u * 7 + k * 0.9);
      capPoint(c, aa, lerp(R * start, r1, u), R);
      if (j === 0) ctx.moveTo(P.x, P.y);
      else ctx.lineTo(P.x, P.y);
    }
  }
  ctx.stroke();

  // thick dark rim with a thin light edge inside, like the reference
  const rg = floor(95 * haze);
  ctx.strokeStyle = `rgb(${rg},${rg},${rg})`;
  ctx.lineWidth = R * 0.055 * s0;
  ctx.beginPath();
  for (let i = 0; i < rimPts.length; i += 2) {
    if (i === 0) ctx.moveTo(rimPts[i], rimPts[i + 1]);
    else ctx.lineTo(rimPts[i], rimPts[i + 1]);
  }
  ctx.stroke();

  const hg = floor(235 * haze);
  ctx.strokeStyle = `rgb(${hg},${hg},${hg})`;
  ctx.lineWidth = max(0.6, 1.1 * s0);
  ctx.beginPath();
  for (let i = 0; i <= RIM_N; i++) {
    const a = lerp(a0, a1, i / RIM_N);
    capPoint(c, a, rim(a) * 0.965, R);
    if (i === 0) ctx.moveTo(P.x, P.y);
    else ctx.lineTo(P.x, P.y);
  }
  ctx.stroke();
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
  fading = 0;
  startFrame = frameCount;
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

// the photo, shrunk to one value per grid cell (never drawn)
function buildGrowthMap() {
  const g = createGraphics(cols, rows);
  g.pixelDensity(1);
  g.background(0);
  // cover the buffer, like CSS background-size: cover
  const s = max(cols / mapImg.width, rows / mapImg.height);
  const w = mapImg.width * s, h = mapImg.height * s;
  g.image(mapImg, (cols - w) / 2, (rows - h) / 2, w, h);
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

function addTip(x, y, a, w, feather = false) {
  if (tips.length >= MAX_TIPS) return;
  tips.push({
    x, y, a, home: a, w, id: nextId++, steps: 0,
    feather, life: feather ? floor(random(3, 10)) : Infinity,
  });
}

function growMycelium() {
  // when everything has stopped growing: fade out and start again
  if (tips.length === 0) idleFrames++;
  if (idleFrames > 240) {
    fading++;
    rootAlpha = max(0, 1 - fading / 90);
    if (fading > 90) startMycelium();
    return;
  }

  const pos = poster.position;
  const m = toSheet(pos.x, pos.y);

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
    const near = dist(t.x, t.y, m.x, m.y) < 220 * U;
    // the photo sets the pace: fast on bright veins, slow in the dark.
    // Near the visitor everything grows fast.
    const pace = GROW_SPEED * (0.25 + 1.5 * mapAt(t.x, t.y));
    const steps = near ? 3 : random() < pace ? 1 : 0;

    for (let s = 0; s < steps; s++) {
      if (!growTip(t, near ? atan2(m.y - t.y, m.x - t.x) : null)) {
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
    addTip(t.x, t.y, t.a + side * random(0.35, 0.8), t.w * 0.7);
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
function rootZ(x, y) {
  const n = noise(x * 0.0035 + zSeed, y * 0.0035 + zSeed);
  return map(n, 0.25, 0.75, ROOT_BACK, ROOT_FRONT, true) * U;
}

// grid point -> world point (stored in W)
const W = { x: 0, y: 0, z: 0 };
function toWorld(x, y) {
  W.x = x - M - width / 2;
  W.y = y - M - height / 2;
  W.z = rootZ(x, y);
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
  const zRange = (ROOT_FRONT - ROOT_BACK) * U;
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
    const depth = constrain((z0 - ROOT_BACK * U) / zRange, 0, 1);
    const shade = depth < 0.33 ? 0 : depth < 0.66 ? 1 : 2; // far, middle, near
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
    const g = [150, 200, 245][shade];   // far roots dimmer, near roots brighter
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
// FRONT LAYER — organic spores floating in depth
// ─────────────────────────────────────────────

function buildSpores() {
  spores = [];
  const n = floor((width * height) / 11000);
  for (let i = 0; i < n; i++) {
    const roll = random();
    const type = roll < 0.3 ? 'dot' : roll < 0.55 ? 'cluster' : 'cell';
    const r = type === 'cell' ? (random() < 0.35 ? random(10, 20) : random(4, 9)) : random(3, 7);
    const kids = [];
    if (type === 'cluster') {
      const k = floor(random(3, 7));
      for (let j = 0; j < k; j++) kids.push({ a: random(TWO_PI), d: random(0.6, 2.2), s: random(0.4, 1) });
    }
    const z = random(120, 460) * U;  // mostly in front of the roots
    spores.push({
      type, r: r * U, kids, z,
      x: randomSporeX(z),
      y: random(-height / 2, height / 2),
      t: random(1000),
      rot: random(TWO_PI),
      spin: random(-0.004, 0.004),
      stretch: random(0.75, 1.25),       // a bit oval, like real spores
      hairs: type === 'cell' && random() < 0.4 ? floor(random(4, 10)) : 0,
      vy: -random(0.1, 0.5) * U,
    });
  }
  spores.sort((a, b) => a.z - b.z); // far ones first
}

// a world x that lands on screen at this depth
function randomSporeX(z) {
  const s = (FOCAL * U) / (FOCAL * U - z);
  return random(-1, 1) * (width / 2 + 60) / s;
}

// soft blob shape: radius wobbles with noise, slowly changing over time
function blob(r, seed, t, rough) {
  beginShape();
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * TWO_PI;
    const n = noise(cos(a) * rough + seed, sin(a) * rough + seed, t);
    const rr = r * (0.7 + 0.6 * n);
    vertex(cos(a) * rr, sin(a) * rr);
  }
  endShape(CLOSE);
}

function drawSpores() {
  const t = frameCount * 0.01;
  const pos = poster.position;
  for (const p of spores) {
    p.y += p.vy;
    p.rot += p.spin;
    const s0 = (FOCAL * U) / (FOCAL * U - p.z);
    if (p.y < -height / 2 / s0 - 80) {
      p.y = height / 2 / s0 + 80;
      p.x = randomSporeX(p.z);
    }

    // drift, then place in 3D (near spores are bigger and move more)
    const wx = p.x + (noise(p.t, t) - 0.5) * 50 * U;
    const wy = p.y + (noise(p.t + 50, t) - 0.5) * 50 * U;
    project(wx, wy, p.z);
    let x = P.x, y = P.y;
    const sc = P.s;

    // spores drift away from the visitor
    const dx = x - pos.x, dy = y - pos.y;
    const d = sqrt(dx * dx + dy * dy);
    const reach = 100 * U * sc;
    if (d < reach && d > 0) {
      const f = ((reach - d) / reach) * 30 * U * sc;
      x += (dx / d) * f;
      y += (dy / d) * f;
    }

    const life = t * 2 + p.t;   // each spore morphs at its own pace
    push();
    translate(x, y);
    rotate(p.rot);
    scale(p.stretch * sc, sc / p.stretch);

    if (p.type === 'dot') {
      noStroke();
      fill(235);
      blob(p.r * 0.4, p.t, life, 1.2);
    } else if (p.type === 'cluster') {
      // little group of grains, like spore dust
      noStroke();
      fill(230);
      blob(p.r * 0.45, p.t, life, 1.2);
      for (const k of p.kids) {
        const kd = p.r * k.d * (1 + 0.15 * sin(life + k.a));
        push();
        translate(cos(k.a) * kd, sin(k.a) * kd);
        blob(p.r * 0.25 * k.s, p.t + k.a, life, 1.5);
        pop();
      }
    } else {
      // cell: soft wobbly membrane, inner wall and a drifting nucleus
      // (line widths divided by the scale, so near cells don't get heavy lines)
      fill(5);
      stroke(240);
      strokeWeight(1.3 / sc);
      blob(p.r, p.t, life, 1.1);

      noFill();
      stroke(200);
      strokeWeight(0.8 / sc);
      blob(p.r * 0.72, p.t + 20, life * 1.3, 1.6);

      noStroke();
      fill(240);
      const nx = (noise(p.t + 7, life * 0.5) - 0.5) * p.r * 0.5;
      const ny = (noise(p.t + 9, life * 0.5) - 0.5) * p.r * 0.5;
      push();
      translate(nx, ny);
      blob(p.r * 0.22, p.t + 40, life, 2);
      pop();

      // fine hairs that wave gently
      if (p.hairs) {
        stroke(220);
        strokeWeight(0.8 / sc);
        noFill();
        for (let h = 0; h < p.hairs; h++) {
          const a = (h / p.hairs) * TWO_PI + p.t;
          const sway = 0.4 * sin(life * 1.5 + h);
          const r0 = p.r * 1.05, r1 = p.r * 1.7;
          beginShape();
          for (let s = 0; s <= 6; s++) {
            const rr = lerp(r0, r1, s / 6);
            const aa = a + sway * (s / 6) * (s / 6);
            vertex(cos(aa) * rr, sin(aa) * rr);
          }
          endShape();
        }
      }
    }
    pop();
  }
}
