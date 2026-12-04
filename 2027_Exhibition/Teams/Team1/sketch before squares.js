// MUSHROOM GLOBE — Team 1, black and white, in 3D
// A ball of mycelium out in the dark, with mushrooms sprouting all around it.
//   Hundreds of fine hyphae grow out of a bright core, wave on their own and
//   bend like hair when someone walks past. Some of them carry a mushroom at
//   their end: a stem with a cap, a dome drawn with a rim and a few ribs, and
//   fine gills underneath that fan out from the stem. The caps face outward;
//   the whole ball slowly changes shape (sphere, egg, disc, blob, peanut).
//   Far things are dim, near ones bright. Light pulses run out to the caps.
//   Stand near the mushrooms and they open up and light up. Walk through them
//   fast and their gills puff out spores: tiny points that drift and slowly
//   sink. Some spores catch on and grow into a new, smaller mushroom cluster,
//   which can puff spores again. After a while a cluster withers.
//   Hover over a single cap (or a drifting spore) and hold still: it swells, a
//   ring fills up around it, and it grows into a new mushroom cluster there.
// Life cycle: the poster starts empty. Slowly the mycelium ball grows in and
//   its mushrooms come up. After a while it gets old: the mushrooms wither and
//   let a last cloud of spores go. The oldest small cluster drifts to the
//   centre, swells, and the new ball grows out of it.
// (The dandelion version is saved as "sketch before mushrooms.js".)
//
// Made for the RealSense looking down from above (every person is tracked);
// without the camera the mouse is one person.
//   standing near    -> the mushrooms near you open up, and a pulse runs out to them
//   walking past     -> the hyphae are swept along and spring back
//   walking fast     -> the caps puff out spores
//   moving at all    -> the globe changes shape faster, more pulses run
//   forward (up)     -> it comes closer
//   left / right     -> it turns to you
// Keys:  R = restart   S = save PNG   F = show fps

// ── settings ──
// the head
const FIL = 320;              // filaments (= seeds)
const FIL_SEG = 16;           // points along each filament
const CORE_R = 12;            // size of the core they grow from (px at a 1200 px tall poster)
const CURL = 0.55;            // how much the filaments wave and curl
const GLOBE_R = 290;          // globe radius (px)
const LAYERS = [0.62, 0.8, 0.97]; // shells the seeds sit on (fractions of the radius)
const SPOKES = [7, 13];       // spokes per umbel (min, max)
const UMBEL_R = [9, 19];      // umbel size (px, min, max)
const GROW_TIME = 2.5;        // seconds for a filament to grow out
const REGROW = [5, 14];       // seconds before a blown-off seed grows back (min, max)
// people
const TOUCH_R = 120;          // how close (px) a person must be to touch a filament tip
const WIND = 0.035;           // how strongly walking sweeps the filaments
const SPRING = 0.03;          // how firmly they spring back
const DAMP = 0.9;             // how quickly the swaying settles
const BLOOM_R = 150;          // how close (px) a person must be to make seeds bloom
const BLOW_SPEED = 4;         // walking speed (px per frame) from which seeds blow off
const BLOW = 0.2;             // how easily they blow off (0..1)
// flying seeds
const RISE = -9;              // spores: negative = they slowly sink (px per second)
const FLUTTER = 18;           // how much they flutter sideways
const SEED_LIFE = 14;         // seconds before a flying seed is gone
// new clusters grown from landed seeds
const LAND_CHANCE = 0.07;     // how many of the spores catch on and grow (0..1)
const LAND_AFTER = [3, 7];    // seconds a seed flies before it lands (min, max)
const MAX_CLUSTERS = 5;       // at most this many new clusters at once
const CLUSTER_FIL = [28, 56]; // filaments in a new cluster (min, max)
const CLUSTER_R = [55, 100];  // size of a new cluster (px, min, max)
const CLUSTER_LIFE = [40, 70];// seconds a new cluster lives before it withers
const CLUSTER_SEG = 10;       // points along each of its filaments
// hovering over one seed grows it into a new cluster
const HOVER_R = 16;           // how close (px) the pointer / person must be to a seed
const HOVER_TIME = 1.2;       // seconds to hold over it
const HOVER_SWELL = 1.6;      // how much the seed swells while you hold (1.6 = up to 2.6 times)
// light pulses
const PULSES = 70;            // pulses running out along the filaments (with people moving)
const PULSE_SPEED = 0.55;     // how fast (filament lengths per second)
// camera
const FOCAL = 1100;           // camera lens: smaller = stronger perspective
const AUTO_SPIN = 0.05;       // how fast it turns by itself
const YAW_MAX = 0.8;          // how far left/right turns it (radians)
const ZOOM_FAR = 0.9, ZOOM_NEAR = 1.3;
// shapes: the globe morphs from one shape into the next
const SHAPE_HOLD = 6;         // seconds a shape holds
const SHAPE_MORPH = 4;        // seconds the change takes
const SHAPES = [
  // sx, sy, sz: stretch along each axis; lump: bumps; f: how many bumps; pinch: squeezed waist
  { name: 'sphere', sx: 1, sy: 1, sz: 1, lump: 0, f: 3, pinch: 0 },
  { name: 'egg', sx: 0.75, sy: 1.45, sz: 0.75, lump: 0, f: 3, pinch: 0 },
  { name: 'disc', sx: 1.25, sy: 0.6, sz: 1.25, lump: 0.05, f: 3, pinch: 0 },
  { name: 'blob', sx: 1, sy: 1.1, sz: 1, lump: 0.22, f: 3, pinch: 0 },
  { name: 'peanut', sx: 0.85, sy: 1.35, sz: 0.85, lump: 0.04, f: 4, pinch: 0.45 },
];
// life cycle of the main head
const START_EMPTY = 4;        // seconds the poster stays empty at the start
const MAIN_GROW = 25;         // seconds over which the main head fills up
const MAIN_LIFE = 90;         // seconds the main head lives before a new one takes its place
const RELEASE = 0.35;         // share of its seeds an old head lets go when it withers
const CAP_SHARE = 0.28;       // share of the hyphae that carry a mushroom
const CAP_SCALE = 1.5;        // size of the caps
const PUFF_SPORES = 6;        // spores in one puff
const PUFF_REST = 1.5;        // seconds before a cap can puff again
const SPORES_MAX = 700;       // most spores in the air at once
const SHOW_GLOBE = false;     // the wire sphere lines (big globe, inner shells, rings of the small clusters)
const SHOW_DOTS = false;      // the dot grids of the readout and the dot where each person stands
const SHOW_HUD = true;        // the technical marks
const BANDS = 8;              // brightness steps from far to near

