// MYCELIUM — connect the spots
// Black and white only. Everything breathes on one slow, slightly irregular breath.
//
// Back: a big mushroom, very faint, drawn in 3D like a wire model: a dome,
//   gills underneath (after images/Bildschirmfoto 2026-12-03 um 10.49.59.png)
//   and a stem that grows straight out of the roots.
// Middle (roots, in 3D): white dendritic roots like the root photo, growing out
//   of the foot of the stem in all directions, also toward and away from you:
//   thick ropes that split into ever finer, feathery fringes. Near roots are
//   brighter and thicker, far ones dim and thin.
// Front (technical): the node network of 10.35.26.png laid over the roots:
//   major branch points become nodes, joined to their parent node by straight
//   thin lines. Signals run from the stem down the network.
// Blooms (after Bildschirmfoto 2026-12-03 um 14.20.50.png): every node flowers
//   into a radial burst of spokes and small squares, tilted in 3D, some spokes
//   ending in smaller bursts. A burst flashes when a signal reaches it; lit
//   spots bloom too. A faint wire globe surrounds the roots.
// Spots: faint white spots float between the roots. Move over one and it
//   lights up, sends a glowing strand to the nearest root and sprouts roots
//   of its own. Spots you pass one after another join up. Every time you move
//   back over a lit spot it makes one more connection, so the net gets denser
//   the more you go back and forth. Nothing is ever cut.
// Camera: left/right turns the mushroom and its roots. Up brings the mushroom
//   close and tilts the view so you look up into it from below.
// After a long quiet time the whole thing fades out and grows again.
// Keys:  R = restart   S = save PNG   F = show fps
//
// Built for 60 fps: roots live in typed arrays and are projected into an
// offscreen layer, batched by brightness and width. The layer is only
// re-projected when the camera has actually turned; the breath just scales it.

// ── settings ──
const SHOW_WEB = false;       // false = plain black background, true = gill / cell web behind the roots
const HUB_Y = 0.45;           // foot of the mushroom stem, where the roots start (fraction of the poster)
const BREATH_RATE = 0.012;    // calm breathing speed (phase per frame)
const BREATH_MOVE = 0.0006;   // how much movement quickens the breath
const GROW_BUDGET = 30;       // fine-root growth steps per frame (thick roots always grow)
const MAX_SEGS = 24000;
const MAX_TIPS = 2000;
const MAX_NODES = 70;
const PRIMARIES = 8;          // main roots from the stem
const AUTO_END = 150;         // seconds without growth or new connections before it fades and regrows
const DIE_FRAMES = 180;       // length of the fade out
const DARK_FRAMES = 60;       // black pause before it starts over
const ZOOM_FAR = 1;           // zoom with the visitor at the bottom
const ZOOM_NEAR = 1.9;        // zoom with the visitor at the top (mushroom comes close)
const NEAR_STEM_Y = 0.6;      // where the foot of the stem moves to when it is close
const NEAR_EASE = 0.035;      // how softly the mushroom follows (smaller = slower)
// 3D
const ROOT_DEPTH = 230;       // how far roots reach toward / away from you
const FOCAL = 900;            // camera lens: smaller = stronger perspective
const YAW_MAX = 0.6;          // how far left/right turns the roots (radians)
const YAW_DRIFT = 0.12;       // slow turning on its own
const PITCH_FAR = 0.1;        // tilt with the visitor at the bottom (looking slightly down)
const PITCH_NEAR = -0.35;     // tilt with the visitor at the top (looking up from below)
const TURN_EPS = 0.0015;      // camera change that triggers a new projection
// mushroom in the back
const MUSH_ALPHA = 0.13;      // how visible the mushroom is (keep it low)
const MUSH_HEIGHT = 300;      // stem length
const MUSH_CAP_R = 205;       // cap radius
const MUSH_CAP_H = 150;       // cap height
// spots
const SPOTS = 160;            // white spots waiting to be connected
const SPOT_REACH = 30;        // how close (px) the visitor must pass to light a spot
const LINK_RANGE = 190;       // how far a spot reaches to connect to another spot
const CHAIN_TIME = 1500;      // ms: spots passed within this time join up
const MAX_LINKS = 600;
// network blooms (after Bildschirmfoto 2026-12-03 um 14.20.50.png)
const UMBEL_SIZE = 1;         // size of the radial bursts on network nodes
const MAX_BLOOMS = 140;       // max bursts (nodes + lit spots)
const SPOT_BLOOMS = true;     // lit spots bloom into small bursts too
const SHOW_GLOBE = true;      // faint wire sphere around the roots
const GLOBE_R = 470;          // its radius
const GLOBE_DROP = 200;       // its centre, this far below the foot of the stem
const GLOBE_ALPHA = 0.1;      // how visible it is

// ── state ──
let U = 1, W0 = 0, H0 = 0;
let hx = 0, hy = 0;           // foot of the stem / root origin
let breath = 0, b = 0, t = 0;
let prevX = 0, prevY = 0, speed = 0, vNow = 0;
let mode = 'live', modeT = 0, quiet = 0;
let showFps = false;
let rootsG, rctx;             // offscreen root layer
let fullRedraw = true;
let sx = 1, sy = 1;           // current breathing scale of the roots
let near = 0, zoom = 1;       // 0..1 how close the mushroom is, and the resulting zoom
let hsx = 0, hsy = 0;         // where the foot of the stem sits on screen
let yaw = 0, pitch = 0, lastYaw = 99, lastPitch = 99;
let cY = 1, sY = 0, cP = 1, sP = 0;
const P = { x: 0, y: 0, s: 1, d: 0.5 };   // result of project(): x, y, scale, nearness 0..1
let glowSprite;

// web holes: theta, radius, radial half, tangential half, phase
let holes = new Float32Array(0), holeCount = 0;

