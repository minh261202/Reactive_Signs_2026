// MYCELIUM GALAXIES — black & white
// Galaxies: a few invisible spiral galaxies, stacked top to bottom, each slowly
//   turning its own way. They are never drawn: you only see them through the
//   roots, which grow out of a bright domed core and curve into spiral arms,
//   bright where they face you and dark around the back.
//   The galaxies stay apart: nothing connects them.
// Roots: a hidden photo (images/mycelium-map.jpg) steers the growth; strands
//   seek its bright parts and die off in the dark. Thin ends grow feathery side
//   shoots. Roots never cross from one galaxy to another in a straight line.
// Heartbeat: the roots beat slowly like a heart (lub-dub): they swell and light
//   up, the beat running out along each root, and every beat sends little
//   circles of light back through them.
// Life cycle: after LIFE_TIME of growing the roots dissolve into spores that drift off into
//   the dark; then everything grows again with new galaxies.
// Movement feeds it: the more people (or the cursor) move, the faster the
//   roots grow. When everything stays still, growth stops and the roots very
//   slowly shrink back, the youngest first.
// People (RealSense above the room, the mouse when no camera runs):
//   walking by     -> roots sprout on the galaxy in front of you, and that
//                     galaxy swirls and leans your way, then settles back
//   left / right   -> the camera moves along with you and swings round, so
//                     you see the galaxies from another side (perspective)
//   coming close   -> it tilts and zooms in
// When nobody moves for a while, the camera drifts slowly by itself.
// Click to plant roots.   Keys:  R = restart   S = save PNG

// ── settings ──
// camera
const CAM_YAW = 0.7;         // how far the camera swings round when someone walks left/right (radians)
const CAM_SHIFT = 0.35;      // how far the camera moves sideways with them (part of the screen width)
const CAM_FOLLOW = 0.04;     // how quickly the camera follows (lower = smoother, slower)
const CAM_PITCH = 0.2;       // how far the camera turns up/down (radians)
const FOCAL = 900;           // camera lens: smaller = stronger perspective
const ZOOM_TOP = 1.35;       // zoom when someone is close to the screen
const ZOOM_BOTTOM = 0.95;    // zoom when people are far back
const CAM_BREATH_RATE = 0.035; // breaths of the camera (phase per frame at full movement)
const CAM_BREATH_DOLLY = 5;  // how far the camera moves in and out with each breath
const CAM_BREATH_SWAY = 0.035; // how much the camera sways and nods (radians)
const CAM_BREATH_ROLL = 0.025; // how much the camera rolls (radians)
const CAM_BREATH_WAKE = 6;   // movement speed at which the camera breathes fully
const IDLE_AFTER = 12000;    // ms without movement before the camera drifts by itself
const IDLE_DRIFT = 0.75;     // how far the idle camera wanders (0..1)
// look
const BREATH_BASE = 0.2;     // calm breathing speed
const BREATH_MOUSE = 0.004;  // how much movement speeds up the breathing
const TRAIL_CALM = 255;      // background alpha when calm (255 = no trails)
const TRAIL_FAST = 150;      // background alpha when moving fast (lower = longer trails)
const ROOT_DARK = [18, 30, 45, 65, 90, 120, 155, 190, 225, 255]; // root brightness in ten steps, back .. front
// roots
const GROW_SPEED = 0.2;      // how fast the roots grow (at full movement this is times GROW_MOVE)
const NEAR_GROW = 0.6;       // growth steps per frame for roots in front of a person
const GROW_MOVE = 4;         // growth at full movement, times the normal speed
const MOVE_FULL = 12;        // movement (px per frame) that counts as full movement
const MOVE_STILL = 0.04;     // below this much movement (0..1) everything counts as still
const SHRINK_RATE = 0.006;   // when still: part of the roots that disappears per second (slow)
const SHRINK_MIN = 1.5;      // ...but at least this many root steps per second
const MAX_TIPS = 500;        // max growing tips at once
const MAP_STEER = 0.9;       // how strongly strands follow the hidden photo
const FEATHER = 0.18;        // chance per step that a thin end grows a feather shoot
const ROOT_BREATH = 14;      // how far the roots rise and sink with the breath
const MAX_STEP = 24;         // longest a single root step may be (px); longer would look like a straight line
const MAX_SEGS = 40000;      // max root segments (keeps drawing fast)
// galaxies
const FORMS = 3;             // galaxies on the screen, stacked top to bottom
const FORM_VARY = 0.75;      // how different they are from each other (0 = all alike)
const FORM_R = 120;          // base size (px)
const FORM_SPIN = 0.0015;    // how fast they slowly turn (radians per frame)
const GAL_SIZE = 1.6;        // galaxy size (times FORM_R)
const GAL_ARMS = 2;          // spiral arms per galaxy
const GAL_WIND = 2.4;        // how tightly the arms wind round
const GAL_ARM_WIDTH = 0.07;  // how wide an arm is (part of the way round)
const GAL_ARM_PULL = 0.95;   // how strongly roots keep to the arms
const GAL_BULGE = 0.35;      // height of the core's dome (times the galaxy size)
const GAL_WARP = 0.08;       // how much the disc is warped (times the galaxy size)
// a galaxy swirls while someone walks past it, then settles back
const MORPH_REACH = 150;     // how close (px, left/right) someone must pass to move it
const MORPH_RISE = 0.06;     // how quickly it starts to change
const MORPH_SETTLE = 0.006;  // how slowly it settles back afterwards
const MORPH_TWIST = 1.4;     // how much it swirls, rim against core (radians)
const MORPH_STRETCH = 0.3;   // how much it stretches and squashes
const MORPH_RIPPLE = 0.2;    // how much ripples run through it
const MORPH_LEAN = 0.45;     // how much it leans the way you walk
// heartbeat
const HEART_BPM = 5;         // heartbeats per minute when calm
const HEART_RUSH = 0.05;     // extra beats per minute for every bit of movement
const HEART_MAX_BPM = 9;
const HEART_SWELL = 0.6;     // how much thicker the roots get on a beat
const HEART_DIM = 0.45;      // brightness of the roots between beats (1 = no dimming)
const HEART_TRAVEL = 0.004;  // delay (in beats) per root step, so the beat runs out along the roots
const HEART_PULSES = 10;     // little circles sent off along the roots with every beat
// pulses: little circles of light running through the roots
const PULSE_RATE = 0.05;     // new pulses per frame between beats
const PULSE_MOVE = 0.06;     // extra pulses per frame for every bit of movement
const PULSE_SPEED = 0.05;    // root segments a pulse travels per frame
const PULSE_SIZE = 2.6;      // radius of a pulse up close (px)
const MAX_PULSES = 160;
// life cycle
const LIFE_TIME = 150;       // seconds of growing (still time does not count) before they turn into spores
const ROOT_DISSOLVE = 2.5;   // seconds the roots take to dissolve into spores
const SPORE_COUNT = 1800;    // how many spores the roots break into
const SPORE_TIME = 9;        // seconds the spores fly before everything starts again
const SPORE_PULL = 0.35;     // how hard the spores are pulled off into the distance
const SPORE_SIZE = 2.2;      // size of a spore up close (px)
const SPORE_FAR = 6000;      // how far they drift before they are gone
// people
const NEAR_IS_TOP = true;    // the camera's top edge is the side next to the screen (false = bottom edge)
const WALK_COLUMN = 90;      // half width (px) of the strip in front of a person where roots grow
const WALK_SPROUT = 0.25;    // new shoots per frame a person sprouts when walking at full speed
const WALK_FULL = 10;        // walking speed (px per frame) that counts as full speed
const EYE_Y = 0.35;          // roots in front of a person lean toward this height (part of the height from the top)