// ── state ──
let U = 1, W0 = 0, H0 = 0, t = 0, tw = 0, lastT = 0;
let showFps = false;
let people = [], activity = 0;
let near = 0, zoom = 1, yaw = 0, cY = 1, sY = 0, cP = 1, sP = 0;
let shapeA = 0, shapeB = 1, shapeT = 0;
let S = { ...SHAPES[0] };
const Dp = { x: 0, y: 0, z: 0 };          // result of deform()
const P = { x: 0, y: 0, s: 1, d: 0.5 };   // result of project()

// filaments: direction, two side directions (to curl around and to open the umbel), rhythm
const fdx = new Float32Array(FIL), fdy = new Float32Array(FIL), fdz = new Float32Array(FIL);
const f1x = new Float32Array(FIL), f1y = new Float32Array(FIL), f1z = new Float32Array(FIL);
const f2x = new Float32Array(FIL), f2y = new Float32Array(FIL), f2z = new Float32Array(FIL);
const flay = new Float32Array(FIL), fcurl = new Float32Array(FIL);
const fph = new Float32Array(FIL), fw1 = new Float32Array(FIL), fw2 = new Float32Array(FIL);
// sway (swept by people), growth, waiting time, bloom
const fex = new Float32Array(FIL), fey = new Float32Array(FIL), fvx = new Float32Array(FIL), fvy = new Float32Array(FIL);
const fg = new Float32Array(FIL), fwait = new Float32Array(FIL), fglow = new Float32Array(FIL), fflash = new Float32Array(FIL);
const fcap = new Uint8Array(FIL), fcool = new Float32Array(FIL);   // carries a mushroom; rest after a puff
// where each tip is now: on screen and in 3D
const ftx = new Float32Array(FIL), fty = new Float32Array(FIL);
const fwx = new Float32Array(FIL), fwy = new Float32Array(FIL), fwz = new Float32Array(FIL);
const FPTS = new Float32Array(FIL * (FIL_SEG + 1) * 2);   // every filament on screen, for the pulses
let umbels = [];              // per filament: [cos, sin, r, dome] for each spoke
let seeds = [];               // flying seeds
let pulses = [];
let blown = 0;
let clusters = [];            // new dandelions grown from landed seeds
let mainAge = 0, mainState = 'grow', heir = null, mainVis = 0;   // life cycle of the main head
let hov = { key: null, prog: 0, x: 0, y: 0, done: null };   // the seed being hovered

function setup() {
  createPosterCanvas();
  pixelDensity(Math.min(1.5, displayDensity()));
  frameRate(60);
  build();
}

function build() {
  W0 = width; H0 = height;
  U = height / 1200;
  generate();
}

function keyPressed() {
  if (key === 'r' || key === 'R') generate();
  if (key === 's' || key === 'S') saveCanvas('mushroom-globe', 'png');
  if (key === 'f' || key === 'F') showFps = !showFps;
}

const ease = (q) => { q = constrain(q, 0, 1); return q * q * (3 - 2 * q); };

function randomDir() {
  const z = random(-1, 1), a = random(TWO_PI), q = Math.sqrt(1 - z * z);
  return [Math.cos(a) * q, Math.sin(a) * q, z];
}

// ─────────────────────────────────────────────
// A NEW HEAD
// ─────────────────────────────────────────────

// a new main head; its filaments start growing after `delay` seconds
function newMain(delay) {
  const fresh = umbels.length === 0;
  if (fresh) umbels = [];
  for (let f = 0; f < FIL; f++) {
    const d = randomDir();
    fdx[f] = d[0]; fdy[f] = d[1]; fdz[f] = d[2];
    const ax = Math.abs(d[0]) < 0.9 ? 1 : 0, ay = 1 - ax;
    let ux = -d[2] * ay, uy = d[2] * ax, uz = d[0] * ay - d[1] * ax;
    const ul = Math.hypot(ux, uy, uz) || 1;
    ux /= ul; uy /= ul; uz /= ul;
    f1x[f] = ux; f1y[f] = uy; f1z[f] = uz;
    f2x[f] = d[1] * uz - d[2] * uy; f2y[f] = d[2] * ux - d[0] * uz; f2z[f] = d[0] * uy - d[1] * ux;
    flay[f] = LAYERS[floor(random(LAYERS.length))] * random(0.96, 1.04);
    fcurl[f] = CURL * random(0.4, 1.4);
    fph[f] = random(TWO_PI); fw1[f] = random(0.4, 1); fw2[f] = random(0.3, 0.9);
    fex[f] = fey[f] = fvx[f] = fvy[f] = 0;
    fg[f] = 0; fwait[f] = delay + Math.pow(Math.random(), 1.5) * MAIN_GROW;   // they grow out one after another, slowly filling up
    fglow[f] = fflash[f] = 0;
    fcap[f] = Math.random() < CAP_SHARE ? 1 : 0; fcool[f] = 0;
    ftx[f] = fty[f] = -9999;
    // the umbel (made once; flying seeds and small clusters keep using these shapes)
    if (!fresh) continue;
    const n = floor(random(SPOKES[0], SPOKES[1] + 1));
    const R = random(UMBEL_R[0], UMBEL_R[1]) * (flay[f] > 0.9 ? 1 : 0.75);
    const u = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const th = ((i + random(-0.25, 0.25)) / n) * TWO_PI;
      const r = R * random(0.8, 1.05);
      u[i * 4] = Math.cos(th); u[i * 4 + 1] = Math.sin(th); u[i * 4 + 2] = r; u[i * 4 + 3] = r * random(0.25, 0.5);
    }
    umbels.push(u);
  }
  mainAge = 0; mainState = 'grow';
}

function generate() {
  umbels = [];
  heir = null; mainVis = 0;
  newMain(START_EMPTY);
  seeds = []; pulses = []; blown = 0; clusters = []; hov.key = null; hov.prog = 0;
}

// ─────────────────────────────────────────────
// SHAPE — the globe and the head morph together (from Team 3)
// ─────────────────────────────────────────────

function deform(x, y, z) {
  const r = Math.hypot(x, y, z) || 1;
  const nx = x / r, ny = y / r, nz = z / r;
  let k = 1 + S.lump * (Math.sin(S.f * nx + t * 0.5) * Math.cos(S.f * ny - t * 0.4) + 0.5 * Math.sin(S.f * nz + t * 0.3));
  k *= 1 - S.pinch * Math.exp(-ny * ny * 10);
  Dp.x = x * S.sx * k; Dp.y = y * S.sy * k; Dp.z = z * S.sz * k;
}

