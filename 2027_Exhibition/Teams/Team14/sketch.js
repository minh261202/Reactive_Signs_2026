// MYCELIUM GALAXIES — black & white
// Galaxies: a few invisible spiral galaxies, stacked top to bottom, each slowly
//   turning its own way. They are never drawn: you only see them through the
//   roots, which grow out of a bright domed core and curve into spiral arms,
//   bright where they face you and dark around the back.
// Bridges: organic roots slowly grow from one galaxy to the next and connect
//   them. Where a bridge connects, a new small galaxy is born on it and grows
//   its own arms.
// Cluster room: slowly, over a life, roots reach out from the galaxies to
//   the invisible walls, ceiling, floor and back of a room and tangle up
//   there, until everything is wrapped in one big cluster of roots: a room.
// Roots: a hidden photo (images/mycelium-map.jpg) steers the growth; strands
//   seek its bright parts and die off in the dark. Thin ends grow feathery side
//   shoots. Roots never cross from one galaxy to another in a straight line.
// Heartbeat: the roots beat slowly like a heart (lub-dub): they swell and light
//   up, the beat running out along each root, and every beat sends little
//   circles of light back through them.
// Life cycle: after LIFE_TIME the roots dissolve into spores that drift off into
//   the dark; then everything grows again with new galaxies.
// People (RealSense above the room, the mouse when no camera runs):
//   walking by     -> roots sprout on the galaxy in front of you, and that
//                     galaxy swirls and leans your way, then settles back
//   standing still -> thick roots sprout at eye height in front of you
//   left / right   -> the camera turns;  coming close -> it tilts and zooms in
// When nobody moves for a while, the camera drifts slowly by itself.
// Click to plant roots.   Keys:  R = restart   S = save PNG

// ── settings ──
// camera
const CAM_YAW = 0.32;        // how far the camera turns left/right (radians)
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
const GROW_SPEED = 0.2;      // 0..1, how fast the roots grow on their own
const NEAR_GROW = 0.6;       // growth steps per frame for roots in front of a person
const MAX_TIPS = 500;        // max growing tips at once
const MAP_STEER = 0.9;       // how strongly strands follow the hidden photo
const FEATHER = 0.18;        // chance per step that a thin end grows a feather shoot
const ROOT_BREATH = 14;      // how far the roots rise and sink with the breath
const MAX_STEP = 24;         // longest a single root step may be (px); longer would look like a straight line
const MAX_SEGS = 60000;      // max root segments (keeps drawing fast)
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
// bridges between galaxies
const BRIDGES = 3;           // bridges between two neighbouring galaxies
const BRIDGE_EVERY = 7;      // seconds between new bridges
const BRIDGE_GROW = 0.004;   // how fast a bridge grows across (part of the way per frame)
const BRIDGE_WAVE = 0.12;    // how much a bridge wavers and curls (part of its length)
const BRIDGE_SAG = 0.08;     // how much it sags (part of its length)
const BRIDGE_WIDTH = 2.8;    // thickness where it starts (px); it thins toward the other end
const BRIDGE_FIBERS = 6;     // little side fibres along a bridge
// new galaxies, born where a bridge connects
const NEW_GALAXIES = 4;      // most new galaxies per life (0 = none)
const NEW_GAL_SIZE = 0.55;   // size compared to the first galaxies
const NEW_GAL_SPEED = 0.6;   // how fast a new galaxy grows its arms (steps per frame)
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
// cluster room: roots slowly grow out to the walls of a room and tangle there
const ROOM_TIME = 150;       // seconds until the room grows at full speed (it starts slowly)
const ROOM_W = 1.15;         // room width (times the screen width)
const ROOM_H = 1.1;          // room height (times the screen height)
const ROOM_FRONT = 150;      // where the room starts, toward you (px)
const ROOM_DEPTH = 900;      // how deep the room goes back (px)
const ROOM_THICK = 70;       // how thick the tangle on the walls is (px)
const ROOM_SPAWN = 0.25;     // new roots per frame heading for the walls (at full speed)
const ROOM_TIPS = 70;        // most room roots growing at once
const ROOM_SEGS = 26000;     // most root steps the room may have
const ROOM_SPEED = 0.5;      // how fast room roots grow (steps per frame)
// life cycle
const LIFE_TIME = 240;       // seconds the roots grow before they turn into spores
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
const EYE_Y = 0.35;          // where a standing person's roots sprout (part of the height from the top)
const DWELL_START = 700;     // ms a person must stand still before roots sprout in front of them
const DWELL_RADIUS = 25;     // how still a person must be (px) to count as standing
const DWELL_MAX_W = 12;      // thickest root a long stand can grow