// ── state ──
let mapImg;                  // hidden growth photo
let gmap;                    // its brightness per grid cell, 0..1
let U = 1;                   // world unit, scales with the canvas
// people and camera
let people = [];             // everyone the camera sees: x, closeness, speed, direction
let mouseSpeed = 0;          // smoothed movement of the fastest person
let activity = 0;            // 0..1, how much is moving right now (sets the growth speed)
let shrinkDebt = 0;          // root steps still to take away (shrinking while still)
let breathPhase = 0;
let px = 0, py = 0;          // smoothed viewer direction (-1 .. 1)
let lastMove = 0;            // time of the last movement
let idleBlend = 0;           // 0 = people steer the camera, 1 = it drifts alone
let isIdle = false;
let zoom = 1;
let cosY = 1, sinY = 0, cosP = 1, sinP = 0, cosR = 1, sinR = 0;
let camPhase = 0;            // the camera's own breath, only advances while people move
let camLife = 0;             // 0..1, how strongly the camera breathes right now
let dolly = 0;               // camera moved toward the scene by this much
let camX = 0;                // camera moved sideways by this much
const P = { x: 0, y: 0, s: 1 };         // result of project(): screen x, y and scale
const PW = { x: 0, y: 0, z: 0, d: 0 };  // result of placeWorld(): world point, depth on its galaxy (0 back .. 1 front)
const W = { x: 0, y: 0, z: 0, f: 0 };   // result of toWorld(): point on a galaxy, and which one
// galaxies
let forms = [];              // the galaxies: place, size, tilt, turn, arms, how much they swirl
// growth grid
const M = 90;                // extra border around the screen
const CELL = 5;
let bw = 0, bh = 0;          // size of the growth grid
let grid, cols, rows;        // which root owns each cell (for fusing)
let tips = [];
let anchors = [];            // points along grown strands, new shoots sprout from here
let totalSteps = 0;
let nextId = 1;
let pickPts = null, pickFrame = -1; // screen positions of sample points (to find where people point)
// roots
const segs = new Float32Array(MAX_SEGS * 7);   // root segments on their galaxies: x0 y0 z0 x1 y1 z1 width
const segForm = new Uint8Array(MAX_SEGS * 2);  // which galaxy each end of a segment lies on
const segPrev = new Int32Array(MAX_SEGS);      // the segment each one grew from (-1 = start of a root)
const segStep = new Float32Array(MAX_SEGS);    // steps from the start of its root
let segCount = 0;
let rootAlpha = 1;           // fades the roots out when they turn into spores
let pulses = [];             // little circles running along the roots
let heartPhase = 0;          // heartbeats so far (whole number = a beat)
let lastBeat = 0;
// life cycle
let idleFrames = 0;
let lifeStart = 0;
let sporing = false;
let sporeStart = 0;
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
  startMycelium();
  background(0);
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
  const b = screenToGrid(mouseX, mouseY);
  idleFrames = 0;
  for (let k = 0; k < 3; k++) addTip(b.x, b.y, random(TWO_PI), random(8, 14));
}