// root segments (world) and their projection (root layer)
const s_x0 = new Float32Array(MAX_SEGS), s_y0 = new Float32Array(MAX_SEGS), s_z0 = new Float32Array(MAX_SEGS);
const s_x1 = new Float32Array(MAX_SEGS), s_y1 = new Float32Array(MAX_SEGS), s_z1 = new Float32Array(MAX_SEGS);
const s_w = new Float32Array(MAX_SEGS);
const s_br = new Uint8Array(MAX_SEGS);      // own brightness
const p_x0 = new Float32Array(MAX_SEGS), p_y0 = new Float32Array(MAX_SEGS);
const p_x1 = new Float32Array(MAX_SEGS), p_y1 = new Float32Array(MAX_SEGS);
const p_w = new Float32Array(MAX_SEGS);
let segCount = 0, newFrom = 0;

let tips = [], nextTipId = 1;
let occ, gcols = 0, grows = 0, OC = 3;

let nodes = [], sig = [], sigTimer = 0;
let blooms = [];              // radial bursts: {x, y, z, pts, born, flash}
const BX = new Float32Array(1024), BY = new Float32Array(1024); // projected burst points

// spots and their glowing connections
let spots = [];               // {x, y, z, px, py, ps, on, glow, inside, tw}
let links = [];               // {ax..cz (3D quadratic curve), born}
let linkKeys = new Set();
let lastSpot = -1, lastSpotTime = 0;

const LEVELS = 14;
const COLS = [];
for (let i = 0; i < LEVELS; i++) {
  const v = Math.round(20 + (i / (LEVELS - 1)) * 225);
  COLS.push(`rgb(${v},${v},${v})`);
}

function setup() {
  createPosterCanvas();
  pixelDensity(Math.min(2, displayDensity()));
  frameRate(60);
  glowSprite = makeGlowSprite();
  build();
}

function build() {
  W0 = width; H0 = height;
  U = height / 1200;
  hx = width / 2; hy = height * HUB_Y;
  OC = 3 * U;

  if (rootsG) rootsG.remove();
  rootsG = createGraphics(width, height);
  rootsG.pixelDensity(pixelDensity());
  rctx = rootsG.drawingContext;

  buildWeb();
  startRoots();
  mode = 'live'; modeT = 0; quiet = 0;
}

function keyPressed() {
  if (key === 'r' || key === 'R') build();
  if (key === 's' || key === 'S') saveCanvas('mycelium-connect', 'png');
  if (key === 'f' || key === 'F') showFps = !showFps;
}

// a soft white dot, drawn once and reused for every glow
function makeGlowSprite() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.25, 'rgba(255,255,255,0.45)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  return c;
}

// ─────────────────────────────────────────────
// 3D CAMERA — world origin at the foot of the stem, y down, z toward the viewer
// ─────────────────────────────────────────────

function updateCamera(pos, k) {
  const yawT = constrain((pos.x / width) * 2 - 1, -1, 1) * YAW_MAX + YAW_DRIFT * Math.sin(t * 0.06);
  yaw += (yawT - yaw) * 0.05;
  pitch = lerp(PITCH_FAR, PITCH_NEAR, k);
  cY = Math.cos(yaw); sY = Math.sin(yaw);
  cP = Math.cos(pitch); sP = Math.sin(pitch);
  if (Math.abs(yaw - lastYaw) + Math.abs(pitch - lastPitch) > TURN_EPS) {
    lastYaw = yaw; lastPitch = pitch;
    fullRedraw = true;
  }
}

// world point -> root-layer point, result in P
function project(x, y, z) {
  x -= hx; y -= hy;
  const x1 = x * cY + z * sY;
  const z1 = -x * sY + z * cY;
  const y1 = y * cP - z1 * sP;
  const z2 = y * sP + z1 * cP;
  const f = FOCAL * U;
  const s = f / Math.max(f - z2, f * 0.2);
  P.x = hx + x1 * s;
  P.y = hy + y1 * s;
  P.s = s;
  P.d = constrain(0.5 + z2 / (2 * ROOT_DEPTH * U), 0, 1);
}

// root-layer point -> screen (zoom and breath)
function toScreenX(x) { return hsx + (x - hx) * sx * zoom; }
function toScreenY(y) { return hsy + (y - hy) * sy * zoom; }

// project segment i and return its bucket key (brightness level * 64 + width)
function projectSeg(i) {
  project(s_x0[i], s_y0[i], s_z0[i]);
  p_x0[i] = P.x; p_y0[i] = P.y;
  const s0 = P.s, d0 = P.d;
  project(s_x1[i], s_y1[i], s_z1[i]);
  p_x1[i] = P.x; p_y1[i] = P.y;
  const w = s_w[i] * (s0 + P.s) * 0.5;
  p_w[i] = w;
  const depth = (d0 + P.d) * 0.5;                  // far roots fade into the dark
  const br = s_br[i] * (0.28 + 0.72 * depth);
  const level = Math.min(LEVELS - 1, Math.round((br / 255) * (LEVELS - 1)));
  return level * 64 + Math.min(63, Math.round((w / U) * 4));
}

// ─────────────────────────────────────────────
// BACKGROUND — optional gill web (off by default) and the big faint mushroom
// ─────────────────────────────────────────────

function buildWeb() {
  const list = [];
  const maxR = Math.hypot(Math.max(hx, width - hx), Math.max(hy, height - hy)) + 40 * U;
  let r = 26 * U, n = 9, i = 0;
  while (r < maxR) {
    const dr = r * Math.min(0.62, 0.24 + 0.03 * i);
    const rc = r + dr * 0.5;
    while ((TWO_PI * rc) / n > 17 * U && n < 140) n *= 2;
    const off = (i % 2) * 0.5;
    for (let k = 0; k < n; k++) {
      list.push(
        ((k + off + random(-0.13, 0.13)) / n) * TWO_PI,
        rc + random(-0.08, 0.08) * dr,
        dr * 0.5 * random(0.85, 1.05),
        (Math.PI * rc) / n * random(0.85, 1.05),
        random(TWO_PI)
      );
    }
    r += dr; i++;
  }
  holes = new Float32Array(list);
  holeCount = list.length / 5;
}