// ── state ──
let mapImg;                  // hidden growth photo
let gmap;                    // its brightness per grid cell, 0..1
let U = 1;                   // world unit, scales with the canvas
// people and camera
let people = [];             // everyone the camera sees: x, closeness, speed, direction, standing time
let mouseSpeed = 0;          // smoothed movement of the fastest person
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
const P = { x: 0, y: 0, s: 1 };         // result of project(): screen x, y and scale
const PW = { x: 0, y: 0, z: 0, d: 0 };  // result of placeWorld(): world point, depth on its galaxy (0 back .. 1 front)
const W = { x: 0, y: 0, z: 0, f: 0 };   // result of toWorld(): point on a galaxy, and which one
// galaxies
let forms = [];              // the galaxies: place, size, tilt, turn, arms, how much they swirl
let bridges = [];            // roots joining neighbouring galaxies
let lastBridge = 0;
let roomFi = -1;             // the room's place in forms
let roomTips = [];           // roots growing out to the walls and tangling there
let roomSegs = 0;
let growers = [];            // new galaxies still growing their arms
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
let startFrame = 0;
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
  px = lerp(px, lerp(vx, constrain(driftX, -1, 1), idleBlend), 0.06);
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
  updateHeart();
  growNewGalaxies();
  growRoom();
  drawRoots();
  drawBridges();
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
    if (f.kind === 'room') continue;   // the room stays put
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