function updateShape(dt) {
  shapeT += dt * (1 + 2 * activity);
  if (shapeT > SHAPE_HOLD + SHAPE_MORPH) {
    shapeT = 0;
    shapeA = shapeB;
    do { shapeB = floor(random(SHAPES.length)); } while (shapeB === shapeA);
  }
  const u = ease((shapeT - SHAPE_HOLD) / SHAPE_MORPH);
  const A = SHAPES[shapeA], B = SHAPES[shapeB];
  for (const k of ['sx', 'sy', 'sz', 'lump', 'f', 'pinch']) S[k] = lerp(A[k], B[k], u);
}

// ─────────────────────────────────────────────
// PEOPLE
// ─────────────────────────────────────────────

function updatePeople() {
  const now = [];
  const blobs = poster.blobs;
  if (blobs && blobs.length) {
    for (const b of blobs) now.push({ x: b.x <= 1.5 ? b.x * width : b.x, y: b.y <= 1.5 ? b.y * height : b.y });
  } else {
    now.push({ x: poster.position.x, y: poster.position.y });
  }
  for (const p of now) {
    let best = null, bd = (120 * U) ** 2;
    for (const o of people) {
      const d = (o.x - p.x) ** 2 + (o.y - p.y) ** 2;
      if (d < bd) { bd = d; best = o; }
    }
    p.vx = best ? best.vx * 0.6 + (p.x - best.x) * 0.4 : 0;
    p.vy = best ? best.vy * 0.6 + (p.y - best.y) * 0.4 : 0;
    p.sx = best ? best.sx + (p.x - best.sx) * 0.08 : p.x;
    p.sy = best ? best.sy + (p.y - best.sy) * 0.08 : p.y;
  }
  people = now;
  let m = 0;
  for (const p of people) m = Math.max(m, Math.hypot(p.vx, p.vy));
  activity += (constrain(m / (8 * U), 0, 1) - activity) * 0.05;
}

// ─────────────────────────────────────────────
// 3D — origin in the middle of the poster, y down, z toward the viewer
// ─────────────────────────────────────────────

function project(x, y, z) {
  const x1 = x * cY + z * sY;
  const z1 = -x * sY + z * cY;
  const y1 = y * cP - z1 * sP;
  const z2 = y * sP + z1 * cP;
  const f = FOCAL * U;
  const s = (f / Math.max(f - z2, f * 0.2)) * zoom;
  P.x = width / 2 + x1 * s; P.y = height / 2 + y1 * s; P.s = s;
  P.d = constrain(0.5 + z2 / (2 * GLOBE_R * U), 0, 1);
}

const bandOf = (d) => Math.min(BANDS - 1, Math.max(0, (d * BANDS) | 0));

// ─────────────────────────────────────────────

function draw() {
  if (width !== W0 || height !== H0) build();
  const now = millis() * 0.001;
  const dt = Math.min(0.05, Math.max(0, now - lastT));
  lastT = now;
  t = now;
  tw += dt * (1 + activity * 2);
  updatePeople();
  updateShape(dt);

  // camera: the closest person brings it near, everyone's side turns it
  let top = 1, sumX = 0;
  for (const p of people) { top = Math.min(top, p.sy / height); sumX += p.sx; }
  near += (constrain(1 - top, 0, 1) - near) * 0.03;
  zoom = lerp(ZOOM_FAR, ZOOM_NEAR, ease(near)) * (1 + 0.012 * Math.sin(t * 0.7));
  const side = constrain((sumX / Math.max(1, people.length) / width) * 2 - 1, -1, 1);
  yaw += (side * YAW_MAX + t * AUTO_SPIN - yaw) * 0.03;
  const pitch = 0.22 + 0.1 * Math.sin(t * 0.06);
  cY = Math.cos(yaw); sY = Math.sin(yaw);
  cP = Math.cos(pitch); sP = Math.sin(pitch);

  const ctx = drawingContext;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, width, height);

  buildGlobe();
  drawGlobe(ctx, false);       // back half
  drawCore(ctx);
  updateMain(dt);
  updateHover(dt);
  drawHead(ctx, dt);           // filaments, umbels and flying seeds, far to near
  drawHoverRing(ctx);
  drawGlobe(ctx, true);        // front half
  drawPulses(ctx, dt);
  if (SHOW_HUD) drawHud(ctx);

  if (showFps) {
    ctx.fillStyle = '#fff';
    ctx.font = `${12 * U + 4}px monospace`;
    ctx.fillText(`${frameRate().toFixed(0)} fps  seeds flying ${seeds.length}  clusters ${clusters.length}  blown ${blown}  shape ${SHAPES[shapeA].name} > ${SHAPES[shapeB].name}`, 10, height - 10);
  }
}

// ─────────────────────────────────────────────
// THE HEAD — filaments (Team 5) ending in umbels (Team 3)
// ─────────────────────────────────────────────