function drawGills(ctx, vx, vy, fade) {
  const lum = (0.85 + 0.15 * b) * fade;
  const g = ctx.createRadialGradient(hx, hy, 0, hx, hy, height * 0.95);
  const c = (v) => `rgb(${(v * lum) | 0},${(v * lum) | 0},${(v * lum) | 0})`;
  g.addColorStop(0, c(160));
  g.addColorStop(0.07, c(100));
  g.addColorStop(0.3, c(44));
  g.addColorStop(1, c(12));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);
  const reach2 = (110 * U) * (110 * U);
  ctx.fillStyle = '#000';
  ctx.beginPath();
  for (let i = 0; i < holeCount; i++) {
    const o = i * 5;
    const rc = holes[o + 1], ha = holes[o + 2], hb = holes[o + 3];
    const th = holes[o] + 0.012 * Math.sin(t * 0.25 + rc * 0.003);
    const ct = Math.cos(th), st = Math.sin(th);
    const x = hx + ct * rc, y = hy + st * rc;
    if (x < -ha || x > width + ha || y < -ha || y > height + ha) continue;
    const w = Math.sin(breath - rc * 0.006 / U + holes[o + 4] * 0.3);
    const dx = x - vx, dy = y - vy;
    const nearV = 0.16 / (1 + (dx * dx + dy * dy) / reach2);
    const ra = ha * (0.8 + 0.05 * w + nearV), rb = hb * (0.72 + 0.09 * w + nearV);
    ctx.moveTo(x + ct * ra, y + st * ra);
    ctx.ellipse(x, y, ra, rb, th, 0, TWO_PI);
  }
  ctx.fill();
}

// the big mushroom: a faint 3D wire model standing on the roots
function drawMushroom(ctx, fade) {
  const a = MUSH_ALPHA * fade * (0.85 + 0.15 * b);
  if (a <= 0.002) return;
  const H = MUSH_HEIGHT * U, CR = MUSH_CAP_R * U * (1 + 0.02 * b), CH = MUSH_CAP_H * U;
  const capY = hy - H;
  const sag = 22 * U;                     // the rim hangs a little below the gills' root
  ctx.save();
  ctx.lineCap = 'round';
  ctx.globalCompositeOperation = 'lighter';

  // a soft body of light behind the cap and along the stem
  project(hx, capY - CH * 0.3, 0);
  const gr = CR * 1.5 * P.s;
  ctx.globalAlpha = a * 0.55;
  ctx.drawImage(glowSprite, P.x - gr, P.y - gr, gr * 2, gr * 2);
  project(hx, hy - H * 0.5, 0);
  ctx.globalAlpha = a * 0.35;
  ctx.drawImage(glowSprite, P.x - 60 * U, P.y - H * 0.6, 120 * U, H * 1.2);
  ctx.globalAlpha = 1;

  // stem: a slightly swelling, slightly bent column, foot in the roots
  ctx.strokeStyle = `rgba(255,255,255,${a})`;
  ctx.fillStyle = `rgba(255,255,255,${a * 0.35})`;
  ctx.lineWidth = 1 * U;
  const left = [], right = [];
  for (let i = 0; i <= 14; i++) {
    const u = i / 14;
    const bend = Math.sin(u * Math.PI) * 14 * U;
    const r = (34 - 10 * u + 5 * Math.sin(u * Math.PI)) * U;
    project(hx + bend, hy - H * u, 0);
    left.push(P.x - r * P.s, P.y);
    right.push(P.x + r * P.s, P.y);
  }
  ctx.beginPath();
  ctx.moveTo(left[0], left[1]);
  for (let i = 2; i < left.length; i += 2) ctx.lineTo(left[i], left[i + 1]);
  for (let i = right.length - 2; i >= 0; i -= 2) ctx.lineTo(right[i], right[i + 1]);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // gills underneath: from the top of the stem out to the rim
  const GILLS = 84;
  ctx.strokeStyle = `rgba(255,255,255,${a * 0.75})`;
  ctx.lineWidth = 0.8 * U;
  ctx.beginPath();
  for (let i = 0; i < GILLS; i++) {
    const th = (i / GILLS) * TWO_PI;
    const r0 = (i % 3 === 0 ? 0.13 : i % 3 === 1 ? 0.4 : 0.65) * CR;   // long, half and short gills
    const c = Math.cos(th), s = Math.sin(th);
    project(hx + 14 * U + c * r0, capY + sag * (r0 / CR), s * r0);
    ctx.moveTo(P.x, P.y);
    project(hx + 14 * U + c * CR, capY + sag, s * CR);
    ctx.lineTo(P.x, P.y);
  }
  ctx.stroke();

  // dome: meridians and a few rings, like a wire model
  ctx.strokeStyle = `rgba(255,255,255,${a})`;
  ctx.lineWidth = 1 * U;
  ctx.beginPath();
  const dome = (u, th) => {             // u 0 = rim, 1 = top
    const r = CR * Math.cos(u * HALF_PI) * (1 + 0.04 * Math.sin(th * 5 + breath));
    project(hx + 14 * U + Math.cos(th) * r, capY + sag * (1 - u) - CH * Math.sin(u * HALF_PI), Math.sin(th) * r);
  };
  for (let m = 0; m < 20; m++) {
    const th = (m / 20) * TWO_PI;
    for (let j = 0; j <= 10; j++) {
      dome(j / 10, th);
      if (j === 0) ctx.moveTo(P.x, P.y); else ctx.lineTo(P.x, P.y);
    }
  }
  for (const u of [0, 0.3, 0.6, 0.85]) {
    for (let j = 0; j <= 48; j++) {
      dome(u, (j / 48) * TWO_PI);
      if (j === 0) ctx.moveTo(P.x, P.y); else ctx.lineTo(P.x, P.y);
    }
  }
  ctx.stroke();
  ctx.restore();
}