// a point on a new galaxy's disc: radius and angle -> its own coordinates,
// with the dome of the core in the middle
function galPoint(f, rad, ang) {
  const v = rad / f.r;
  return [Math.cos(ang) * rad, -GAL_BULGE * f.r * Math.exp(-((v / 0.22) ** 2)), Math.sin(ang) * rad];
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
  bridges = [];
  growers = [];
  roomTips = [];
  roomSegs = 0;
  spores = [];
  sporing = false;
  totalSteps = 0;
  idleFrames = 0;
  startFrame = frameCount;
  lifeStart = lastBridge = millis();
  makeForms();
  makeRoom();
  buildGrowthMap();

  // every arm starts in its galaxy's core and grows outward (down its band)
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
// frame, so speed, direction and standing time carry over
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

// walking by sprouts roots all over the galaxy in front of you, more the
// faster and closer you walk. Standing still grows thick roots at eye height.
function walkGrow() {
  if (sporing) return;
  const someone = poster.blobs && poster.blobs.length > 0;
  for (const p of people) {
    const pace = constrain(p.speed / WALK_FULL, 0, 1);
    if (random() < WALK_SPROUT * pace * (0.4 + 0.6 * p.close)) {
      const b = screenToGrid(p.x + random(-WALK_COLUMN, WALK_COLUMN) * U, random(0.05, 0.95) * height);
      addTip(b.x, b.y, random(TWO_PI), random(2, 5) * (0.6 + 0.8 * p.close), false, true);
      idleFrames = 0;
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
      const b = screenToGrid(sx, sy);
      addTip(b.x + random(-4, 4), b.y + random(-4, 4), random(TWO_PI), min(DWELL_MAX_W, 2 + held / 500), false, true);
      idleFrames = 0;
    }
  }
}

function growMycelium() {
  if (sporing) return;
  // old enough, or everything has stopped growing: the roots turn into spores
  if (tips.length === 0 && roomTips.length === 0 && roomProgress() >= 1) idleFrames++;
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
    addTip(an.x, an.y, an.a + side * random(0.6, 1.4), max(1.5, an.w * 0.6), false, false, an.seg);
  }

  for (let i = tips.length - 1; i >= 0; i--) {
    const t = tips[i];
    const lane = lanes.find((l) => abs(t.x - l.x) < l.half) || null;
    // the map sets the pace: fast on bright veins, slow in the dark; in front of someone, fast
    const pace = GROW_SPEED * (0.25 + 1.5 * mapAt(t.x, t.y));
    if (random() >= (lane ? NEAR_GROW : pace)) continue;
    if (!growTip(t, lane && !t.sprout ? atan2(lane.y - t.y, lane.x - t.x) : null)) tips.splice(i, 1);
  }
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
// BRIDGES — every few seconds a root grows from the rim of one galaxy to the
// nearest root on the next. Never straight: it wavers and curls, sags a little
// and puts out small side fibres. Both ends are held by real roots, so it
// stretches and bends as the galaxies turn and swirl.
// ─────────────────────────────────────────────

// roots on the outer part of galaxy fi
function rimSegments(fi, count) {
  const out = [];
  const f = forms[fi];
  for (let k = 0; k < count * 20 && out.length < count; k++) {
    const sg = floor(random(segCount));
    const i = sg * 7;
    if (segForm[sg * 2 + 1] === fi && Math.hypot(segs[i + 3], segs[i + 5]) / f.r > 0.65) out.push(sg);
  }
  return out;
}

// the far end of root segment sg, in the world (into PW)
function segEnd(sg) {
  const i = sg * 7;
  placeWorld(segForm[sg * 2 + 1], segs[i + 3], segs[i + 4], segs[i + 5]);
}

function startBridge() {
  if (FORMS < 2 || segCount === 0) return;
  // the neighbouring pair with the fewest bridges so far
  let fa = -1, fewest = Infinity;
  for (let k = 0; k < FORMS - 1; k++) {
    const c = bridges.filter((b) => b.fa === k).length;
    if (c < BRIDGES && c < fewest) { fewest = c; fa = k; }
  }
  if (fa < 0) return;
  const A = rimSegments(fa, 25), B = rimSegments(fa + 1, 25);
  if (!A.length || !B.length) return;              // not grown far enough yet
  // of a few candidates, the two roots closest to each other right now
  let best = null, bd = Infinity;
  for (const a of A) {
    segEnd(a);
    const ax = PW.x, ay = PW.y, az = PW.z;
    for (const b of B) {
      segEnd(b);
      const d = Math.hypot(PW.x - ax, PW.y - ay, PW.z - az);
      if (d < bd) { bd = d; best = [a, b]; }
    }
  }
  if (random() < 0.5) best.reverse();             // grows from either side
  bridges.push({
    fa, a: best[0], b: best[1], grow: 0, born: false, seed: random(1000),
    fibers: Array.from({ length: BRIDGE_FIBERS }, () => ({ t: random(0.1, 0.9), side: random(TWO_PI), len: random(0.03, 0.07), seed: random(1000) })),
  });
}

function drawBridges() {
  if (!sporing && millis() - lastBridge > BRIDGE_EVERY * 1000) {
    lastBridge = millis();
    startBridge();
  }
  if (!bridges.length) return;

  const ctx = drawingContext;
  const tm = millis() * 0.00008;
  const h = heart(heartPhase);
  const N = 48;
  ctx.save();
  ctx.globalAlpha = rootAlpha;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const br of bridges) {
    if (br.a >= segCount || br.b >= segCount) continue;
    br.grow = min(1, br.grow + BRIDGE_GROW * (1 + mouseSpeed * 0.05));
    segEnd(br.a);
    const ax = PW.x, ay = PW.y, az = PW.z, ad = PW.d;
    segEnd(br.b);
    const dx = PW.x - ax, dy = PW.y - ay, dz = PW.z - az, bd = PW.d;
    const L = Math.hypot(dx, dy, dz) || 1;
    // two directions across the bridge to waver in
    let n1x = dy, n1y = -dx;
    let nl = Math.hypot(n1x, n1y) || 1;
    n1x /= nl; n1y /= nl;
    let n2x = -dz * n1y, n2y = dz * n1x, n2z = dx * n1y - dy * n1x;
    nl = Math.hypot(n2x, n2y, n2z) || 1;
    n2x /= nl; n2y /= nl; n2z /= nl;
    const wob = (sd, t) => (noise(sd, t * 2.5, tm) - 0.5) * 2 + 0.4 * (noise(sd + 31, t * 9, tm * 2) - 0.5) * 2;
    // a point along the bridge (t = 0..1), in the world; the ends stay on their roots
    const at = (t) => {
      const env = Math.sin(PI * t);
      const o1 = env * L * BRIDGE_WAVE * wob(br.seed, t);
      const o2 = env * L * BRIDGE_WAVE * wob(br.seed + 50, t);
      return [
        ax + dx * t + n1x * o1 + n2x * o2,
        ay + dy * t + n1y * o1 + n2y * o2 + env * L * BRIDGE_SAG,
        az + dz * t + n2z * o2,
      ];
    };
    const shade = (t) => {
      const d = lerp(ad, bd, t);
      const g = round(ROOT_DARK[min(ROOT_DARK.length - 1, floor(Math.pow(d, 1.3) * ROOT_DARK.length))] * lerp(HEART_DIM, 1, h));
      ctx.strokeStyle = `rgb(${g},${g},${g})`;
    };

    // the bridge, as far as it has grown, thinning toward its end
    let prev = null;
    for (let j = 0; j <= N; j++) {
      const t = (j / N) * br.grow;
      project(...at(t));
      if (prev) {
        shade(t);
        ctx.lineWidth = max(0.5, BRIDGE_WIDTH * U * P.s * (1 - 0.55 * t) * (1 + HEART_SWELL * h));
        ctx.beginPath();
        ctx.moveTo(prev[0], prev[1]);
        ctx.lineTo(P.x, P.y);
        ctx.stroke();
      }
      prev = [P.x, P.y];
    }
    if (br.grow < 1) {
      // the growing tip glows
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(prev[0], prev[1], 1.5 * P.s, 0, TWO_PI);
      ctx.fill();
    } else if (!br.born) {
      // connected: a new galaxy is born in the middle of the bridge
      br.born = true;
      bornGalaxy(...at(0.5));
    }

    // little side fibres, curling off where the bridge has grown
    ctx.lineWidth = max(0.4, 0.7 * U);
    for (const fb of br.fibers) {
      if (fb.t > br.grow) continue;
      let [x, y, z] = at(fb.t);
      let a = fb.side;
      shade(fb.t);
      ctx.beginPath();
      project(x, y, z);
      ctx.moveTo(P.x, P.y);
      const stepL = (L * fb.len) / 6;
      for (let k = 0; k < 6; k++) {
        a += (noise(fb.seed, k * 0.4, tm) - 0.5) * 1.6;  // curls as it goes
        x += (n1x * Math.cos(a) + n2x * Math.sin(a)) * stepL;
        y += (n1y * Math.cos(a) + n2y * Math.sin(a)) * stepL;
        z += n2z * Math.sin(a) * stepL;
        project(x, y, z);
        ctx.lineTo(P.x, P.y);
      }
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ─────────────────────────────────────────────
// NEW GALAXIES — born where a bridge connects. A small bright core grows its
// own spiral arms (in its own disc, not on the grid), branching as they go.
// Their roots are ordinary roots: they turn, swirl, beat, pulse and dissolve.
// ─────────────────────────────────────────────

function bornGalaxy(x, y, z) {
  if (sporing || forms.length - FORMS - 1 >= NEW_GALAXIES || forms.length >= 255) return;
  const r = FORM_R * U * GAL_SIZE * NEW_GAL_SIZE * random(0.8, 1.2);
  const f = newForm(x, y, z, r, GAL_WIND * random(0.8, 1.2), FORM_SPIN * random(0.8, 1.8));
  forms.push(f);
  // every arm starts in the core
  const tips = [];
  for (let k = 0; k < GAL_ARMS; k++) {
    const a = (f.armPhase + k / GAL_ARMS) * TWO_PI;
    tips.push({ rad: 0.03 * r, ang: a, w: 7, last: -1, id: random(1000), drift: 0 });
    tips.push({ rad: 0.03 * r, ang: a, w: 4, last: -1, id: random(1000), drift: random(-0.03, 0.03) });
  }
  growers.push({ fi: forms.length - 1, tips });
}

function growNewGalaxies() {
  if (sporing) return;
  const step = 2.5 * U;
  for (let g = growers.length - 1; g >= 0; g--) {
    const gr = growers[g];
    const f = forms[gr.fi];
    for (let k = gr.tips.length - 1; k >= 0; k--) {
      const t = gr.tips[k];
      if (random() > NEW_GAL_SPEED) continue;
      // outward, winding round into an arm, wandering a little
      const nr = t.rad + step;
      const na = t.ang + f.wind * (step / max(nr, 0.08 * f.r)) * 0.35
        + (noise(t.id, nr * 0.02) - 0.5) * 0.12 + t.drift;
      t.drift *= 0.97;                               // a side shoot veers off, then follows the arm
      t.last = storeSeg(gr.fi, ...galPoint(f, t.rad, t.ang), ...galPoint(f, nr, na), t.w, t.last);
      t.rad = nr; t.ang = na;
      t.w *= 0.994;
      // branch now and then, more often near the rim; the shoot starts on its root (no gap)
      if (t.last >= 0 && gr.tips.length < 60 && random() < 0.03 + 0.05 * (nr / f.r)) {
        gr.tips.push({ rad: nr, ang: na, w: t.w * 0.65, last: t.last, id: random(1000), drift: random(0.02, 0.05) * (random() < 0.5 ? -1 : 1) });
        t.w *= 0.9;
      }
      if (t.last < 0 || nr > f.r || t.w < 0.6) gr.tips.splice(k, 1);
    }
    if (!gr.tips.length) growers.splice(g, 1);
  }
}

// ─────────────────────────────────────────────
// CLUSTER ROOM — slowly, roots leave the galaxies and wander out to the
// walls, ceiling, floor and back wall of an invisible room. There they keep
// to the walls but lift off and tangle, so the walls fill up with one big
// cluster of roots. The front stays open, toward you. Ordinary roots: they
// beat, pulse and dissolve; the back wall is darkest.
// ─────────────────────────────────────────────

// the room is a form too, standing still: its own coordinates are the world's,
// moved so the middle of its depth is 0 (so the back is dark, the front bright)
function makeRoom() {
  const front = ROOM_FRONT * U, back = -ROOM_DEPTH * U;
  const f = newForm(0, 0, (front + back) / 2, (front - back) / 2, 0, 0);
  f.kind = 'room';
  f.tilt = 0; f.rot = 0; f.spin = 0;
  forms.push(f);
  roomFi = forms.length - 1;
}

// 0 .. 1: how far the life has come toward the full room
function roomProgress() {
  return constrain((millis() - lifeStart) / (ROOM_TIME * 1000), 0, 1);
}

// the nearest wall to a point in the room: [distance, outward direction x, y, z]
function nearestWall(x, y, z) {
  const f = forms[roomFi];
  const RW = (width * ROOM_W) / 2, RH = (height * ROOM_H) / 2;
  const walls = [
    [x + RW, -1, 0, 0], [RW - x, 1, 0, 0],
    [y + RH, 0, -1, 0], [RH - y, 0, 1, 0],
    [z + f.r, 0, 0, -1],
  ];
  let best = walls[0];
  for (const w of walls) if (w[0] < best[0]) best = w;
  return best;
}

function addRoomTip(x, y, z, w, last) {
  if (roomTips.length >= ROOM_TIPS) return;
  const n = nearestWall(x, y, z);
  roomTips.push({ x, y, z, d: [n[1], n[2], n[3]], w, last, id: random(1000), steps: 0 });
}

function growRoom() {
  if (sporing || roomFi < 0) return;
  const f = forms[roomFi];
  const prog = roomProgress();

  // new roots, more and more over the life: most leave from a galaxy's root,
  // some start right on a wall
  if (roomSegs < ROOM_SEGS && segCount > 0 && random() < ROOM_SPAWN * prog * prog) {
    if (random() < 0.7) {
      const sg = floor(random(segCount));
      segEnd(sg);
      addRoomTip(PW.x - f.x, PW.y - f.y, PW.z - f.z, random(2, 4.5), sg);
    } else {
      const RW = (width * ROOM_W) / 2, RH = (height * ROOM_H) / 2;
      const side = floor(random(5));
      const x = side === 0 ? -RW : side === 1 ? RW : random(-RW, RW);
      const y = side === 2 ? -RH : side === 3 ? RH : random(-RH, RH);
      const z = side === 4 ? -f.r : random(-f.r, f.r * 0.6);
      addRoomTip(x, y, z, random(1.5, 3.5), -1);
    }
  }

  const step = 3.5 * U;
  const thick = ROOM_THICK * U;
  for (let k = roomTips.length - 1; k >= 0; k--) {
    const t = roomTips[k];
    if (random() > ROOM_SPEED) continue;
    // wander
    const q = t.id + t.steps * 0.06;
    t.d[0] += (noise(q, 1) - 0.5) * 0.6;
    t.d[1] += (noise(q, 2) - 0.5) * 0.6;
    t.d[2] += (noise(q, 3) - 0.5) * 0.6;
    // keep near the nearest wall, but lifted off it a little: the tangle
    const w = nearestWall(t.x, t.y, t.z);
    const off = thick * noise(t.x * 0.01, t.y * 0.01, t.z * 0.01 + t.id * 0.1);
    const pull = constrain((w[0] - off) / thick, -1, 3) * 0.22;
    t.d[0] += w[1] * pull; t.d[1] += w[2] * pull; t.d[2] += w[3] * pull;
    // the front stays open
    if (t.z > f.r * 0.7) t.d[2] -= 0.3;
    const dl = Math.hypot(...t.d) || 1;
    t.d[0] /= dl; t.d[1] /= dl; t.d[2] /= dl;

    const nx = t.x + t.d[0] * step, ny = t.y + t.d[1] * step, nz = t.z + t.d[2] * step;
    t.last = storeSeg(roomFi, t.x, t.y, t.z, nx, ny, nz, t.w, t.last);
    if (t.last >= 0) roomSegs++;
    t.x = nx; t.y = ny; t.z = nz;
    t.steps++;
    t.w *= 0.997;
    // branch, more once it has reached a wall: that is where the tangle grows
    if (t.last >= 0 && w[0] < thick * 1.5 && random() < 0.05) {
      roomTips.push({ x: nx, y: ny, z: nz, d: [t.d[0] + random(-1, 1), t.d[1] + random(-1, 1), t.d[2] + random(-1, 1)], w: t.w * 0.7, last: t.last, id: random(1000), steps: 0 });
      t.w *= 0.92;
    }
    if (t.last < 0 || t.w < 0.5 || t.steps > 600 || roomSegs >= ROOM_SEGS) roomTips.splice(k, 1);
  }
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
  growers = [];
  roomTips = [];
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