function drawHead(ctx, dt) {
  const fil = [], spk = [], dot = [];
  for (let k = 0; k < BANDS; k++) { fil.push(new Path2D()); spk.push(new Path2D()); dot.push(new Path2D()); }
  const K = FIL_SEG, R0 = GLOBE_R * U, TR = TOUCH_R * U, TR2 = TR * TR, BR = BLOOM_R * U;

  for (let f = 0; f < FIL; f++) {
    // grow (or wait to grow back); an old head withers instead and lets some seeds go
    if (mainState === 'wither') {
      if (fwait[f] > 0) fwait[f] -= dt;
      else if (fg[f] > 0) {
        if (fg[f] >= 1 && fcap[f] && Math.random() < RELEASE) puff(fwx[f], fwy[f], fwz[f], f, { vx: 0, vy: 0 });
        fg[f] = Math.max(0, fg[f] - dt / 2.5);
      }
    } else if (fg[f] < 1) {
      if (fwait[f] > 0) fwait[f] -= dt;
      else fg[f] = Math.min(1, fg[f] + dt / GROW_TIME);
    }

    // people sweep the tips along; walking fast blows the seed off; standing near makes it bloom
    let close = 0;
    for (const p of people) {
      const dx = ftx[f] - p.x, dy = fty[f] - p.y, d2 = dx * dx + dy * dy;
      if (d2 < TR2) {
        const k = 1 - Math.sqrt(d2) / TR;
        fvx[f] += p.vx * k * WIND; fvy[f] += p.vy * k * WIND;
        const sp = Math.hypot(p.vx, p.vy) / (BLOW_SPEED * U);
        if (fcap[f] && fcool[f] <= 0 && fg[f] >= 1 && sp > 1 && Math.random() < k * Math.min(1, sp - 1) * BLOW) blowOff(f, p);
      }
      const ds = Math.hypot(ftx[f] - p.sx, fty[f] - p.sy);
      if (ds < BR) close = Math.max(close, 1 - ds / BR);
    }
    fglow[f] += (close - fglow[f]) * 0.06;
    fcool[f] = Math.max(0, fcool[f] - dt);
    fflash[f] = Math.max(0, fflash[f] - dt * 1.2);
    fvx[f] = (fvx[f] - fex[f] * SPRING) * DAMP; fvy[f] = (fvy[f] - fey[f] * SPRING) * DAMP;
    fex[f] = constrain(fex[f] + fvx[f], -3, 3); fey[f] = constrain(fey[f] + fvy[f], -3, 3);

    const g = ease(fg[f]);
    if (g <= 0.01) { ftx[f] = fty[f] = -9999; continue; }

    // its length: out to its shell, in the globe's current shape
    deform(fdx[f] * R0 * flay[f], fdy[f] * R0 * flay[f], fdz[f] * R0 * flay[f]);
    const L = Math.hypot(Dp.x, Dp.y, Dp.z) - CORE_R * U;
    const seg = (L * g * (1 + 0.03 * Math.sin(t * 0.5 + fph[f]))) / K;

    // the filament: curls a little more toward its tip, in its own rhythm
    let hx = fdx[f], hy = fdy[f], hz = fdz[f];
    let x = hx * CORE_R * U, y = hy * CORE_R * U, z = hz * CORE_R * U;
    const o = f * (K + 1) * 2;
    project(x, y, z);
    FPTS[o] = P.x; FPTS[o + 1] = P.y;
    for (let k = 1; k <= K; k++) {
      const s = k / K, c = fcurl[f] * 0.12 * Math.pow(s, 1.4);
      const c1 = c * Math.sin(tw * fw1[f] + fph[f] + k * 0.35);
      const c2 = c * Math.cos(tw * fw2[f] + fph[f] * 1.7 + k * 0.28);
      const sw = s * s * 0.12;
      hx += f1x[f] * c1 + f2x[f] * c2 + fex[f] * sw;
      hy += f1y[f] * c1 + f2y[f] * c2 + fey[f] * sw;
      hz += f1z[f] * c1 + f2z[f] * c2;
      // keep pulling back toward its own direction, so it ends on its shell
      hx += (fdx[f] - hx) * 0.15; hy += (fdy[f] - hy) * 0.15; hz += (fdz[f] - hz) * 0.15;
      const hl = Math.hypot(hx, hy, hz) || 1;
      hx /= hl; hy /= hl; hz /= hl;
      x += hx * seg; y += hy * seg; z += hz * seg;
      project(x, y, z);
      FPTS[o + k * 2] = P.x; FPTS[o + k * 2 + 1] = P.y;
    }
    ftx[f] = P.x; fty[f] = P.y;
    fwx[f] = x; fwy[f] = y; fwz[f] = z;
    const tipD = P.d, tipS = P.s;
    const path = fil[bandOf(tipD * 0.7 + 0.15)];
    path.moveTo(FPTS[o], FPTS[o + 1]);
    for (let k = 1; k <= K; k++) path.lineTo(FPTS[o + k * 2], FPTS[o + k * 2 + 1]);

    // the mushroom at the tip: opens once the hypha is out, more when someone is near
    const hv = hov.key === 'm' + f ? hov.prog : 0;
    const open = ease((fg[f] - 0.7) / 0.3) * (1 + 0.5 * fglow[f] + 0.4 * fflash[f] + HOVER_SWELL * hv) * U;
    if (fcap[f] && open > 0.02) {
      const b = Math.min(BANDS - 1, bandOf(tipD) + Math.round((fglow[f] + fflash[f] + hv * 3) * 2));
      cap(spk[b], fil[b], umbels[f], ftx[f], fty[f], x, y, z,
        f1x[f], f1y[f], f1z[f], f2x[f], f2y[f], f2z[f], fdx[f], fdy[f], fdz[f], open, tipS);
    }
  }

  drawClusters(fil, spk, dot, dt);

  // spores: drift, flutter and slowly sink
  const spo = new Path2D();
  for (let i = seeds.length - 1; i >= 0; i--) {
    const s = seeds[i];
    s.age += dt;
    s.vx *= 1 - dt * 0.8; s.vz *= 1 - dt * 0.8;
    s.vy += (-RISE * U - s.vy) * dt * 0.6;
    s.x += (s.vx + Math.sin(s.age * 1.7 + s.ph) * FLUTTER * U) * dt;
    s.y += s.vy * dt;
    s.z += (s.vz + Math.cos(s.age * 1.3 + s.ph) * FLUTTER * U * 0.6) * dt;
    s.a += s.spin * dt;
    project(s.x, s.y, s.z);
    // some seeds land and grow into a new cluster
    if (s.land > 0 && s.age > s.land && tryLand(s)) {
      seeds[i] = seeds[seeds.length - 1]; seeds.pop(); continue;
    }
    if (s.age > SEED_LIFE || P.y < -60 * U || P.y > height + 60 * U || P.x < -80 * U || P.x > width + 80 * U) {
      seeds[i] = seeds[seeds.length - 1]; seeds.pop(); continue;
    }
    // a spore: a tiny point, bigger while you hold over it
    const hv = hov.key === s ? hov.prog : 0;
    s.px = P.x; s.py = P.y;
    const fade = 1 - ease((s.age - (SEED_LIFE - 2)) / 2);
    const r = (0.7 + 0.5 * P.d + 3 * hv) * U * fade;
    spo.rect(P.x - r, P.y - r, r * 2, r * 2);
  }

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let k = 0; k < BANDS; k++) {   // far first, near on top
    const d = k / (BANDS - 1);
    let g = Math.round(55 + 150 * d);
    ctx.strokeStyle = `rgb(${g},${g},${g})`;
    ctx.lineWidth = (0.45 + 0.5 * d) * U * zoom;
    ctx.stroke(fil[k]);
    g = Math.round(70 + 175 * d);
    ctx.strokeStyle = `rgb(${g},${g},${g})`;
    ctx.lineWidth = (0.4 + 0.4 * d) * U * zoom;
    ctx.stroke(spk[k]);
    g = Math.round(95 + 160 * d);
    ctx.strokeStyle = `rgb(${g},${g},${g})`;
    ctx.lineWidth = (1.6 + 2.2 * d) * U * zoom;     // round dots: tiny round-capped strokes
    ctx.stroke(dot[k]);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fill(spo);
  ctx.restore();
}