// a small glow where the stem meets the roots
function drawStem(ctx, fade) {
  const sr = 16 * U * (1 + 0.05 * b);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.5 * fade;
  ctx.drawImage(glowSprite, hx - sr * 2.5, hy - sr * 2.5, sr * 5, sr * 5);
  ctx.restore();
}

// ─────────────────────────────────────────────
// ROOTS (organic, 3D)
// ─────────────────────────────────────────────

function startRoots() {
  segCount = 0; newFrom = 0;
  tips = []; nodes = []; sig = []; blooms = [];
  links = []; linkKeys = new Set(); lastSpot = -1;
  gcols = Math.ceil(width / OC); grows = Math.ceil(height / OC);
  occ = new Int32Array(gcols * grows * 3);   // three depth layers
  fullRedraw = true;

  nodes.push({ x: hx, y: hy, z: 0, px: hx, py: hy, ps: 1, parent: -1, kids: [], born: frameCount, bloom: -1 });

  // main roots fan out downward and into depth, a few reach out sideways
  for (let k = 0; k < PRIMARIES; k++) {
    const a = lerp(0.12, 0.88, (k + random(0.2, 0.8)) / PRIMARIES) * PI;
    const el = random(-0.7, 0.7);
    tips.push(makeTip(hx + Math.cos(a) * 16 * U, hy + Math.sin(a) * 16 * U, Math.sin(el) * 16 * U, a, el, random(5.5, 8.5) * U, 0, 0));
  }
  for (let k = 0; k < 4; k++) {
    const a = (k % 2 ? PI + 0.15 : -0.15) + random(-0.25, 0.25);
    const el = random(-0.9, 0.9);
    tips.push(makeTip(hx + Math.cos(a) * 16 * U, hy + Math.sin(a) * 16 * U, Math.sin(el) * 16 * U, a, el, random(2.2, 3.4) * U, 0, 0));
  }

  // spots wait between the roots, spread through the depth
  spots = [];
  for (let i = 0; i < SPOTS; i++) {
    const y = lerp(hy + 30 * U, height - 30 * U, Math.pow(random(), 0.8));
    const spread = 60 * U + (y - hy) * 0.55;
    spots.push({
      x: constrain(hx + random(-spread, spread), 20 * U, width - 20 * U), y,
      z: random(-1, 1) * ROOT_DEPTH * U * 0.9,
      px: 0, py: 0, ps: 1, on: false, glow: 0, inside: false, tw: random(TWO_PI),
    });
  }
}

// a: heading in the poster plane, el: elevation toward (+) / away from (-) the viewer
function makeTip(x, y, z, a, el, w, parentId, node) {
  return {
    x, y, z, a, home: a, el, w, parentId, node,
    id: nextTipId++, steps: 0,
    life: w < 0.9 * U ? floor(random(6, 30)) : Infinity,
  };
}

function addSeg(x0, y0, z0, x1, y1, z1, w) {
  if (segCount >= MAX_SEGS) return -1;
  const s = segCount++;
  s_x0[s] = x0; s_y0[s] = y0; s_z0[s] = z0;
  s_x1[s] = x1; s_y1[s] = y1; s_z1[s] = z1;
  s_w[s] = w;
  s_br[s] = constrain(115 + 140 * Math.min(1, w / (3.5 * U)) + random(-14, 14), 0, 255);
  return s;
}

function growRoots() {
  if (!tips.length) return;
  let thin = 0;
  for (const tp of tips) if (tp.w <= 2 * U) thin++;
  const p = Math.min(1, GROW_BUDGET / Math.max(1, thin));
  for (let i = tips.length - 1; i >= 0; i--) {
    const tp = tips[i];
    if (tp.w <= 2 * U && Math.random() > p) continue;
    if (!growTip(tp)) {
      tips[i] = tips[tips.length - 1];
      tips.pop();
    }
  }
}

// returns false when the tip stops
function growTip(tp) {
  const thick = tp.w > 2 * U;
  tp.a += (Math.random() - 0.5) * (thick ? 0.22 : 0.45);
  let d = tp.home - tp.a;
  tp.a += Math.atan2(Math.sin(d), Math.cos(d)) * 0.05;
  if (thick) {                       // thick roots slowly give in to gravity
    d = HALF_PI - tp.home;
    tp.home += Math.atan2(Math.sin(d), Math.cos(d)) * 0.003;
  }
  // depth: wander in and out, but stay inside the root ball
  const depth = ROOT_DEPTH * U;
  tp.el += (Math.random() - 0.5) * 0.25 - (tp.z / depth) * 0.06;
  tp.el = constrain(tp.el, -1.1, 1.1);

  const step = (thick ? 3 : 2.2) * U;
  const ce = Math.cos(tp.el);
  const nx = tp.x + Math.cos(tp.a) * step * ce;
  const ny = tp.y + Math.sin(tp.a) * step * ce;
  const nz = tp.z + Math.sin(tp.el) * step;
  if (nx < 1 || ny < 1 || nx >= width - 1 || ny >= height - 1 || Math.abs(nz) > depth * 1.3) return false;

  // fine roots never cross: they stop where another root already is (per depth layer)
  const layer = nz < -depth / 3 ? 0 : nz > depth / 3 ? 2 : 1;
  const gi = (layer * grows + ((ny / OC) | 0)) * gcols + ((nx / OC) | 0);
  const o = occ[gi];
  if (o && o !== tp.id && o !== tp.parentId && tp.w < 4.5 * U && tp.steps > 2) return false;

  const s = addSeg(tp.x, tp.y, tp.z, nx, ny, nz, tp.w);
  if (s < 0) return false;
  occ[gi] = tp.id;
  tp.x = nx; tp.y = ny; tp.z = nz; tp.steps++;
  tp.w *= thick ? 0.997 : tp.w > 0.9 * U ? 0.993 : 0.985;
  if (tp.w < 0.4 * U || --tp.life <= 0) return false;

  // branch: rarely when thick, constantly when fine (the feathery fringe)
  const pb = tp.w > 2.5 * U ? 0.03 : tp.w > 0.9 * U ? 0.08 : 0.16;
  if (Math.random() < pb && tips.length < MAX_TIPS) {
    const side = Math.random() < 0.5 ? -1 : 1;
    const cw = tp.w * (tp.w > 2.5 * U ? random(0.35, 0.6) : random(0.5, 0.78));
    const ca = tp.a + side * random(0.45, tp.w > 0.9 * U ? 1.0 : 1.3);
    const cel = tp.el + random(-0.7, 0.7);
    const child = makeTip(tp.x, tp.y, tp.z, ca, cel, cw, tp.id, tp.node);
    // major branch points become nodes of the technical network
    if (tp.w > 1.6 * U && nodes.length < MAX_NODES) {
      const pn = nodes[tp.node];
      if (Math.hypot(pn.x - tp.x, pn.y - tp.y, pn.z - tp.z) > 55 * U) {
        nodes.push({
          x: tp.x, y: tp.y, z: tp.z, px: 0, py: 0, ps: 1, parent: tp.node, kids: [], born: frameCount,
          bloom: addBloom(tp.x, tp.y, tp.z, random(0.7, 1.25)),   // every node flowers into a burst
        });
        const id = nodes.length - 1;
        pn.kids.push(id);
        tp.node = child.node = id;
      }
    }
    tips.push(child);
    if (tp.w > 2.5 * U) tp.w *= 0.95;
  }
  return true;
}