function draw() {
  if (!gmap) return; // still loading

  updatePeople();
  // the fastest walker drives the breathing and the trails;
  // where people stand turns the camera, the closest one brings it near
  let v = 0, sumX = 0, closest = 0;
  for (const p of people) {
    v = max(v, p.speed);
    sumX += p.x;
    closest = max(closest, p.close);
  }
  mouseSpeed = lerp(mouseSpeed, min(v * 3, 80), 0.06);
  // quick to wake up, slow to calm down
  const act = constrain(v / MOVE_FULL, 0, 1);
  activity = lerp(activity, act, act > activity ? 0.1 : 0.02);
  breathPhase += BREATH_BASE + mouseSpeed * BREATH_MOUSE;

  // nobody moving for a while: the camera drifts by itself
  if (v > 1.5) lastMove = millis();
  isIdle = millis() - lastMove > IDLE_AFTER;
  idleBlend = lerp(idleBlend, isIdle ? 1 : 0, isIdle ? 0.005 : 0.05);
  const tt = millis() * 0.0001;
  const driftX = (noise(tt, 11) - 0.5) * 2 * IDLE_DRIFT + 0.25 * sin(tt * 3.1);
  const driftY = (noise(tt, 77) - 0.5) * 2 * IDLE_DRIFT + 0.25 * sin(tt * 2.3);
  const vx = constrain((sumX / people.length - width / 2) / (width / 2), -1, 1);
  const vy = 1 - 2 * closest;
  px = lerp(px, lerp(vx, constrain(driftX, -1, 1), idleBlend), CAM_FOLLOW);
  py = lerp(py, lerp(vy, constrain(driftY, -1, 1), idleBlend), 0.06);
  breatheCamera();
  updateCamera();

  // motion trails: fade the last frame into black
  noStroke();
  fill(0, map(mouseSpeed, 0, 30, TRAIL_CALM, TRAIL_FAST, true));
  rect(0, 0, width, height);

  updateForms();
  walkGrow();
  growMycelium();
  shrinkMycelium();
  updateHeart();
  drawRoots();
  drawPulses();
  drawSpores();
}

// ─────────────────────────────────────────────
// CAMERA — world: origin at the centre of the screen, y down, z toward you
// ─────────────────────────────────────────────

// the camera breathes while people move, and settles when they stop
function breatheCamera() {
  const awake = constrain(mouseSpeed / CAM_BREATH_WAKE, 0, 1);
  camLife = lerp(camLife, awake, awake > camLife ? 0.05 : 0.02);
  camPhase += CAM_BREATH_RATE * camLife;
}

function updateCamera() {
  // breath shape: quicker in-breath, longer out-breath, never quite regular
  const irregular = 0.85 + 0.3 * noise(camPhase * 0.3, 500);
  const br = sin(camPhase + 0.4 * sin(camPhase)) * irregular;
  const sway = noise(camPhase * 0.5, 900) - 0.5;
  // walking left/right: the camera moves along with you and swings round the
  // middle, so near and far parts shift against each other (perspective)
  camX = px * CAM_SHIFT * width;
  const yaw = -px * CAM_YAW + camLife * CAM_BREATH_SWAY * 2 * sway;
  const pitch = -py * CAM_PITCH + camLife * CAM_BREATH_SWAY * br;
  const roll = camLife * CAM_BREATH_ROLL * sin(camPhase * 0.5 + 1.3);
  dolly = camLife * CAM_BREATH_DOLLY * U * (0.5 + 0.5 * br);
  zoom = map(py, -1, 1, ZOOM_TOP, ZOOM_BOTTOM);
  cosY = cos(yaw); sinY = sin(yaw);
  cosP = cos(pitch); sinP = sin(pitch);
  cosR = cos(roll); sinR = sin(roll);
}

// world point -> screen (into P)
function project(x, y, z) {
  x -= camX;
  const x1 = x * cosY + z * sinY;
  const z1 = -x * sinY + z * cosY;
  const y1 = y * cosP - z1 * sinP;
  const z2 = y * sinP + z1 * cosP;
  const f = FOCAL * U;
  const s = (f / max(f - z2 - dolly, 1)) * zoom;
  const sx = x1 * s, sy = y1 * s;
  P.x = width / 2 + sx * cosR - sy * sinR;
  P.y = height / 2 + sx * sinR + sy * cosR;
  P.s = s;
}

// ─────────────────────────────────────────────
// GALAXIES — where they are, how they turn and swirl
// ─────────────────────────────────────────────

// the first galaxies of a life: stacked top to bottom, a little left and right
function makeForms() {
  forms = [];
  const vary = (a) => a * (1 + FORM_VARY * random(-1, 1));
  for (let k = 0; k < FORMS; k++) {
    const r = vary(FORM_R) * U * GAL_SIZE;
    forms.push(newForm(
      (FORMS > 1 ? (k % 2 ? 1 : -1) : 0) * random(0.05, 0.25) * width,
      ((k + 0.5) / FORMS - 0.5) * height * 0.92,
      random(-120, 60) * U,
      r, vary(GAL_WIND), FORM_SPIN * random(0.6, 1.4),
    ));
  }
}