// one mushroom cap on the stem tip (wx, wy, wz), facing along n:
// a dome (rim and ribs) on the spk path, gills fanning from the stem on the gill path
const CAPP = new Float32Array(17 * 2);
function cap(spk, gill, u, sx, sy, wx, wy, wz, ux, uy, uz, vx, vy, vz, nx, ny, nz, open, ps) {
  const n = u.length / 4;
  let R = 0;
  for (let i = 0; i < n; i++) R += u[i * 4 + 2];
  R = (R / n) * open * CAP_SCALE;
  if (R < 0.4) return;
  const H = R * 0.6, droop = R * 0.18;       // dome height; the rim bends back toward the stem
  const bx = wx + nx * R * 0.12, by = wy + ny * R * 0.12, bz = wz + nz * R * 0.12;
  const RIM = 16;
  // the rim
  for (let k = 0; k <= RIM; k++) {
    const th = (k / RIM) * TWO_PI, c = Math.cos(th) * R, s = Math.sin(th) * R;
    project(bx + c * ux + s * vx - nx * droop, by + c * uy + s * vy - ny * droop, bz + c * uz + s * vz - nz * droop);
    CAPP[k * 2] = P.x; CAPP[k * 2 + 1] = P.y;
    if (k === 0) spk.moveTo(P.x, P.y); else spk.lineTo(P.x, P.y);
  }
  // ribs over the dome, from the rim up to the top
  for (let k = 0; k < RIM; k += 4) {
    const th = (k / RIM) * TWO_PI + 0.4, ct = Math.cos(th), st = Math.sin(th);
    for (let j = 0; j <= 5; j++) {
      const a = (j / 5) * HALF_PI, rr = R * Math.cos(a), hh = H * Math.sin(a) - droop * (1 - Math.sin(a));
      project(bx + (ct * ux + st * vx) * rr + nx * hh, by + (ct * uy + st * vy) * rr + ny * hh, bz + (ct * uz + st * vz) * rr + nz * hh);
      if (j === 0) spk.moveTo(P.x, P.y); else spk.lineTo(P.x, P.y);
    }
  }
  // gills: fine lines from the stem out to the rim, one per spoke of its shape
  for (let i = 0; i < Math.max(n, 10); i++) {
    const k = Math.round((i / Math.max(n, 10)) * RIM);
    gill.moveTo(sx, sy);
    gill.lineTo(CAPP[k * 2], CAPP[k * 2 + 1]);
  }
}

// walking fast past a cap: its gills puff out a little cloud of spores
function blowOff(f, p) {
  puff(fwx[f], fwy[f], fwz[f], f, p);
  fcool[f] = PUFF_REST;
  fflash[f] = 1;
}

function puff(x, y, z, um, p) {
  for (let i = 0; i < PUFF_SPORES; i++) {
    const j = 6 * U;
    spawnSeed(x + random(-j, j), y + random(-j, j), z + random(-j, j), um, p);
  }
}

// a flying seed at (x, y, z) with umbel number um, pushed by person p
function spawnSeed(x, y, z, um, p) {
  if (seeds.length >= SPORES_MAX) return;
  const k = 1 / (U * Math.max(0.5, zoom));
  seeds.push({
    f: um, x, y, z,
    // the push from the screen, turned back into the head's own directions
    vx: p.vx * 25 * k * cY * U + random(-10, 10) * U,
    vy: p.vy * 25 * k * U - random(10, 30) * U,
    vz: p.vx * 25 * k * sY * U + random(-10, 10) * U,
    a: random(TWO_PI), spin: random(-1.2, 1.2), age: 0, ph: random(TWO_PI),
    land: Math.random() < LAND_CHANCE ? random(LAND_AFTER[0], LAND_AFTER[1]) : 0,
  });
  blown++;
}

// ─────────────────────────────────────────────
// NEW CLUSTERS — landed seeds grow into small dandelions of their own
// ─────────────────────────────────────────────

// a seed tries to land where it is: on the poster, outside the big head, apart from other clusters
function tryLand(s) {
  if (clusters.length >= MAX_CLUSTERS) return false;
  const m = 50 * U;
  if (P.x < m || P.x > width - m || P.y < m || P.y > height - m) return false;
  if (Math.hypot(s.x, s.y, s.z) < GLOBE_R * U * 1.05) return false;
  const R = random(CLUSTER_R[0], CLUSTER_R[1]) * U;
  for (const c of clusters) if (Math.hypot(c.x - s.x, c.y - s.y, c.z - s.z) < (c.R + R) * 1.1) return false;
  makeCluster(s.x, s.y, s.z, R, s.f);
  return true;
}

// a new small dandelion at (x, y, z); all its seeds carry umbel shape um
function makeCluster(x, y, z, R, um) {
  const n = floor(random(CLUSTER_FIL[0], CLUSTER_FIL[1] + 1));
  const fils = [];
  for (let i = 0; i < n; i++) {
    const d = randomDir();
    const ax = Math.abs(d[0]) < 0.9 ? 1 : 0, ay = 1 - ax;
    let ux = -d[2] * ay, uy = d[2] * ax, uz = d[0] * ay - d[1] * ax;
    const ul = Math.hypot(ux, uy, uz) || 1;
    ux /= ul; uy /= ul; uz /= ul;
    fils.push({
      dx: d[0], dy: d[1], dz: d[2], ux, uy, uz,
      vx: d[1] * uz - d[2] * uy, vy: d[2] * ux - d[0] * uz, vz: d[0] * uy - d[1] * ux,
      len: random(0.7, 1), curl: CURL * random(0.4, 1.4), ph: random(TWO_PI), w1: random(0.4, 1), w2: random(0.3, 0.9),
      g: 0, wait: random(0.3, 3), um,                  // all its caps carry the shape of the one that landed
      cap: Math.random() < CAP_SHARE * 1.4, cool: 0,
      ex: 0, ey: 0, evx: 0, evy: 0, glow: 0,
      tx: -9999, ty: -9999, wx: 0, wy: 0, wz: 0,
    });
  }
  clusters.push({ x, y, z, R, age: 0, life: random(CLUSTER_LIFE[0], CLUSTER_LIFE[1]), flash: 1, fils });
}

// ─────────────────────────────────────────────
// LIFE CYCLE — the main head grows, ages, withers, and a new one takes its place
// ─────────────────────────────────────────────