function nearestNode(x, y, z) {
  let best = 0, bd = Infinity;
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    const d = (n.x - x) ** 2 + (n.y - y) ** 2 + (n.z - z) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

// paint roots into the root layer: only new ones, or all of them again after
// the camera turned. Far roots are painted first.
function paintRoots() {
  const ctx = rctx;
  ctx.lineCap = 'round';
  if (fullRedraw) {
    rootsG.clear();
    const paths = new Map();
    for (let s = 0; s < segCount; s++) {
      const key = projectSeg(s);
      let p = paths.get(key);
      if (!p) { p = new Path2D(); paths.set(key, p); }
      p.moveTo(p_x0[s], p_y0[s]);
      p.lineTo(p_x1[s], p_y1[s]);
    }
    const keys = [...paths.keys()].sort((a, c) => a - c);   // dim (far) first
    for (const key of keys) {
      ctx.strokeStyle = COLS[key >> 6];
      ctx.lineWidth = Math.max(0.5, ((key & 63) / 4) * U);
      ctx.stroke(paths.get(key));
    }
    fullRedraw = false;
  } else {
    for (let s = newFrom; s < segCount; s++) {
      const key = projectSeg(s);
      ctx.strokeStyle = COLS[key >> 6];
      ctx.lineWidth = Math.max(0.5, p_w[s]);
      ctx.beginPath();
      ctx.moveTo(p_x0[s], p_y0[s]);
      ctx.lineTo(p_x1[s], p_y1[s]);
      ctx.stroke();
    }
  }
  newFrom = segCount;
}

// ─────────────────────────────────────────────
// SPOTS — light up when you pass, connect, and connect more when you come back
// ─────────────────────────────────────────────

function updateSpots(pos) {
  const reach = SPOT_REACH * U;
  const now = millis();
  for (let i = 0; i < spots.length; i++) {
    const sp = spots[i];
    project(sp.x, sp.y, sp.z);
    sp.px = P.x; sp.py = P.y; sp.ps = P.s;
    sp.glow += ((sp.on ? 0.35 : 0) - sp.glow) * 0.02;   // flash, then settle to a steady glow
    if (mode !== 'live') continue;
    const dx = toScreenX(sp.px) - pos.x, dy = toScreenY(sp.py) - pos.y;
    const inside = dx * dx + dy * dy < reach * reach;
    if (inside && !sp.inside) enterSpot(i, now);
    sp.inside = inside;
  }
}

function enterSpot(i, now) {
  const sp = spots[i];
  sp.glow = 1;
  quiet = 0;
  if (!sp.on) {
    // first touch: light up, reach for the nearest root, sprout roots of its own
    sp.on = true;
    if (SPOT_BLOOMS) addBloom(sp.x, sp.y, sp.z, random(0.45, 0.7), 1);
    const r = nearestRootPoint(sp.x, sp.y, sp.z, 0);
    if (r) addLink(sp.x, sp.y, sp.z, r[0], r[1], r[2], 'r' + i);
    for (let k = 0; k < 3; k++) {
      const a = random(TWO_PI), el = random(-0.6, 0.6);
      tips.push(makeTip(sp.x, sp.y, sp.z, a, el, random(1.1, 1.6) * U, 0, nearestNode(sp.x, sp.y, sp.z)));
    }
  } else {
    // coming back: one more connection, to a lit spot not yet linked, else to another root
    if (!linkToSpot(i, true)) {
      const r = nearestRootPoint(sp.x, sp.y, sp.z, 40 * U);
      if (r) addLink(sp.x, sp.y, sp.z, r[0], r[1], r[2], 'r' + i + '_' + links.length);
    }
  }
  // spots passed one after another join up
  if (lastSpot >= 0 && lastSpot !== i && now - lastSpotTime < CHAIN_TIME) {
    const o = spots[lastSpot];
    if (Math.hypot(o.x - sp.x, o.y - sp.y, o.z - sp.z) < LINK_RANGE * U * 1.5) {
      addLink(o.x, o.y, o.z, sp.x, sp.y, sp.z, pairKey(lastSpot, i));
    }
  }
  lastSpot = i; lastSpotTime = now;
}

function pairKey(a, c) { return a < c ? a + '-' + c : c + '-' + a; }

// link spot i to the nearest other lit spot it is not linked to yet
function linkToSpot(i) {
  const sp = spots[i];
  let best = -1, bd = (LINK_RANGE * U) ** 2;
  for (let j = 0; j < spots.length; j++) {
    if (j === i || !spots[j].on || linkKeys.has(pairKey(i, j))) continue;
    const o = spots[j];
    const d = (o.x - sp.x) ** 2 + (o.y - sp.y) ** 2 + (o.z - sp.z) ** 2;
    if (d < bd) { bd = d; best = j; }
  }
  if (best < 0) return false;
  const o = spots[best];
  addLink(sp.x, sp.y, sp.z, o.x, o.y, o.z, pairKey(i, best));
  o.glow = Math.max(o.glow, 0.8);
  return true;
}

// nearest root point, at least minD away (so repeated links reach somewhere new)
function nearestRootPoint(x, y, z, minD) {
  let best = -1, bd = Infinity;
  const min2 = minD * minD;
  for (let s = 0; s < segCount; s += 2) {
    const d = (s_x1[s] - x) ** 2 + (s_y1[s] - y) ** 2 + (s_z1[s] - z) ** 2;
    if (d < bd && d >= min2 && (minD === 0 || Math.random() < 0.5)) { bd = d; best = s; }
  }
  return best < 0 ? null : [s_x1[best], s_y1[best], s_z1[best]];
}

function addLink(ax, ay, az, bx, by, bz, keyStr) {
  if (linkKeys.has(keyStr) || links.length >= MAX_LINKS) return;
  linkKeys.add(keyStr);
  // a gentle organic bow, not a ruler line
  const len = Math.hypot(bx - ax, by - ay, bz - az);
  links.push({
    ax, ay, az, bx, by, bz,
    cx: (ax + bx) / 2 + random(-0.25, 0.25) * len,
    cy: (ay + by) / 2 + random(-0.25, 0.25) * len,
    cz: (az + bz) / 2 + random(-0.25, 0.25) * len,
    born: frameCount,
  });
}

// glowing strands and spots, added on top as light
function drawLight(ctx, fade) {
  const breathe = 0.85 + 0.15 * b;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // strands: fresh ones blaze, older ones keep a calm glow
  const groups = [new Path2D(), new Path2D(), new Path2D()];
  for (const l of links) {
    const age = frameCount - l.born;
    const grow = Math.min(1, age / 28);
    const p = groups[age < 60 ? 2 : age < 240 ? 1 : 0];
    for (let k = 0; k <= 12; k++) {
      const u = (k / 12) * grow, m = 1 - u;
      project(
        m * m * l.ax + 2 * m * u * l.cx + u * u * l.bx,
        m * m * l.ay + 2 * m * u * l.cy + u * u * l.by,
        m * m * l.az + 2 * m * u * l.cz + u * u * l.bz
      );
      if (k === 0) p.moveTo(P.x, P.y); else p.lineTo(P.x, P.y);
    }
  }
  const strength = [0.45, 0.7, 1];
  for (let g = 0; g < 3; g++) {
    const a = strength[g] * breathe * fade;
    ctx.strokeStyle = `rgba(255,255,255,${0.06 * a})`;
    ctx.lineWidth = 7 * U;
    ctx.stroke(groups[g]);
    ctx.strokeStyle = `rgba(255,255,255,${0.16 * a})`;
    ctx.lineWidth = 3 * U;
    ctx.stroke(groups[g]);
    ctx.strokeStyle = `rgba(255,255,255,${0.9 * a})`;
    ctx.lineWidth = 0.9 * U;
    ctx.stroke(groups[g]);
  }

  // spots: faint twinkle while waiting, a halo once lit
  for (const sp of spots) {
    const tw = 0.5 + 0.5 * Math.sin(t * 1.3 + sp.tw);
    const core = (sp.on ? 2.6 : 1.6 + 0.6 * tw) * U * sp.ps;
    const halo = (6 + 30 * sp.glow) * U * sp.ps * breathe;
    ctx.globalAlpha = (sp.on ? 0.25 + 0.75 * sp.glow : 0.12 + 0.12 * tw) * fade;
    ctx.drawImage(glowSprite, sp.px - halo, sp.py - halo, halo * 2, halo * 2);
    ctx.globalAlpha = (sp.on ? 1 : 0.45 + 0.3 * tw) * fade;
    ctx.drawImage(glowSprite, sp.px - core * 2, sp.py - core * 2, core * 4, core * 4);
  }
  ctx.restore();
}

// ─────────────────────────────────────────────
// NETWORK (technical) — nodes sit on the 3D roots, curves are drawn flat on screen
// ─────────────────────────────────────────────

function projectNodes() {
  for (const n of nodes) {
    project(n.x, n.y, n.z);
    n.px = P.x; n.py = P.y; n.ps = P.s;
  }
}

// link from a node's parent to the node: a straight thin line, like the
// network picture (kept as a cubic curve so the signals can travel along it)
const Q = { x: 0, y: 0 };
function netCurve(n) {
  const p = nodes[n.parent];
  const dx = (n.px - p.px) / 3, dy = (n.py - p.py) / 3;
  return [p.px, p.py, p.px + dx, p.py + dy, n.px - dx, n.py - dy, n.px, n.py];
}
function netPoint(c, u) {
  const m = 1 - u, a = m * m * m, b1 = 3 * m * m * u, b2 = 3 * m * u * u, d = u * u * u;
  Q.x = a * c[0] + b1 * c[2] + b2 * c[4] + d * c[6];
  Q.y = a * c[1] + b1 * c[3] + b2 * c[5] + d * c[7];
}

function updateSignals() {
  if (mode !== 'live') { sig = []; return; }
  sigTimer -= 1 + speed * 0.05;
  if (sigTimer <= 0) {
    sigTimer = 45;
    for (const k of nodes[0].kids) spawnSignal(k);
  }
  for (let i = sig.length - 1; i >= 0; i--) {
    const sg = sig[i];
    sg.u += sg.v;
    if (sg.u >= 1) {
      sig[i] = sig[sig.length - 1];
      sig.pop();
      const bl = nodes[sg.n].bloom;
      if (bl >= 0) blooms[bl].flash = 1;    // the burst lights up when the signal arrives
      for (const k of nodes[sg.n].kids) if (Math.random() < 0.8) spawnSignal(k);
    }
  }
}

function spawnSignal(n) {
  if (sig.length > 220) return;
  const nd = nodes[n], p = nodes[nd.parent];
  const len = Math.hypot(nd.x - p.x, nd.y - p.y, nd.z - p.z) * 1.25 + 1;
  sig.push({ n, u: 0, v: (2.4 * U) / len });
}

function drawNetwork(ctx, fade) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = `rgba(255,255,255,${0.3 * fade})`;
  ctx.lineWidth = 0.9 * U;
  ctx.beginPath();
  for (let i = 1; i < nodes.length; i++) {
    const n = nodes[i];
    const c = netCurve(n);
    const grow = Math.min(1, (frameCount - n.born) / 30);
    if (grow < 1) {           // a new curve draws itself in
      ctx.moveTo(c[0], c[1]);
      for (let k = 1; k <= 12; k++) { netPoint(c, (k / 12) * grow); ctx.lineTo(Q.x, Q.y); }
    } else {
      ctx.moveTo(c[0], c[1]);
      ctx.bezierCurveTo(c[2], c[3], c[4], c[5], c[6], c[7]);
    }
  }
  ctx.stroke();

  // nodes: solid squares with a thin measuring ring, sized by their depth
  ctx.fillStyle = `rgba(245,245,245,${fade})`;
  ctx.beginPath();
  for (let i = 1; i < nodes.length; i++) {
    const n = nodes[i];
    const r = 2.8 * U * n.ps * Math.min(1, (frameCount - n.born) / 20) * (1 + 0.12 * b);
    ctx.rect(n.px - r, n.py - r, r * 2, r * 2);
  }
  ctx.fill();
  ctx.strokeStyle = `rgba(245,245,245,${0.22 * fade})`;
  ctx.lineWidth = 0.7 * U;
  ctx.beginPath();
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    const r = (i === 0 ? 30 : 8) * U * n.ps * (1 + 0.1 * b);
    ctx.moveTo(n.px + r, n.py);
    ctx.arc(n.px, n.py, r, 0, TWO_PI);
  }
  ctx.stroke();

  // signals
  ctx.fillStyle = `rgba(255,255,255,${fade})`;
  ctx.beginPath();
  const sr = 1.9 * U;
  for (const sg of sig) {
    netPoint(netCurve(nodes[sg.n]), sg.u);
    ctx.moveTo(Q.x + sr, Q.y);
    ctx.arc(Q.x, Q.y, sr, 0, TWO_PI);
  }
  ctx.fill();
}