function newForm(x, y, z, r, wind, spin) {
  const side = () => (random() < 0.5 ? -1 : 1);
  return {
    x, y, z, r,
    tilt: random(0.9, 1.3) * side(),  // seen at a slant, not edge-on
    wind: wind * side(),              // arms wind left or right
    spin: spin * side(),
    rot: random(TWO_PI),
    seed: random(1000),
    armPhase: random(),
    morph: 0, lean: 0, mt: 0,         // how much it is swirling right now
  };
}

// each galaxy turns slowly; someone walking past makes it swirl
function updateForms() {
  for (const f of forms) {
    f.rot += f.spin * (1 + mouseSpeed * 0.05);
    project(f.x, f.y, f.z);
    let want = 0, dir = 0;
    for (const p of people) {
      const pace = constrain(p.speed / WALK_FULL, 0, 1);
      const d = abs(p.x - P.x) / (MORPH_REACH * U);
      if (d >= 1) continue;
      const w = pace * (1 - d);
      if (w > want) { want = w; dir = Math.sign(p.dx || 0); }
    }
    f.morph += (want - f.morph) * (want > f.morph ? MORPH_RISE : MORPH_SETTLE);
    f.lean += (dir * want - f.lean) * (want > 0.05 ? 0.05 : MORPH_SETTLE);
    f.mt += 0.01 + 0.06 * f.morph;
  }
}

// a point on galaxy fi (its own coordinates) -> the world (into PW):
// swirl, then its own turn and tilt, then its place. PW.d: 0 = back, 1 = front
function placeWorld(fi, x, y, z) {
  const f = forms[fi];
  if (f.morph > 0.002 || abs(f.lean) > 0.002) {
    const m = f.morph;
    const rn = Math.hypot(x, z) / f.r;              // 0 at the core .. 1 at the rim
    const a = m * MORPH_TWIST * rn;                 // the rim swirls against the core
    const ca = Math.cos(a), sa = Math.sin(a);
    const xt = x * ca - z * sa;
    z = x * sa + z * ca;
    x = xt;
    const st = 1 + MORPH_STRETCH * m * Math.sin(f.mt);
    const rp = (1 + MORPH_RIPPLE * m * Math.sin(rn * 6 - f.mt * 2)) / Math.sqrt(st);
    y *= st;
    x *= rp;
    z *= rp;
    x += f.lean * MORPH_LEAN * ((1 - rn) / 2) ** 2 * f.r * 1.5; // leans your way
  }
  const cr = Math.cos(f.rot), sr = Math.sin(f.rot);
  const xr = x * cr + z * sr;
  const zr = -x * sr + z * cr;
  const ct = Math.cos(f.tilt), st = Math.sin(f.tilt);
  const yt = y * ct - zr * st;
  const zt = y * st + zr * ct;
  PW.x = xr + f.x; PW.y = yt + f.y; PW.z = zt + f.z;
  PW.d = constrain((zt + f.r) / (2 * f.r), 0, 1);
}

// a point on galaxy fi -> the screen (P), depth on the galaxy in PW.d
function place(fi, x, y, z) {
  placeWorld(fi, x, y, z);
  project(PW.x, PW.y, PW.z);
}

// grid point -> a point on a galaxy (into W). The grid is cut into one band
// per galaxy, top to bottom. Down a band goes out from the core to the rim,
// across goes once round. The further out, the more it is turned, so roots
// growing outward curve into spiral arms.
function toWorld(x, y) {
  const vAll = constrain(y / bh, 0, 0.99999) * FORMS;
  const fi = floor(vAll);
  const f = forms[fi];
  const v = vAll - fi;
  const rad = f.r * (0.02 + 0.98 * Math.pow(v, 0.85));
  const ang = (x / bw) * TWO_PI + f.wind * Math.log(1 + v * 8);
  const warp = GAL_WARP * f.r * (noise(Math.cos(ang) * v * 2 + f.seed, Math.sin(ang) * v * 2 + 5) - 0.5) * 2 * v;
  W.x = Math.cos(ang) * rad;
  W.y = -GAL_BULGE * f.r * Math.exp(-((v / 0.22) ** 2)) + warp;   // the core's dome, and a slight warp
  W.z = Math.sin(ang) * rad;
  W.f = fi;
}

// a screen point -> the grid point on the front of the galaxy under it
// (sample points are projected once a frame; the nearest one facing you wins)
function screenToGrid(sx, sy) {
  const SX = 40, SY = 70;
  if (pickFrame !== frameCount || !pickPts) {
    pickPts = new Float32Array(SX * SY * 3);
    for (let b = 0; b < SY; b++) {
      for (let a = 0; a < SX; a++) {
        toWorld(((a + 0.5) / SX) * bw, ((b + 0.5) / SY) * bh);
        place(W.f, W.x, W.y, W.z);
        const i = (b * SX + a) * 3;
        pickPts[i] = P.x; pickPts[i + 1] = P.y; pickPts[i + 2] = PW.d;
      }
    }
    pickFrame = frameCount;
  }
  let best = 0, bd = Infinity;
  for (let k = 0; k < SX * SY; k++) {
    const i = k * 3;
    const d = (pickPts[i] - sx) ** 2 + (pickPts[i + 1] - sy) ** 2 + (pickPts[i + 2] < 0.5 ? 1e7 : 0);
    if (d < bd) { bd = d; best = k; }
  }
  const a = best % SX, b = floor(best / SX);
  return { x: ((a + random()) / SX) * bw, y: ((b + random()) / SY) * bh };
}