function updateMain(dt) {
  mainAge += dt;
  let sum = 0;
  for (let f = 0; f < FIL; f++) sum += fg[f];
  // the core and the globe show up with the first filaments and fade with the last
  mainVis += (Math.min(1, (sum / FIL) * 4) - mainVis) * 0.04;

  if (mainState !== 'wither' && mainAge > MAIN_LIFE) {
    // it gets old: wither, one filament after another
    mainState = 'wither';
    for (let f = 0; f < FIL; f++) fwait[f] = random(0, 8);
    // the oldest small cluster will be the next main head
    heir = null;
    for (const c of clusters) if (c.age < c.life && (!heir || c.age > heir.age)) heir = c;
    if (heir) heir.life = Infinity;
  }
  if (mainState !== 'wither') return;

  if (heir && !clusters.includes(heir)) heir = null;
  if (heir) {
    // it drifts to the centre and swells
    const k = Math.min(1, dt * 0.25);
    heir.x -= heir.x * k; heir.y -= heir.y * k; heir.z -= heir.z * k;
    heir.R += (GLOBE_R * U * 0.45 - heir.R) * k;
    heir.flash = Math.max(heir.flash, 0.3);
  }
  // the old head is gone (and the heir has arrived): the new main head grows out of it
  if (sum === 0 && (!heir || Math.hypot(heir.x, heir.y, heir.z) < 12 * U)) {
    newMain(heir ? 0.5 : START_EMPTY);
    if (heir) { heir.life = heir.age; heir = null; }   // the small one gives way to the big one
  }
}

// ─────────────────────────────────────────────
// HOVER — hold over one seed and it grows into a new cluster
// ─────────────────────────────────────────────

function updateHover(dt) {
  // the seed nearest to anyone, within reach (positions from the last frame)
  let best = null, bd = (HOVER_R * U) ** 2, bx = 0, by = 0, who = null;
  const look = (key, x, y, p) => {
    const d = (x - p.x) ** 2 + (y - p.y) ** 2;
    if (d < bd) { bd = d; best = key; bx = x; by = y; who = p; }
  };
  for (const p of people) {
    // after a seed has grown, move a little before the next one can start
    if (hov.done && Math.hypot(p.x - hov.done.x, p.y - hov.done.y) < 12 * U) continue;
    for (let f = 0; f < FIL; f++) if (fg[f] >= 1 && fcap[f]) look('m' + f, ftx[f], fty[f], p);
    for (const c of clusters) if (c.age < c.life) for (const fl of c.fils) if (fl.g >= 1 && fl.cap) look(fl, fl.tx, fl.ty, p);
    for (const s of seeds) if (s.px !== undefined) look(s, s.px, s.py, p);
  }
  if (hov.done && !people.some((p) => Math.hypot(p.x - hov.done.x, p.y - hov.done.y) < 12 * U)) hov.done = null;
  if (best === null) { hov.key = null; hov.prog = Math.max(0, hov.prog - dt * 3); return; }
  if (best !== hov.key) { hov.key = best; hov.prog = 0; }
  hov.prog = Math.min(1, hov.prog + dt / HOVER_TIME);
  hov.x = bx; hov.y = by;
  if (hov.prog >= 1) {
    growFromHover(best);
    hov.done = { x: who.x, y: who.y };
    hov.key = null; hov.prog = 0;
  }
}

function growFromHover(key) {
  // make room: the oldest cluster starts to wither
  const living = clusters.filter((c) => c.age < c.life && c !== heir);
  if (living.length >= MAX_CLUSTERS) {
    living.sort((a, b) => b.age - a.age);
    living[0].life = living[0].age;
  }
  const R = random(CLUSTER_R[0], CLUSTER_R[1]) * U;
  let x, y, z, dx, dy, dz, um;
  if (typeof key === 'string') {                       // a seed on the big head
    const f = +key.slice(1);
    x = fwx[f]; y = fwy[f]; z = fwz[f]; dx = fdx[f]; dy = fdy[f]; dz = fdz[f]; um = f;
    fg[f] = 0; fwait[f] = random(REGROW[0], REGROW[1]); ftx[f] = fty[f] = -9999;
  } else if (seeds.includes(key)) {                    // a flying seed: it lands right here
    x = key.x; y = key.y; z = key.z; dx = dy = dz = 0; um = key.f;
    seeds.splice(seeds.indexOf(key), 1);
  } else {                                             // a seed on a small cluster
    const fl = key;
    x = fl.wx; y = fl.wy; z = fl.wz; dx = fl.dx; dy = fl.dy; dz = fl.dz; um = fl.um;
    fl.g = 0; fl.wait = random(REGROW[0], REGROW[1]); fl.tx = fl.ty = -9999;
  }
  // grow a little outward from where the seed sat, as far as the poster allows
  const m = 40 * U;
  let k = 1;
  for (; k > 0; k -= 0.1) {
    project(x + dx * R * k, y + dy * R * k, z + dz * R * k);
    if (P.x > m && P.x < width - m && P.y > m && P.y < height - m) break;
  }
  k = Math.max(0, k);
  makeCluster(x + dx * R * k, y + dy * R * k, z + dz * R * k, R, um);
}

// a thin ring fills up around the seed you hold over
function drawHoverRing(ctx) {
  if (!hov.key || hov.prog <= 0.02) return;
  const r = (HOVER_R + 6) * U * (1 + 0.6 * hov.prog);
  ctx.save();
  ctx.strokeStyle = `rgba(255,255,255,${0.25 + 0.6 * hov.prog})`;
  ctx.lineWidth = 1 * U;
  ctx.beginPath();
  ctx.arc(hov.x, hov.y, r, -HALF_PI, -HALF_PI + hov.prog * TWO_PI);
  ctx.stroke();
  ctx.restore();
}