// ─────────────────────────────────────────────
// BLOOMS — radial bursts on the network, like the clusters in 14.20.50.png:
// thin spokes fanning out from a node to small squares, some spokes ending in
// a smaller burst of their own (like dill flowers). Each burst is a tilted
// disc in 3D, so it turns into an ellipse as the camera moves.
// ─────────────────────────────────────────────

function addBloom(x, y, z, size, flash = 0) {
  if (blooms.length >= MAX_BLOOMS) return -1;
  blooms.push({ x, y, z, pts: makeUmbel(size), born: frameCount, flash });
  return blooms.length - 1;
}

// burst geometry around (0,0,0): x, y, z, parent point (-1 = the centre) per point
function makeUmbel(size) {
  // a random tilt for the disc: normal n, and two directions u, v inside the disc
  let nx = random(-1, 1), ny = random(-1, 1), nz = random(-1, 1);
  let l = Math.hypot(nx, ny, nz) || 1;
  nx /= l; ny /= l; nz /= l;
  let ux = ny, uy = -nx, uz = 0;                       // n × z-axis
  if (Math.hypot(ux, uy) < 0.2) { ux = 0; uy = nz; uz = -ny; } // n × x-axis
  l = Math.hypot(ux, uy, uz);
  ux /= l; uy /= l; uz /= l;
  const vx = ny * uz - nz * uy, vy = nz * ux - nx * uz, vz = nx * uy - ny * ux;

  const out = [];
  const at = (cx, cy, cz, th, r, dome, parent) => {
    const c = Math.cos(th) * r, s = Math.sin(th) * r;
    out.push(cx + c * ux + s * vx + dome * nx, cy + c * uy + s * vy + dome * ny, cz + c * uz + s * vz + dome * nz, parent);
    return out.length / 4 - 1;
  };
  const R1 = random(14, 26) * UMBEL_SIZE * size * U;
  const n1 = floor(random(12, 24) * Math.sqrt(size));
  for (let i = 0; i < n1; i++) {
    const th = ((i + random(-0.3, 0.3)) / n1) * TWO_PI;
    const r = R1 * random(0.75, 1.05);
    const k = at(0, 0, 0, th, r, r * random(0.2, 0.45), -1);   // spokes dome outward
    if (Math.random() < 0.4 * size) {
      const o = k * 4, n2 = floor(random(5, 10)), R2 = R1 * random(0.22, 0.36);
      for (let j = 0; j < n2; j++) {
        const r2 = R2 * random(0.7, 1);
        at(out[o], out[o + 1], out[o + 2], ((j + random(-0.3, 0.3)) / n2) * TWO_PI, r2, r2 * 0.4, k);
      }
    }
  }
  return new Float32Array(out);
}