// ─────────────────────────────────────────────
// GROWTH — roots steered by the hidden photo and the spiral arms
// ─────────────────────────────────────────────

function startMycelium() {
  bw = width + 2 * M;
  bh = height + 2 * M;
  cols = ceil(bw / CELL);
  rows = ceil(bh / CELL);
  grid = new Int32Array(cols * rows).fill(0);
  segCount = 0;
  rootAlpha = 1;
  tips = [];
  anchors = [];
  pulses = [];
  spores = [];
  sporing = false;
  totalSteps = 0;
  idleFrames = 0;
  lifeStart = millis();
  makeForms();
  buildGrowthMap();
  seedArms();
}

// every arm starts in its galaxy's core and grows outward (down its band)
function seedArms() {
  for (let fi = 0; fi < FORMS; fi++) {
    const f = forms[fi];
    for (let k = 0; k < GAL_ARMS; k++) {
      const x = ((f.armPhase + k / GAL_ARMS) % 1) * bw;
      const y = ((fi + 0.02) / FORMS) * bh;
      addTip(x, y, HALF_PI, random(16, 22));
      addTip(x + random(-20, 20), y + 4, HALF_PI + random(-0.3, 0.3), random(8, 12));
    }
  }
}

// the growth map, one value per grid cell (never drawn): the photo, plus a
// bright stripe down each band per arm, which winds into a spiral arm
function buildGrowthMap() {
  const g = createGraphics(cols, rows);
  g.pixelDensity(1);
  g.background(0);
  const s = max(cols / mapImg.width, rows / mapImg.height);  // cover the grid
  g.image(mapImg, (cols - mapImg.width * s) / 2, (rows - mapImg.height * s) / 2, mapImg.width * s, mapImg.height * s);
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
  for (let i = 0; i < m.length; i++) m[i] = constrain((m[i] - lo) / max(hi - lo, 0.001), 0, 1);

  for (let fi = 0; fi < FORMS; fi++) {
    const f = forms[fi];
    const r0 = floor((fi / FORMS) * rows), r1 = floor(((fi + 1) / FORMS) * rows);
    for (let cx = 0; cx < cols; cx++) {
      const u = cx / cols;
      let near = 1;
      for (let k = 0; k < GAL_ARMS; k++) {
        const d = abs(u - ((f.armPhase + k / GAL_ARMS) % 1));
        near = min(near, d, 1 - d);                  // wraps round the galaxy
      }
      const glow = GAL_ARM_PULL * Math.exp(-((near / GAL_ARM_WIDTH) ** 2));
      for (let cy = r0; cy < r1; cy++) {
        const i = cy * cols + cx;
        m[i] = max(m[i] * 0.6, glow);
      }
    }
  }
  // soften, so strands can "feel" a vein nearby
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

function addTip(x, y, a, w, feather = false, sprout = false, last = -1) {
  if (tips.length >= MAX_TIPS) return;
  tips.push({
    x, y, a, home: a, w, id: nextId++, steps: 0,
    feather, life: feather ? floor(random(3, 10)) : Infinity, sprout,
    last,                                           // its newest segment, so pulses can follow the root
  });
}

// everyone the RealSense sees (from above: x = where along the screen,
// y = how close to the screen), matched to the nearest person of the last
// frame, so speed and direction carry over
function updatePeople() {
  const now = [];
  const blobs = poster.blobs;
  if (blobs && blobs.length) {
    for (const b of blobs) {
      now.push({ x: b.x <= 1.5 ? b.x * width : b.x, y: b.y <= 1.5 ? b.y * height : b.y });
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
    p.dx = best ? lerp(best.dx, p.x - best.x, 0.3) : 0;   // walking left (-) or right (+)
    p.close = constrain(NEAR_IS_TOP ? 1 - p.y / height : p.y / height, 0, 1);
  }
  people = now;
}

// walking by sprouts roots all over the galaxy in front of you, more the
// faster and closer you walk
function walkGrow() {
  if (sporing) return;
  for (const p of people) {
    const pace = constrain(p.speed / WALK_FULL, 0, 1);
    if (random() < WALK_SPROUT * pace * (0.4 + 0.6 * p.close)) {
      const b = screenToGrid(p.x + random(-WALK_COLUMN, WALK_COLUMN) * U, random(0.05, 0.95) * height);
      addTip(b.x, b.y, random(TWO_PI), random(2, 5) * (0.6 + 0.8 * p.close), false, true);
      idleFrames = 0;
    }
  }
}

function growMycelium() {
  if (sporing) return;
  // still: nothing grows (and the life time stands still too)
  if (activity < MOVE_STILL) {
    lifeStart += deltaTime;
    return;
  }
  // everything shrank away: start again from the cores
  if (segCount === 0 && tips.length === 0) seedArms();

  // old enough, or everything has stopped growing: the roots turn into spores
  if (tips.length === 0) idleFrames++;
  if (idleFrames > 240 || millis() - lifeStart > LIFE_TIME * 1000) {
    releaseSpores();
    return;
  }

  // the strip in front of each person (in grid coordinates)
  const lanes = people.map((p) => {
    const e = screenToGrid(p.x, EYE_Y * height);
    return { x: e.x, y: e.y, half: WALK_COLUMN * U * 1.5 };
  });

  // keep the network alive: new side shoots from existing strands (preferring
  // bright parts of the map) until it is full
  const full = totalSteps > (bw * bh) / 30 || segCount > MAX_SEGS * 0.85;
  if (!full && tips.length < 40 && anchors.length > 0) {
    let an = random(anchors);
    for (let k = 0; k < 3; k++) {
      const o = random(anchors);
      if (mapAt(o.x, o.y) > mapAt(an.x, an.y)) an = o;
    }
    const side = random() < 0.5 ? -1 : 1;
    addTip(an.x, an.y, an.a + side * random(0.6, 1.4), max(1.5, an.w * 0.6), false, false, an.seg);
  }

  // the more movement, the faster everything grows
  const boost = lerp(0.3, GROW_MOVE, activity);
  for (let i = tips.length - 1; i >= 0; i--) {
    const t = tips[i];
    const lane = lanes.find((l) => abs(t.x - l.x) < l.half) || null;
    // the map sets the pace: fast on bright veins, slow in the dark; in front of someone, fast
    const pace = (lane ? NEAR_GROW : GROW_SPEED * (0.25 + 1.5 * mapAt(t.x, t.y))) * boost;
    // whole steps this frame, plus maybe one more
    let n = floor(pace) + (random() < pace % 1 ? 1 : 0);
    const target = lane && !t.sprout ? atan2(lane.y - t.y, lane.x - t.x) : null;
    while (n-- > 0) {
      if (!growTip(t, target)) { tips.splice(i, 1); break; }
    }
  }
}

// still: the roots slowly shrink back, the youngest steps first
function shrinkMycelium() {
  if (sporing || activity >= MOVE_STILL || segCount === 0) { shrinkDebt = 0; return; }
  shrinkDebt += max(SHRINK_MIN, segCount * SHRINK_RATE) * (deltaTime / 1000);
  const n = min(segCount, floor(shrinkDebt));
  if (n === 0) return;
  shrinkDebt -= n;
  segCount -= n;
  totalSteps = max(0, totalSteps - n);
  // tips, branch points and pulses on roots that are gone, go too
  tips = tips.filter((t) => t.last < segCount);
  anchors = anchors.filter((a) => a.seg < segCount);
  pulses = pulses.filter((q) => q.seg < segCount);
  if (segCount === 0) grid.fill(0);   // all gone: free the space for new roots
}

// one step of a growing tip; returns false when it dies
function growTip(t, target) {
  // wander, but keep pulling back toward its own direction (no circles)
  t.a += (noise(t.x * 0.01, t.y * 0.01, t.id * 0.37) - 0.5) * 0.35;
  let back = t.home - t.a;
  back = atan2(sin(back), cos(back));
  t.a += back * 0.025;

  // follow the map: feel left and right, turn toward the brighter side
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
  let nx = t.x + cos(t.a) * step;
  const ny = t.y + sin(t.a) * step;
  // the grid wraps round the galaxy, so roots can grow all the way round
  if (nx < 0) { nx += bw; t.x += bw; }
  else if (nx >= bw) { nx -= bw; t.x -= bw; }
  // never cross to another galaxy (that would be a straight line through space)
  const bandOf = (yy) => floor(constrain(yy / bh, 0, 0.99999) * FORMS);
  if (bandOf(ny) !== bandOf(t.y)) return false;

  const cx = floor(nx / CELL), cy = floor(ny / CELL);
  if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) return false;

  // fuse into another strand (makes the net-like loops)
  const owner = grid[cy * cols + cx];
  const fused = t.steps > 10 && owner !== 0 && owner !== t.id && random() < 0.5;

  const si = gridSegment(t.x, t.y, nx, ny, t.w, t.last);
  if (si < 0) return false;
  t.last = si;
  markGrid(nx, ny, t.w, t.id);

  t.x = nx;
  t.y = ny;
  t.steps++;
  t.w *= 0.998;
  totalSteps++;
  if (fused) return false;

  // feather shoots are short and do not branch further
  if (t.feather) return t.steps < t.life;

  if (t.steps % 8 === 0) anchors.push({ x: t.x, y: t.y, a: t.a, w: t.w, seg: t.last });

  // strands starve in the dark parts of the map
  const here = mapAt(t.x, t.y);
  if (t.steps > 20 && here < 0.12 && random() < 0.04) return false;

  // branch, more often on bright veins
  if (t.w > 1.1 && t.steps > 4 && random() < 0.04 + 0.08 * here) {
    const side = random() < 0.5 ? -1 : 1;
    addTip(t.x, t.y, t.a + side * random(0.35, 0.8), t.w * 0.7, false, t.sprout, t.last);
    t.w *= 0.9;
  }

  // thin ends grow feathery side shoots, like frost
  if (t.w < 2.2 && random() < FEATHER) {
    const side = random() < 0.5 ? -1 : 1;
    addTip(t.x, t.y, t.a + side * random(0.5, 1.1), max(0.7, t.w * 0.7), true, false, t.last);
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

// store a root segment on galaxy fi (its own coordinates); returns its number or -1
function storeSeg(fi, x0, y0, z0, x1, y1, z1, w, prev = -1) {
  if (segCount >= MAX_SEGS) return -1;
  // only short, organic steps: a long one would look like a straight line
  if (Math.hypot(x1 - x0, y1 - y0, z1 - z0) > MAX_STEP * U) return -1;
  const i = segCount * 7;
  segs[i] = x0; segs[i + 1] = y0; segs[i + 2] = z0;
  segs[i + 3] = x1; segs[i + 4] = y1; segs[i + 5] = z1;
  segs[i + 6] = w;
  segForm[segCount * 2] = fi;
  segForm[segCount * 2 + 1] = fi;
  segPrev[segCount] = prev;
  segStep[segCount] = prev >= 0 ? segStep[prev] + 1 : 0;
  return segCount++;
}

// store a root segment between two grid points
function gridSegment(x0, y0, x1, y1, w, prev) {
  toWorld(x0, y0);
  const a = [W.x, W.y, W.z], fa = W.f;
  toWorld(x1, y1);
  if (W.f !== fa) return -1;
  return storeSeg(fa, ...a, W.x, W.y, W.z, w, prev);
}

// ─────────────────────────────────────────────
// DRAWING THE ROOTS — in perspective, grouped by width and shade, so the
// whole network costs only a few stroke calls
// ─────────────────────────────────────────────

function drawRoots() {
  const ctx = drawingContext;
  const paths = new Map();
  const wave = ROOT_BREATH * U;

  for (let k = 0; k < segCount; k++) {
    const i = k * 7;
    // roots slowly rise and sink with the breath
    const z0 = segs[i + 2] + wave * sin(breathPhase * 0.7 + segs[i + 1] * 0.01);
    const z1 = segs[i + 5] + wave * sin(breathPhase * 0.7 + segs[i + 4] * 0.01);
    place(segForm[k * 2], segs[i], segs[i + 1], z0);
    const x0 = P.x, y0 = P.y, s0 = P.s, d0 = PW.d;
    place(segForm[k * 2 + 1], segs[i + 3], segs[i + 4], z1);

    // the heartbeat reaches this spot a little later the further out along its root it is
    const h = heart(heartPhase - segStep[k] * HEART_TRAVEL);
    const w = segs[i + 6] * (s0 + P.s) * 0.5 * (1 + HEART_SWELL * h);
    const wi = min(24, round(w * 2));               // width in half pixels
    // ten steps from the back of the galaxy (0) to its front (9)
    const shade = min(ROOT_DARK.length - 1, floor(Math.pow((d0 + PW.d) * 0.5, 1.3) * ROOT_DARK.length));
    const beat = min(4, floor(h * 5));              // how bright the beat makes it (0..4)
    const key = beat * 1000 + shade * 100 + wi;

    let path = paths.get(key);
    if (!path) { path = new Path2D(); paths.set(key, path); }
    path.moveTo(x0, y0);
    path.lineTo(P.x, P.y);
  }

  ctx.save();
  ctx.globalAlpha = rootAlpha;
  ctx.lineCap = 'round';
  // back first, front last, so the front lies on top
  const order = [...paths].sort((a, b) => (floor(a[0] / 100) % 10) - (floor(b[0] / 100) % 10));
  for (const [key, path] of order) {
    const beat = floor(key / 1000), shade = floor(key / 100) % 10, wi = key % 100;
    const base = ROOT_DARK[shade];
    // a beat brightens the roots, but the ones at the back stay dark
    const g = round(base * lerp(HEART_DIM, 1, beat / 4) + (255 - base) * 0.5 * (beat / 4) * (base / 255));
    ctx.strokeStyle = `rgb(${g},${g},${g})`;
    ctx.lineWidth = max(0.4, wi / 2);
    ctx.stroke(path);
  }

  // the growing tips glow a little
  ctx.fillStyle = '#fff';
  for (const t of tips) {
    toWorld(t.x, t.y);
    place(W.f, W.x, W.y, W.z + wave * sin(breathPhase * 0.7 + W.y * 0.01));
    ctx.beginPath();
    ctx.arc(P.x, P.y, (t.feather ? 0.8 : 1 + t.w * 0.25) * P.s, 0, TWO_PI);
    ctx.fill();
  }
  ctx.restore();
}

// ─────────────────────────────────────────────
// HEARTBEAT AND PULSES — little circles of light running back along the roots
// ─────────────────────────────────────────────

// one heartbeat over a beat (phase 0..1): a strong "lub", a softer "dub"
function heart(phase) {
  const f = phase - Math.floor(phase);
  const lub = Math.exp(-f * 14);
  const dub = f > 0.28 ? 0.7 * Math.exp(-(f - 0.28) * 14) : 0;
  return min(1, lub + dub);
}

function addPulse() {
  if (pulses.length < MAX_PULSES) pulses.push({ seg: floor(random(segCount)), u: 1, age: 0 });
}

// the heart beats faster while people move; every beat sends pulses off
function updateHeart() {
  const bpm = min(HEART_MAX_BPM, HEART_BPM + mouseSpeed * HEART_RUSH);
  heartPhase += (deltaTime / 1000) * (bpm / 60);
  const beat = floor(heartPhase);
  if (beat === lastBeat) return;
  lastBeat = beat;
  if (!sporing && segCount > 0) for (let k = 0; k < HEART_PULSES; k++) addPulse();
}

function drawPulses() {
  if (sporing || segCount === 0) return;
  // new pulses on random roots (several per frame while people move a lot)
  for (let born = PULSE_RATE + mouseSpeed * PULSE_MOVE; born > 0; born -= 1) if (random() < born) addPulse();

  const ctx = drawingContext;
  const wave = ROOT_BREATH * U;
  ctx.save();
  ctx.fillStyle = '#fff';
  for (let p = pulses.length - 1; p >= 0; p--) {
    const q = pulses[p];
    q.age++;
    // travel backward along the root, hopping to the segment it grew from
    q.u -= PULSE_SPEED;
    while (q.u < 0 && q.seg >= 0) {
      q.seg = segPrev[q.seg];
      q.u += 1;
    }
    if (q.seg < 0 || q.age > 600) { pulses.splice(p, 1); continue; }

    // both ends on their galaxy, then the spot in between (breathing with the roots)
    const i = q.seg * 7;
    placeWorld(segForm[q.seg * 2], segs[i], segs[i + 1], segs[i + 2] + wave * sin(breathPhase * 0.7 + segs[i + 1] * 0.01));
    const ax = PW.x, ay = PW.y, az = PW.z, ad = PW.d;
    placeWorld(segForm[q.seg * 2 + 1], segs[i + 3], segs[i + 4], segs[i + 5] + wave * sin(breathPhase * 0.7 + segs[i + 4] * 0.01));
    project(lerp(ax, PW.x, q.u), lerp(ay, PW.y, q.u), lerp(az, PW.z, q.u));
    const fade = min(1, q.age / 12) * rootAlpha * (0.08 + 0.92 * Math.pow(lerp(ad, PW.d, q.u), 1.5)); // dim at the back
    const r = max(0.8, PULSE_SIZE * P.s * (0.8 + 0.2 * sin(q.age * 0.3)));
    // soft glow, then a bright core
    ctx.globalAlpha = 0.18 * fade;
    ctx.beginPath();
    ctx.arc(P.x, P.y, r * 2.6, 0, TWO_PI);
    ctx.fill();
    ctx.globalAlpha = 0.9 * fade;
    ctx.beginPath();
    ctx.arc(P.x, P.y, r, 0, TWO_PI);
    ctx.fill();
  }
  ctx.restore();
}

// ─────────────────────────────────────────────
// SPORES — the end of a life: the roots break up into spores that drift off
// into the dark, then everything starts again
// ─────────────────────────────────────────────

function releaseSpores() {
  sporing = true;
  sporeStart = millis();
  tips = [];
  pulses = [];
  spores = [];
  if (segCount === 0) { startMycelium(); return; }
  for (let k = 0; k < min(SPORE_COUNT, segCount); k++) {
    // a random point on a random root
    const sg = floor(random(segCount)), i = sg * 7, u = random();
    placeWorld(segForm[sg * 2], lerp(segs[i], segs[i + 3], u), lerp(segs[i + 1], segs[i + 4], u), lerp(segs[i + 2], segs[i + 5], u));
    spores.push({
      x: PW.x, y: PW.y, z: PW.z,
      vx: random(-0.5, 0.5) * U, vy: random(-0.5, 0.5) * U, vz: 0,
      delay: random(ROOT_DISSOLVE),   // they don't all let go at once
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

  const far = SPORE_FAR * U;
  const BANDS = 6;
  const paths = [];
  for (let b = 0; b < BANDS; b++) paths.push(new Path2D());
  for (const s of spores) {
    if (age < s.delay) continue;
    const t = age - s.delay;
    // swirl like dust in a draught, drift together, and get pulled off into the dark
    s.vx += (noise(s.seed, t * 0.6) - 0.5) * 0.8 * U - s.x * 0.0015;
    s.vy += (noise(s.seed + 50, t * 0.6) - 0.5) * 0.8 * U - s.y * 0.0015;
    s.vz -= SPORE_PULL * U * (0.5 + s.size);
    s.vx *= 0.96; s.vy *= 0.96;
    s.x += s.vx; s.y += s.vy; s.z += s.vz;
    if (s.z < -far) continue;
    project(s.x, s.y, s.z);
    const r = max(0.5, SPORE_SIZE * s.size * P.s);
    // bright up close, fading into the distance, flaring up as it lets go
    const a = (1 - constrain(-s.z / far, 0, 1)) * min(1, t * 3);
    paths[min(BANDS - 1, floor(a * BANDS))].rect(P.x - r / 2, P.y - r / 2, r, r);
  }
  const ctx = drawingContext;
  ctx.save();
  for (let b = 0; b < BANDS; b++) {
    ctx.fillStyle = `rgba(255,255,255,${(b + 0.5) / BANDS})`;
    ctx.fill(paths[b]);
  }
  ctx.restore();
}