function drawClusters(fil, spk, dot, dt) {
  if (!clusters.length) return;
  const K = CLUSTER_SEG, TR = TOUCH_R * U, TR2 = TR * TR, BR = BLOOM_R * U;
  const rings = new Path2D(), cores = new Path2D();
  for (let i = clusters.length - 1; i >= 0; i--) {
    const c = clusters[i];
    c.age += dt;
    c.flash = Math.max(0, c.flash - dt * 0.6);
    const dying = c.age > c.life;
    let alive = 0;

    // its own little wire globe (an equator and a meridian), growing in and shrinking away
    const gr = ease(c.age / 3) * (dying ? 1 - ease((c.age - c.life) / 4) : 1);
    const rr = c.R * 1.1 * gr;
    if (SHOW_GLOBE && rr > 1) {
      for (let ring = 0; ring < 2; ring++) {
        for (let q = 0; q <= 32; q++) {
          const th = (q / 32) * TWO_PI, a = Math.cos(th) * rr, b = Math.sin(th) * rr;
          if (ring === 0) project(c.x + a, c.y, c.z + b); else project(c.x + a * 0.6, c.y + b, c.z + a * 0.8);
          if (q === 0) rings.moveTo(P.x, P.y); else rings.lineTo(P.x, P.y);
        }
      }
    }
    project(c.x, c.y, c.z);
    const cx = P.x, cy = P.y;
    if (gr > 0.05) { cores.moveTo(cx + 2.4 * U * gr, cy); cores.arc(cx, cy, 2.4 * U * gr, 0, TWO_PI); }

    for (const fl of c.fils) {
      if (dying) fl.g = Math.max(0, fl.g - dt / 3);
      else if (fl.g < 1) { if (fl.wait > 0) fl.wait -= dt; else fl.g = Math.min(1, fl.g + dt / GROW_TIME); }

      // the same as on the big head: swept by walking, blown off by walking fast, blooms near people
      let close = 0;
      for (const p of people) {
        const dx = fl.tx - p.x, dy = fl.ty - p.y, d2 = dx * dx + dy * dy;
        if (d2 < TR2) {
          const k = 1 - Math.sqrt(d2) / TR;
          fl.evx += p.vx * k * WIND; fl.evy += p.vy * k * WIND;
          const sp = Math.hypot(p.vx, p.vy) / (BLOW_SPEED * U);
          if (!dying && fl.cap && fl.cool <= 0 && fl.g >= 1 && sp > 1 && Math.random() < k * Math.min(1, sp - 1) * BLOW) {
            puff(fl.wx, fl.wy, fl.wz, fl.um, p);
            fl.cool = PUFF_REST;
          }
        }
        const ds = Math.hypot(fl.tx - p.sx, fl.ty - p.sy);
        if (ds < BR) close = Math.max(close, 1 - ds / BR);
      }
      fl.glow += (close - fl.glow) * 0.06;
      fl.cool = Math.max(0, fl.cool - dt);
      fl.evx = (fl.evx - fl.ex * SPRING) * DAMP; fl.evy = (fl.evy - fl.ey * SPRING) * DAMP;
      fl.ex = constrain(fl.ex + fl.evx, -3, 3); fl.ey = constrain(fl.ey + fl.evy, -3, 3);

      if (fl.g > 0 || fl.wait > 0) alive++;
      const g = ease(fl.g);
      if (g <= 0.01) { fl.tx = fl.ty = -9999; continue; }

      const seg = (c.R * fl.len * g * (1 + 0.04 * Math.sin(t * 0.6 + fl.ph))) / K;
      let hx = fl.dx, hy = fl.dy, hz = fl.dz, x = c.x, y = c.y, z = c.z;
      const pts = [cx, cy];
      for (let k = 1; k <= K; k++) {
        const s = k / K, cc = fl.curl * 0.12 * Math.pow(s, 1.4);
        const c1 = cc * Math.sin(tw * fl.w1 + fl.ph + k * 0.35);
        const c2 = cc * Math.cos(tw * fl.w2 + fl.ph * 1.7 + k * 0.28);
        const sw = s * s * 0.12;
        hx += fl.ux * c1 + fl.vx * c2 + fl.ex * sw;
        hy += fl.uy * c1 + fl.vy * c2 + fl.ey * sw;
        hz += fl.uz * c1 + fl.vz * c2;
        hx += (fl.dx - hx) * 0.2; hy += (fl.dy - hy) * 0.2; hz += (fl.dz - hz) * 0.2;
        const hl = Math.hypot(hx, hy, hz) || 1;
        hx /= hl; hy /= hl; hz /= hl;
        x += hx * seg; y += hy * seg; z += hz * seg;
        project(x, y, z);
        pts.push(P.x, P.y);
      }
      const tipD = P.d;
      fl.tx = P.x; fl.ty = P.y; fl.wx = x; fl.wy = y; fl.wz = z;
      const fp = fil[bandOf(tipD * 0.7 + 0.15)];
      fp.moveTo(pts[0], pts[1]);
      for (let k = 2; k < pts.length; k += 2) fp.lineTo(pts[k], pts[k + 1]);

      const hv = hov.key === fl ? hov.prog : 0;
      const open = ease((fl.g - 0.7) / 0.3) * (0.7 + 0.4 * fl.glow + 0.6 * c.flash + HOVER_SWELL * hv) * U;
      if (fl.cap && open > 0.02) {
        const b = Math.min(BANDS - 1, bandOf(tipD) + Math.round((fl.glow + c.flash + hv * 3) * 2));
        cap(spk[b], fil[b], umbels[fl.um], fl.tx, fl.ty, x, y, z,
          fl.ux, fl.uy, fl.uz, fl.vx, fl.vy, fl.vz, fl.dx, fl.dy, fl.dz, open, P.s);
      }
    }
    if (dying && alive === 0 && gr <= 0.01) clusters.splice(i, 1);
  }
  const ctx = drawingContext;
  ctx.save();
  ctx.lineWidth = 0.6 * U;
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.stroke(rings);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fill(cores);
  ctx.restore();
}

// the bright core the filaments grow from (Team 5), with Team 3's centre point
function drawCore(ctx) {
  if (mainVis < 0.01) return;
  project(0, 0, 0);
  const r = 46 * U * P.s * (1 + 0.08 * Math.sin(t * 1.3)) * mainVis;
  const gr = ctx.createRadialGradient(P.x, P.y, 0, P.x, P.y, r);
  gr.addColorStop(0, `rgba(255,255,255,${0.5 * mainVis})`);
  gr.addColorStop(0.25, `rgba(255,255,255,${0.16 * mainVis})`);
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gr;
  ctx.fillRect(P.x - r, P.y - r, r * 2, r * 2);
  ctx.fillStyle = `rgba(255,255,255,${mainVis})`;
  ctx.beginPath();
  ctx.arc(P.x, P.y, 3.2 * U * mainVis, 0, TWO_PI);
  ctx.fill();
}