function drawBlooms(ctx, fade) {
  // four brightness levels: far bursts dim, near ones bright, flashing ones brightest
  const lines = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
  const squares = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
  const breathe = 1 + 0.07 * b;
  for (const bl of blooms) {
    const age = (frameCount - bl.born) / 50;
    if (age <= 0) continue;
    const e = Math.min(1, age);
    const g = (1 - (1 - e) * (1 - e) * (1 - e)) * breathe;   // opens like a flower, then breathes
    bl.flash *= 0.95;
    project(bl.x, bl.y, bl.z);
    const cx = P.x, cy = P.y;
    const lvl = Math.min(3, Math.floor((0.1 + 0.8 * P.d + bl.flash) * 4));
    const L = lines[lvl], S = squares[lvl];
    const pts = bl.pts, n = pts.length / 4;
    for (let k = 0; k < n; k++) {
      const o = k * 4;
      project(bl.x + pts[o] * g, bl.y + pts[o + 1] * g, bl.z + pts[o + 2] * g);
      BX[k] = P.x; BY[k] = P.y;
      const par = pts[o + 3];
      L.moveTo(par < 0 ? cx : BX[par], par < 0 ? cy : BY[par]);
      L.lineTo(P.x, P.y);
      const r = (par < 0 ? 1.4 : 1.05) * U * P.s;
      S.rect(P.x - r, P.y - r, r * 2, r * 2);
    }
  }
  const ALPHA = [0.2, 0.38, 0.62, 0.95];
  ctx.save();
  ctx.lineWidth = 0.6 * U;
  for (let l = 0; l < 4; l++) {
    ctx.strokeStyle = `rgba(255,255,255,${ALPHA[l] * 0.5 * fade})`;
    ctx.stroke(lines[l]);
    ctx.fillStyle = `rgba(255,255,255,${ALPHA[l] * fade})`;
    ctx.fill(squares[l]);
  }
  ctx.restore();
}