// light running out along the filaments; when one arrives, its umbel flashes
function drawPulses(ctx, dt) {
  const want = Math.round(PULSES * (0.25 + 0.75 * activity));
  // people standing near seeds send pulses out to them first
  for (let k = 0; k < 2 && pulses.length < want; k++) {
    let f = (Math.random() * FIL) | 0;
    if (Math.random() < 0.6) {
      let best = -1, bg = 0.2;
      for (let j = 0; j < 12; j++) {
        const c = (Math.random() * FIL) | 0;
        if (fglow[c] > bg) { bg = fglow[c]; best = c; }
      }
      if (best >= 0) f = best;
    }
    if (fg[f] >= 1) pulses.push({ f, u: 0 });
  }
  const K = FIL_SEG, path = new Path2D(), glow = new Path2D();
  const sp = PULSE_SPEED * (1 + 1.5 * activity) * dt;
  for (let i = pulses.length - 1; i >= 0; i--) {
    const pu = pulses[i];
    pu.u += sp;
    if (fg[pu.f] < 1) { pulses[i] = pulses[pulses.length - 1]; pulses.pop(); continue; }
    if (pu.u >= 1) { fflash[pu.f] = 1; pulses[i] = pulses[pulses.length - 1]; pulses.pop(); continue; }
    const q = pu.u * K, k = q | 0, fr = q - k, o = pu.f * (K + 1) * 2 + k * 2;
    const x = FPTS[o] + (FPTS[o + 2] - FPTS[o]) * fr, y = FPTS[o + 1] + (FPTS[o + 3] - FPTS[o + 1]) * fr;
    const r = 1.3 * U * zoom;
    path.moveTo(x + r, y); path.arc(x, y, r, 0, TWO_PI);
    glow.moveTo(x + r * 3, y); glow.arc(x, y, r * 3, 0, TWO_PI);
  }
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fill(glow);
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.fill(path);
  ctx.restore();
}

// ─────────────────────────────────────────────
// GLOBE — thin wire globe in the current shape, split into back and front (Team 3)
// ─────────────────────────────────────────────

let globe = null;
function buildGlobe() {
  const R0 = GLOBE_R * U;
  globe = { outerF: new Path2D(), outerB: new Path2D(), innerF: new Path2D(), innerB: new Path2D() };
  const line = (front, back, R, fn, seed) => {
    let last = null;
    for (let q = 0; q <= 64; q++) {
      const th = (q / 64) * TWO_PI;
      const v = fn(th);
      const r = R * (1 + 0.012 * Math.sin(th * 3 + t * 0.7 + seed) + 0.006 * Math.sin(th * 7 - t * 0.5));
      deform(v[0] * r, v[1] * r, v[2] * r);
      project(Dp.x, Dp.y, Dp.z);
      const path = P.d >= 0.5 ? front : back;
      if (path === last) path.lineTo(P.x, P.y); else path.moveTo(P.x, P.y);
      last = path;
    }
  };
  const meridian = (ph) => (th) => [Math.cos(th) * Math.cos(ph), Math.sin(th), Math.cos(th) * Math.sin(ph)];
  const parallel = (la) => (th) => [Math.cos(th) * Math.cos(la), Math.sin(la), Math.sin(th) * Math.cos(la)];
  for (let m = 0; m < 6; m++) line(globe.outerF, globe.outerB, R0 * 1.06, meridian((m / 6) * Math.PI), m);
  for (const la of [-0.75, 0, 0.75]) line(globe.outerF, globe.outerB, R0 * 1.06, parallel(la), la * 5);
  for (let i = 0; i < LAYERS.length - 1; i++) {
    const R = LAYERS[i] * R0;
    line(globe.innerF, globe.innerB, R, parallel(0), i * 2);
    line(globe.innerF, globe.innerB, R, meridian(i * 1.1 + 0.4), i * 3);
  }
}

function drawGlobe(ctx, frontHalf) {
  if (!SHOW_GLOBE || mainVis < 0.01) return;
  ctx.save();
  ctx.globalAlpha = mainVis;
  ctx.lineWidth = 0.7 * U;
  ctx.strokeStyle = `rgba(255,255,255,${frontHalf ? 0.3 : 0.12})`;
  ctx.stroke(frontHalf ? globe.outerF : globe.outerB);
  ctx.lineWidth = 0.5 * U;
  ctx.strokeStyle = `rgba(255,255,255,${frontHalf ? 0.12 : 0.05})`;
  ctx.stroke(frontHalf ? globe.innerF : globe.innerB);
  ctx.restore();
}

// ─────────────────────────────────────────────
// HUD — technical marks (Team 5): brackets, a rule showing how full the head
// is, and two dot matrices: seeds on the head (left), seeds in the air (right)
// ─────────────────────────────────────────────

function drawHud(ctx) {
  const W = width, H = height, u = U;
  let on = 0;
  for (let f = 0; f < FIL; f++) if (fg[f] >= 1) on++;
  const full = on / FIL;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1.2 * u;
  const bracket = (x, y, s, sx, sy) => {
    ctx.beginPath();
    ctx.moveTo(x + sx * s, y); ctx.lineTo(x, y); ctx.lineTo(x, y + sy * s);
    ctx.stroke();
  };
  const s = 12 * u;
  bracket(W * 0.12, H * 0.2, s, 1, 1); bracket(W * 0.26, H * 0.2, s, -1, 1);
  bracket(W * 0.74, H * 0.74, s, 1, -1); bracket(W * 0.88, H * 0.74, s, -1, -1);
  ctx.beginPath();
  ctx.moveTo(W * 0.08, H * 0.06); ctx.lineTo(W * 0.08 + 80 * u * full, H * 0.06);
  ctx.moveTo(W * 0.1 - 6 * u, H * 0.82); ctx.lineTo(W * 0.1 + 6 * u, H * 0.82);
  ctx.moveTo(W * 0.1, H * 0.82 - 6 * u); ctx.lineTo(W * 0.1, H * 0.82 + 6 * u);
  ctx.stroke();

  if (!SHOW_DOTS) { ctx.restore(); return; }
  const matrix = (x0, y0, cols, rows, lit, blink) => {
    const g = 11 * u, path = new Path2D();
    let n = 0;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++, n++) {
      const l = n < lit && (!blink || Math.sin(t * 6 + n) > -0.6);
      const r = (l ? 3.2 : 1.1) * u, x = x0 + i * g, y = y0 + j * g;
      path.moveTo(x + r, y);
      path.arc(x, y, r, 0, TWO_PI);
    }
    ctx.fill(path);
  };
  matrix(W * 0.09, H * 0.62, 3, 4, Math.round(full * 12), false);
  matrix(W * 0.78, H * 0.4, 4, 3, Math.min(12, Math.ceil(seeds.length / 4)), true);
  matrix(W * 0.78, H * 0.86, MAX_CLUSTERS, 1, clusters.length, false);   // new clusters

  // a small dot where each person stands
  for (const p of people) {
    ctx.beginPath();
    ctx.arc(p.sx, p.sy, 2.6 * u, 0, TWO_PI);
    ctx.fill();
  }
  ctx.restore();
}