// faint wire sphere around the roots: an equator and three meridians
function drawGlobe(ctx, fade) {
  if (!SHOW_GLOBE || fade <= 0) return;
  const R = GLOBE_R * U, gy = hy + GLOBE_DROP * U;
  ctx.save();
  ctx.strokeStyle = `rgba(255,255,255,${GLOBE_ALPHA * fade * (0.85 + 0.15 * b)})`;
  ctx.lineWidth = 0.7 * U;
  ctx.beginPath();
  const N = 72;
  for (let j = 0; j <= N; j++) {
    const a = (j / N) * TWO_PI;
    project(hx + Math.cos(a) * R, gy, Math.sin(a) * R);
    if (j === 0) ctx.moveTo(P.x, P.y); else ctx.lineTo(P.x, P.y);
  }
  for (const m of [0, PI / 3, (2 * PI) / 3]) {
    for (let j = 0; j <= N; j++) {
      const a = (j / N) * TWO_PI;
      project(hx + Math.cos(a) * R * Math.cos(m), gy + Math.sin(a) * R, Math.cos(a) * R * Math.sin(m));
      if (j === 0) ctx.moveTo(P.x, P.y); else ctx.lineTo(P.x, P.y);
    }
  }
  ctx.stroke();
  ctx.restore();
}

// ─────────────────────────────────────────────

function draw() {
  if (width !== W0 || height !== H0) build();
  t = millis() * 0.001;

  const pos = poster.position;
  vNow = dist(pos.x, pos.y, prevX, prevY);
  speed += (Math.min(vNow, 60) - speed) * 0.1;
  prevX = pos.x; prevY = pos.y;

  // breath: quicker in, longer out, never quite regular
  breath += BREATH_RATE + speed * BREATH_MOVE;
  b = Math.sin(breath + 0.4 * Math.sin(breath)) * (0.85 + 0.15 * Math.sin(breath * 0.37));
  sx = 1 + 0.008 * b;
  sy = 1 + 0.014 * b;

  // the higher the visitor, the closer the mushroom: zoom in on it and tilt
  // the view so you look up into it from below
  near += (constrain(1 - pos.y / height, 0, 1) - near) * NEAR_EASE;
  const k = near * near * (3 - 2 * near);
  zoom = lerp(ZOOM_FAR, ZOOM_NEAR, k);
  hsx = hx;
  hsy = lerp(hy, height * NEAR_STEM_Y, k);
  updateCamera(pos, k);

  // life cycle: grow, rest, fade out after a long quiet time, grow again
  let fade = 1;
  modeT++;
  if (mode === 'live') {
    growRoots();
    quiet = tips.length ? 0 : quiet + 1;
    if (quiet > AUTO_END * 60) { mode = 'dying'; modeT = 0; }
  } else if (mode === 'dying') {
    fade = 1 - Math.min(1, modeT / DIE_FRAMES);
    if (modeT > DIE_FRAMES) { mode = 'dark'; modeT = 0; }
  } else {
    fade = 0;
    if (modeT > DARK_FRAMES) { startRoots(); mode = 'live'; modeT = 0; quiet = 0; }
  }
  updateSignals();
  paintRoots();
  projectNodes();
  updateSpots(pos);

  const ctx = drawingContext;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, width, height);

  // everything is drawn in mushroom space, then zoomed around the foot of the stem
  ctx.save();
  ctx.translate(hsx, hsy);
  ctx.scale(zoom, zoom);
  ctx.translate(-hx, -hy);
  if (SHOW_WEB && fade > 0) drawGills(ctx, hx + (pos.x - hsx) / zoom, hy + (pos.y - hsy) / zoom, fade);

  // mushroom, roots, nodes and light all breathe around the foot of the stem
  ctx.translate(hx, hy);
  ctx.scale(sx, sy);
  ctx.translate(-hx, -hy);
  drawGlobe(ctx, fade);
  drawMushroom(ctx, fade);
  ctx.globalAlpha = fade;
  ctx.drawImage(rootsG.elt, 0, 0, width, height);
  ctx.globalAlpha = 1;
  drawStem(ctx, fade);
  drawNetwork(ctx, fade);
  drawBlooms(ctx, fade);
  drawLight(ctx, fade);
  ctx.restore();

  // a quiet ring where the visitor is
  if (mode === 'live') {
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 0.8 * U;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, SPOT_REACH * U * 0.5, 0, TWO_PI);
    ctx.stroke();
  }

  if (showFps) {
    ctx.fillStyle = '#fff';
    ctx.font = `${12 * U + 4}px monospace`;
    const lit = spots.filter((s) => s.on).length;
    ctx.fillText(`${frameRate().toFixed(0)} fps  segs ${segCount}  lit ${lit}/${spots.length}  links ${links.length}`, 10, height - 10);
  }
}
