// MYCELIUM PLANETS, LIQUID — black & white
// Liquid: where someone moves next to the roots, they melt. They run and drip
//   downward like wax, ripple, and get smeared along the way you walk; the
//   faster you move, the more they flow. When you are gone they slowly set
//   back into roots.
// Planets: a few invisible planets float in the dark at different depths,
//   each slowly turning round its own axis. They are never drawn: you only
//   see them through the roots growing over their surface, bright where they
//   face you and dark round the back.
// Connections: once both planets are overgrown, roots reach out from the
//   sides that face each other and grow toward one another through space,
//   wavering, sagging and putting out side fibres, until they meet halfway.
// Roots: a hidden photo (images/mycelium-map.jpg) steers the growth; strands
//   seek its bright parts and die off in the dark. Thin ends grow feathery side
//   shoots. Roots never jump from one planet to another in a straight line.
// Flying spores: now and then a spore lets go of a root and flies around
//   through space, curling on the air. When it finds an empty spot it settles
//   and a new spiral galaxy grows there, with arms of roots.
// Stars: tiny spores far away in the background, twinkling and slowly
//   drifting.
// Clusters: here and there, roots tangle up into small dense knots floating
//   in space; new ones appear now and then while people move.
// Heartbeat: the roots beat like a heart (lub-dub), slowly when calm and
//   faster the more people move: they swell and light
//   up, the beat running out along each root, and every beat sends little
//   circles of light back through them.
// Life cycle: after LIFE_TIME of growing the roots dissolve into spores that drift off into
//   the dark; then everything grows again on new planets.
// Movement feeds it: the more people (or the cursor) move, the faster the
//   roots grow. When everything stays still, growth stops and the roots very
//   slowly shrink back, the youngest first.
// People (RealSense above the room, the mouse when no camera runs):
//   walking by     -> roots sprout on the planet in front of you, and that
//                     planet twists and leans your way, then settles back
// The camera stands still: a fixed view, looking slightly down.
// Click to plant roots.   Keys:  R = restart   S = save PNG

// ── settings ──
// liquid: roots melt where people move
const LIQUID_REACH = 80;     // how far beside a person the roots melt (px)
const LIQUID_RISE = 0.08;    // how quickly they melt while someone moves
const LIQUID_SET = 0.993;    // how slowly they set again (closer to 1 = slower)
const LIQUID_DRIP = 120;     // how far melted roots run down (px)
const LIQUID_WAVE = 14;      // how much they ripple (px)
const LIQUID_SMEAR = 60;     // how far they get smeared along your walk (px)
const LIQUID_CELL = 16;      // size of the melt field's cells (px)
// camera (it stands still)
const CAM_PITCH = 0.1;       // how far it looks down (radians)
const CAM_ZOOM = 1.1;
const FOCAL = 900;           // camera lens: smaller = stronger perspective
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
// planets
const PLANETS = 4;           // planets on the screen, top to bottom
const PLANET_VARY = 0.45;    // how different their sizes are (0 = all alike)
const PLANET_R = 105;        // base radius (px)
const PLANET_SPIN = 0.0018;  // how fast they turn round their axis (radians per frame)
const PLANET_BUMP = 0.06;    // how bumpy the surface is (part of the radius)
const PLANET_SEEDS = 3;      // spots on each planet where roots start
// connections between planets: roots reach out from both sides and meet
const LINKS = 3;             // connections between two neighbouring planets
const LINK_EVERY = 6;        // seconds between new connections
const LINK_GROW = 0.003;     // how fast they grow across (part of the way per frame, at full movement)
const LINK_SHRINK = 0.0002;  // how fast they pull back when everything is still
const LINK_WAVE = 0.14;      // how much a connection wavers and curls (part of its length)
const LINK_SAG = 0.07;       // how much it sags (part of its length)
const LINK_WIDTH = 2.4;      // thickness where it leaves a planet (px); thinner toward the middle
const LINK_FIBERS = 8;       // little side fibres along a connection
// background stars: tiny spores far away
const STARS = 450;           // how many
const STAR_NEAR = 500;       // nearest a star can be (px behind the middle)
const STAR_FAR = 2200;       // furthest
const STAR_SIZE = 1.1;       // size of a star up close (px)
const STAR_DRIFT = 0.15;     // how fast they drift (px per frame)
const STAR_TWINKLE = 0.5;    // how much they twinkle (0 = not at all)
// clusters: small dense knots of tangled roots floating in space
const CLUSTERS_START = 4;    // clusters at the start of a life
const CLUSTERS_MAX = 10;     // most clusters at once
const CLUSTER_EVERY = 9;     // seconds between new clusters (at full movement; none while still)
const CLUSTER_R = 38;        // size of a cluster (px)
const CLUSTER_ROOTS = 5;     // roots it starts from
const CLUSTER_SPEED = 0.7;   // how fast it grows (steps per frame, at full movement)
// flying spores that start new galaxies
const SEED_EVERY = 7;        // seconds between spores letting go (at full movement; slower when calm)
const SEED_FLY = 9;          // seconds a spore flies before it looks for a place to settle
const SEED_SPEED = 0.7;      // how fast a spore flies (px per frame)
const SEED_MAX = 6;          // most spores in the air at once
const NEW_GALAXIES = 6;      // most new galaxies per life
const NEW_GAL_R = 75;        // size of a new galaxy (px)
const NEW_GAL_ARMS = 2;      // its spiral arms
const NEW_GAL_WIND = 2.4;    // how tightly the arms wind round
const NEW_GAL_BULGE = 0.3;   // height of its core's dome (times its size)
const NEW_GAL_SPEED = 0.6;   // how fast it grows its arms (steps per frame, at full movement)
// a planet twists while someone walks past it, then settles back
const MORPH_REACH = 150;     // how close (px, left/right) someone must pass to move it
const MORPH_RISE = 0.06;     // how quickly it starts to change
const MORPH_SETTLE = 0.006;  // how slowly it settles back afterwards
const MORPH_TWIST = 1.4;     // how much it twists, top against bottom (radians)
const MORPH_STRETCH = 0.3;   // how much it stretches and squashes
const MORPH_RIPPLE = 0.2;    // how much ripples run through it
const MORPH_LEAN = 0.45;     // how much it leans the way you walk
// heartbeat
const HEART_BPM = 5;         // heartbeats per minute when calm
const HEART_MAX_BPM = 40;    // heartbeats per minute at full movement
const HEART_SWELL = 0.6;     // how much thicker the roots get on a beat
const HEART_DIM = 0.45;      // brightness of the roots between beats (1 = no dimming)
const HEART_TRAVEL = 0.004;  // delay (in beats) per root step, so the beat runs out along the roots
const HEART_PULSES = 10;     // little circles sent off along the roots with every beat
// pulses: little circles of light running through the roots
const PULSE_RATE = 0.05;     // new pulses per frame between beats
const PULSE_MOVE = 0.06;     // extra pulses per frame for every bit of movement
const PULSE_SPEED = 0.05;    // root segments a pulse travels per frame when calm
const PULSE_RUSH = 4;        // at full movement pulses travel this many times faster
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
let cosY = 1, sinY = 0, cosP = 1, sinP = 0, cosR = 1, sinR = 0;
const P = { x: 0, y: 0, s: 1 };         // result of project(): screen x, y and scale
const PW = { x: 0, y: 0, z: 0, d: 0 };  // result of placeWorld(): world point, depth on its planet (0 back .. 1 front)
const W = { x: 0, y: 0, z: 0, f: 0 };   // result of toWorld(): point on a planet, and which one
// planets
let forms = [];              // the planets: place, size, axis, turn, how much they twist
let links = [];              // roots growing between neighbouring planets
let lastLink = 0;
let melt, flow;               // melt field: how liquid each spot is (0..1), and its smear sideways
let meltCols = 0, meltRows = 0;
let liquidOn = true;         // project() melts what it draws (not the stars, not picking)
let stars = [];              // background spores, like stars
let clusters = [];           // clusters still growing their tangles
let clusterClock = 0;
let seeds = [];              // spores flying around, looking for a place to start a galaxy
let seedClock = 0;           // counts up to the next spore letting go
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
const segs = new Float32Array(MAX_SEGS * 7);   // root segments on their planets: x0 y0 z0 x1 y1 z1 width
const segForm = new Uint8Array(MAX_SEGS * 2);  // which planet each end of a segment lies on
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
  makeStars();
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
  // the fastest walker sets how much is moving: growth, heartbeat, trails
  let v = 0;
  for (const p of people) v = max(v, p.speed);
  mouseSpeed = lerp(mouseSpeed, min(v * 3, 80), 0.06);
  // quick to wake up, slow to calm down
  const act = constrain(v / MOVE_FULL, 0, 1);
  activity = lerp(activity, act, act > activity ? 0.1 : 0.02);
  breathPhase += BREATH_BASE + mouseSpeed * BREATH_MOUSE;

  // motion trails: fade the last frame into black
  noStroke();
  fill(0, map(mouseSpeed, 0, 30, TRAIL_CALM, TRAIL_FAST, true));
  rect(0, 0, width, height);

  updateMelt();
  drawStars();
  updateForms();
  walkGrow();
  growMycelium();
  shrinkMycelium();
  updateHeart();
  drawRoots();
  drawLinks();
  growNewGalaxies();
  growClusters();
  drawSeeds();
  drawPulses();
  drawSpores();
}

// ─────────────────────────────────────────────
// CAMERA — world: origin at the centre of the screen, y down, z toward you
// ─────────────────────────────────────────────

// the camera stands still; this sets up its fixed view
function updateCamera() {
  cosY = 1; sinY = 0;
  cosP = cos(CAM_PITCH); sinP = sin(-CAM_PITCH);
  cosR = 1; sinR = 0;
}

// world point -> screen (into P)
function project(x, y, z) {
  const x1 = x * cosY + z * sinY;
  const z1 = -x * sinY + z * cosY;
  const y1 = y * cosP - z1 * sinP;
  const z2 = y * sinP + z1 * cosP;
  const f = FOCAL * U;
  const s = (f / max(f - z2, 1)) * CAM_ZOOM;
  const sx = x1 * s, sy = y1 * s;
  P.x = width / 2 + sx * cosR - sy * sinR;
  P.y = height / 2 + sx * sinR + sy * cosR;
  P.s = s;
  if (liquidOn && melt) liquify();
}

// ─────────────────────────────────────────────
// PLANETS — where they are, how they turn and twist
// ─────────────────────────────────────────────

// the planets of a life: top to bottom, a little left and right, near and far
function makeForms() {
  forms = [];
  for (let k = 0; k < PLANETS; k++) {
    const r = PLANET_R * U * (1 + PLANET_VARY * random(-1, 1));
    forms.push(newForm(
      (PLANETS > 1 ? (k % 2 ? 1 : -1) : 0) * random(0.08, 0.28) * width,
      ((k + 0.5) / PLANETS - 0.5) * height * 0.88,
      random(-160, 80) * U,
      r, PLANET_SPIN * random(0.6, 1.4),
    ));
  }
}

function newForm(x, y, z, r, spin) {
  return {
    x, y, z, r,
    tilt: random(-0.5, 0.5),          // its axis leans a little
    spin: spin * (random() < 0.5 ? -1 : 1),
    rot: random(TWO_PI),
    seed: random(1000),
    face: 0,                          // galaxies: how far the disc is tipped toward you
    morph: 0, lean: 0, mt: 0,         // how much it is twisting right now
  };
}

// each planet turns slowly; someone walking past makes it twist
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

// a point on planet fi (its own coordinates) -> the world (into PW):
// twist, then its own turn and axis, then its place. PW.d: 0 = back, 1 = front
function placeWorld(fi, x, y, z) {
  const f = forms[fi];
  if (f.morph > 0.002 || abs(f.lean) > 0.002) {
    const m = f.morph;
    const rn = constrain((y / f.r + 1) / 2, 0, 1);  // 0 at the top .. 1 at the bottom
    const a = m * MORPH_TWIST * (rn - 0.5);         // the top twists against the bottom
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
  // turn round its axis, tip it toward you (galaxies), then lean the axis sideways
  const cr = Math.cos(f.rot), sr = Math.sin(f.rot);
  const xr = x * cr + z * sr;
  let zt = -x * sr + z * cr;
  if (f.face) {
    const cf = Math.cos(f.face), sf = Math.sin(f.face);
    const yf = y * cf - zt * sf;
    zt = y * sf + zt * cf;
    y = yf;
  }
  const ct = Math.cos(f.tilt), st = Math.sin(f.tilt);
  const xt = xr * ct - y * st;
  const yt = xr * st + y * ct;
  PW.x = xt + f.x; PW.y = yt + f.y; PW.z = zt + f.z;
  PW.d = constrain((zt + f.r) / (2 * f.r), 0, 1);
}

// a point on planet fi -> the screen (P), depth on the planet in PW.d
function place(fi, x, y, z) {
  placeWorld(fi, x, y, z);
  project(PW.x, PW.y, PW.z);
}

// grid point -> a point on a planet (into W). The grid is cut into one band
// per planet, top to bottom. Down a band goes from its north pole to its
// south pole, across goes once round it. The surface is a little bumpy.
function toWorld(x, y) {
  const vAll = constrain(y / bh, 0, 0.99999) * PLANETS;
  const fi = floor(vAll);
  const f = forms[fi];
  const lat = (0.03 + 0.94 * (vAll - fi)) * PI;    // stop just short of the poles
  const lon = (x / bw) * TWO_PI;
  const nx = Math.sin(lat) * Math.cos(lon), ny = -Math.cos(lat), nz = Math.sin(lat) * Math.sin(lon);
  const r = f.r * (1 + PLANET_BUMP * (noise(nx * 1.6 + f.seed, ny * 1.6 + 7, nz * 1.6 + 3) - 0.5) * 2);
  W.x = nx * r;
  W.y = ny * r;
  W.z = nz * r;
  W.f = fi;
}

// a screen point -> the grid point on the front of the planet under it
// (sample points are projected once a frame; the nearest one facing you wins)
function screenToGrid(sx, sy) {
  const SX = 40, SY = 70;
  if (pickFrame !== frameCount || !pickPts) {
    pickPts = new Float32Array(SX * SY * 3);
    liquidOn = false;
    for (let b = 0; b < SY; b++) {
      for (let a = 0; a < SX; a++) {
        toWorld(((a + 0.5) / SX) * bw, ((b + 0.5) / SY) * bh);
        place(W.f, W.x, W.y, W.z);
        const i = (b * SX + a) * 3;
        pickPts[i] = P.x; pickPts[i + 1] = P.y; pickPts[i + 2] = PW.d;
      }
    }
    pickFrame = frameCount;
    liquidOn = true;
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
// GROWTH — roots steered by the hidden photo and the planets' land masses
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
  links = [];
  seeds = [];
  growers = [];
  clusters = [];
  seedClock = clusterClock = 0;
  pulses = [];
  spores = [];
  sporing = false;
  totalSteps = 0;
  idleFrames = 0;
  lifeStart = lastLink = millis();
  makeForms();
  buildGrowthMap();
  seedArms();
  for (let k = 0; k < CLUSTERS_START; k++) bornCluster();
}

// roots start from a few spots spread over each planet, in every direction
function seedArms() {
  for (let fi = 0; fi < PLANETS; fi++) {
    for (let k = 0; k < PLANET_SEEDS; k++) {
      const x = random(bw);
      const y = ((fi + random(0.25, 0.75)) / PLANETS) * bh;
      for (let n = 0; n < 3; n++) addTip(x + random(-6, 6), y + random(-6, 6), random(TWO_PI), random(8, 16));
    }
  }
}

// the growth map, one value per grid cell (never drawn): the photo, plus
// "land masses" on each planet, so the roots gather in some places and leave
// others bare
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

  for (let cy = 0; cy < rows; cy++) {
    for (let cx = 0; cx < cols; cx++) {
      toWorld((cx + 0.5) * CELL, (cy + 0.5) * CELL);
      const f = forms[W.f];
      const q = 1.8 / f.r;                         // noise on the sphere: no seam
      const land = constrain((noise(W.x * q + f.seed, W.y * q + 40, W.z * q + 90) - 0.35) * 2.4, 0, 1);
      const i = cy * cols + cx;
      m[i] = max(m[i] * 0.5, land);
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
    now.push({ x: poster.position.x, y: poster.position.y, mouse: true });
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

// walking by sprouts roots all over the planet in front of you, more the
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
  links = links.filter((l) => l.a < segCount && l.b < segCount);
  for (const gr of growers) gr.tips = gr.tips.filter((t) => t.last < segCount);
  for (const cl of clusters) cl.tips = cl.tips.filter((t) => t.last < segCount);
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
  // the grid wraps round the planet, so roots can grow all the way round
  if (nx < 0) { nx += bw; t.x += bw; }
  else if (nx >= bw) { nx -= bw; t.x -= bw; }
  // never jump to another planet (that would be a straight line through space)
  const bandOf = (yy) => floor(constrain(yy / bh, 0, 0.99999) * PLANETS);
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

// store a root segment on planet fi (its own coordinates); returns its number or -1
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
    // ten steps from the back of the planet (0) to its front (9)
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
  // the more movement, the faster the heart beats
  const bpm = lerp(HEART_BPM, HEART_MAX_BPM, activity);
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
    q.u -= PULSE_SPEED * lerp(1, PULSE_RUSH, activity);
    while (q.u < 0 && q.seg >= 0) {
      q.seg = segPrev[q.seg];
      q.u += 1;
    }
    if (q.seg < 0 || q.age > 600) { pulses.splice(p, 1); continue; }

    // both ends on their planet, then the spot in between (breathing with the roots)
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
// LINKS — once two neighbouring planets are overgrown, a root reaches out
// from the side of each that faces the other, and the two grow toward each
// other until they meet halfway. Never straight: they waver and curl, sag a
// little and put out small side fibres. Both ends are held by real roots, so
// a link stretches and bends as the planets turn.
// ─────────────────────────────────────────────

// the far end of root segment sg, in the world (into PW)
function segEnd(sg) {
  const i = sg * 7;
  placeWorld(segForm[sg * 2 + 1], segs[i + 3], segs[i + 4], segs[i + 5]);
}

// roots on planet fi on the side that faces planet fo right now
function facingSegments(fi, fo, count) {
  const out = [];
  const f = forms[fi], o = forms[fo];
  const ox = o.x - f.x, oy = o.y - f.y, oz = o.z - f.z;
  const ol = Math.hypot(ox, oy, oz) || 1;
  for (let k = 0; k < count * 30 && out.length < count; k++) {
    const sg = floor(random(segCount));
    if (segForm[sg * 2 + 1] !== fi) continue;
    segEnd(sg);
    const facing = ((PW.x - f.x) * ox + (PW.y - f.y) * oy + (PW.z - f.z) * oz) / (ol * f.r);
    if (facing > 0.6) out.push(sg);
  }
  return out;
}

function startLink() {
  if (PLANETS < 2 || segCount === 0) return;
  // the neighbouring pair with the fewest links so far
  let fa = -1, fewest = Infinity;
  for (let k = 0; k < PLANETS - 1; k++) {
    const c = links.filter((l) => l.fa === k).length;
    if (c < LINKS && c < fewest) { fewest = c; fa = k; }
  }
  if (fa < 0) return;
  const A = facingSegments(fa, fa + 1, 20), B = facingSegments(fa + 1, fa, 20);
  if (!A.length || !B.length) return;              // not overgrown there yet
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
  links.push({
    fa, a: best[0], b: best[1], grow: 0, seed: random(1000),
    // one side may set off a little earlier and reach further than the other
    head: random(0.35, 0.65),
    fibers: Array.from({ length: LINK_FIBERS }, () => ({ t: random(0.08, 0.92), side: random(TWO_PI), len: random(0.03, 0.08), seed: random(1000) })),
  });
}

function drawLinks() {
  if (!sporing && activity >= MOVE_STILL && millis() - lastLink > LINK_EVERY * 1000) {
    lastLink = millis();
    startLink();
  }
  if (!links.length) return;

  const ctx = drawingContext;
  const tm = millis() * 0.00008;
  const h = heart(heartPhase);
  const N = 56;
  ctx.save();
  ctx.globalAlpha = rootAlpha;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let li = links.length - 1; li >= 0; li--) {
    const lk = links[li];
    // movement makes them grow; stillness slowly pulls them back
    if (!sporing) {
      if (activity >= MOVE_STILL) lk.grow = min(1, lk.grow + LINK_GROW * activity * (1 + mouseSpeed * 0.03));
      else lk.grow -= LINK_SHRINK;
      if (lk.grow <= 0 && activity < MOVE_STILL) { links.splice(li, 1); continue; }
    }
    segEnd(lk.a);
    const ax = PW.x, ay = PW.y, az = PW.z, ad = PW.d;
    segEnd(lk.b);
    const dx = PW.x - ax, dy = PW.y - ay, dz = PW.z - az, bd = PW.d;
    const L = Math.hypot(dx, dy, dz) || 1;
    // two directions across the link to waver in
    let n1x = dy, n1y = -dx;
    let nl = Math.hypot(n1x, n1y) || 1;
    n1x /= nl; n1y /= nl;
    let n2x = -dz * n1y, n2y = dz * n1x, n2z = dx * n1y - dy * n1x;
    nl = Math.hypot(n2x, n2y, n2z) || 1;
    n2x /= nl; n2y /= nl; n2z /= nl;
    const wob = (sd, t) => (noise(sd, t * 2.5, tm) - 0.5) * 2 + 0.4 * (noise(sd + 31, t * 9, tm * 2) - 0.5) * 2;
    // a point along the link (t = 0..1), in the world; the ends stay on their roots
    const at = (t) => {
      const env = Math.sin(PI * t);
      const o1 = env * L * LINK_WAVE * wob(lk.seed, t);
      const o2 = env * L * LINK_WAVE * wob(lk.seed + 50, t);
      return [
        ax + dx * t + n1x * o1 + n2x * o2,
        ay + dy * t + n1y * o1 + n2y * o2 + env * L * LINK_SAG,
        az + dz * t + n2z * o2,
      ];
    };
    const shade = (t) => {
      const d = lerp(ad, bd, t);
      const g = round(ROOT_DARK[min(ROOT_DARK.length - 1, floor(Math.pow(d, 1.3) * ROOT_DARK.length))] * lerp(HEART_DIM, 1, h));
      ctx.strokeStyle = `rgb(${g},${g},${g})`;
    };
    // how far each side has come: they meet at lk.head
    const reachA = lk.grow * lk.head, reachB = 1 - lk.grow * (1 - lk.head);
    const shown = (t) => t <= reachA || t >= reachB;

    // both halves, thinning toward the meeting point
    for (const [t0, t1] of [[0, reachA], [1, reachB]]) {
      let prev = null;
      for (let j = 0; j <= N; j++) {
        const t = lerp(t0, t1, j / N);
        project(...at(t));
        if (prev) {
          const fromEnd = min(t, 1 - t) * 2;          // 0 at a planet .. 1 in the middle
          shade(t);
          ctx.lineWidth = max(0.5, LINK_WIDTH * U * P.s * (1 - 0.6 * fromEnd) * (1 + HEART_SWELL * h));
          ctx.beginPath();
          ctx.moveTo(prev[0], prev[1]);
          ctx.lineTo(P.x, P.y);
          ctx.stroke();
        }
        prev = [P.x, P.y];
      }
      // a growing tip glows until the two have met
      if (lk.grow < 1 && lk.grow > 0) {
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(prev[0], prev[1], 1.4 * P.s, 0, TWO_PI);
        ctx.fill();
      }
    }

    // little side fibres, curling off where the link has grown
    ctx.lineWidth = max(0.4, 0.7 * U);
    for (const fb of lk.fibers) {
      if (!shown(fb.t)) continue;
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
// LIQUID — a coarse field over the screen says how melted each spot is.
// Moving people melt the roots beside them (the RealSense sees where along
// the screen you are; the mouse melts round the cursor). Every point drawn
// is then moved by the field: down in uneven drips, rippling, and smeared
// along the walk. Then the field slowly sets again.
// ─────────────────────────────────────────────

function updateMelt() {
  const cols = ceil(width / LIQUID_CELL) + 1, rows = ceil(height / LIQUID_CELL) + 1;
  if (!melt || cols !== meltCols || rows !== meltRows) {
    meltCols = cols; meltRows = rows;
    melt = new Float32Array(cols * rows);
    flow = new Float32Array(cols * rows);
  }
  // setting again
  for (let i = 0; i < melt.length; i++) {
    melt[i] *= LIQUID_SET;
    flow[i] *= LIQUID_SET;
  }
  const reach = LIQUID_REACH * U;
  for (const p of people) {
    const pace = constrain(p.speed / WALK_FULL, 0, 1);
    if (pace < 0.03) continue;
    const dir = constrain((p.dx || 0) / (WALK_FULL * U), -1, 1);
    for (let cy = 0; cy < rows; cy++) {
      const y = cy * LIQUID_CELL;
      // the camera above sees only where along the screen you are: melt the
      // whole height beside you; the mouse melts round the cursor
      const wy = p.mouse ? Math.exp(-(((y - p.y) / (reach * 2.2)) ** 2)) : 0.55 + 0.45 * p.close;
      if (wy < 0.01) continue;
      for (let cx = 0; cx < cols; cx++) {
        const wx = Math.exp(-((((cx * LIQUID_CELL) - p.x) / reach) ** 2));
        if (wx < 0.01) continue;
        const i = cy * cols + cx;
        const w = wx * wy * pace * LIQUID_RISE;
        melt[i] = min(1, melt[i] + w);
        flow[i] = constrain(flow[i] + dir * w, -1, 1);
      }
    }
  }
}

// how melted the screen is at (x, y): smooth between the cells (into LQ)
const LQ = { m: 0, f: 0 };
function meltAt(x, y) {
  const gx = constrain(x / LIQUID_CELL, 0, meltCols - 1.001), gy = constrain(y / LIQUID_CELL, 0, meltRows - 1.001);
  const x0 = floor(gx), y0 = floor(gy), fx = gx - x0, fy = gy - y0;
  const i = y0 * meltCols + x0;
  const mix = (a) => (a[i] * (1 - fx) + a[i + 1] * fx) * (1 - fy) + (a[i + meltCols] * (1 - fx) + a[i + meltCols + 1] * fx) * fy;
  LQ.m = mix(melt);
  LQ.f = mix(flow);
}

// move the point just projected (P) by the melt where it is
function liquify() {
  meltAt(P.x, P.y);
  const m = LQ.m;
  if (m < 0.003) return;
  const t = millis() * 0.001;
  const e = m * m * (3 - 2 * m);                   // soft start, full flow when fully melted
  // drips: some streaks run much further than others, slowly lengthening
  const drip = noise(P.x * 0.035, t * 0.15) ** 2 * 2.2;
  const run = LIQUID_DRIP * U * e * drip * (0.8 + 0.2 * Math.sin(t * 0.7 + P.x * 0.05));
  // ripples flowing down the liquid
  const wave = LIQUID_WAVE * U * e * Math.sin(P.y * 0.045 - t * 2.6 + noise(P.x * 0.02, P.y * 0.02) * 6);
  P.x += wave + LIQUID_SMEAR * U * LQ.f * e;
  P.y += run + 0.4 * wave * Math.cos(P.x * 0.05 + t * 1.7);
}

// ─────────────────────────────────────────────
// STARS — tiny spores far behind everything, scattered like stars. They
// twinkle and drift slowly on the air.
// ─────────────────────────────────────────────

function makeStars() {
  stars = [];
  for (let k = 0; k < STARS; k++) {
    // further back means a wider field, so they fill the screen at every depth
    const z = -lerp(STAR_NEAR, STAR_FAR, Math.pow(random(), 0.7)) * U;
    const spread = (FOCAL * U - z) / (FOCAL * U);
    stars.push({
      x: random(-0.6, 0.6) * width * spread,
      y: random(-1, 1) * (0.6 * height * spread + -z * Math.sin(CAM_PITCH)),
      z,
      size: random(0.4, 1) * (random() < 0.06 ? 2 : 1),   // a few bigger ones
      seed: random(1000),
    });
  }
}

function drawStars() {
  const ctx = drawingContext;
  const t = millis() * 0.001;
  const drift = STAR_DRIFT * U;
  liquidOn = false;
  ctx.save();
  ctx.fillStyle = '#fff';
  for (const st of stars) {
    // drift slowly on curling air
    st.x += (noise(st.seed, t * 0.05) - 0.5) * 2 * drift;
    st.y += (noise(st.seed + 50, t * 0.05) - 0.5) * 2 * drift - drift * 0.3;
    const ry = 0.6 * height * (FOCAL * U - st.z) / (FOCAL * U) - st.z * Math.sin(CAM_PITCH);
    const rx = 0.6 * width * (FOCAL * U - st.z) / (FOCAL * U);
    if (st.x < -rx) st.x += 2 * rx;
    else if (st.x > rx) st.x -= 2 * rx;
    if (st.y < -ry) st.y += 2 * ry;                 // wrap round
    else if (st.y > ry) st.y -= 2 * ry;
    project(st.x, st.y, st.z);
    if (P.x < -5 || P.x > width + 5 || P.y < -5 || P.y > height + 5) continue;
    const tw = 1 - STAR_TWINKLE * (0.5 + 0.5 * Math.sin(t * (0.6 + (st.seed % 1.7)) + st.seed));
    const depth = 1 - (-st.z / U - STAR_NEAR) / (STAR_FAR - STAR_NEAR);  // 1 near .. 0 far
    ctx.globalAlpha = (0.15 + 0.45 * depth) * tw;
    ctx.beginPath();
    ctx.arc(P.x, P.y, max(0.35, STAR_SIZE * st.size * P.s * 1.6), 0, TWO_PI);
    ctx.fill();
  }
  ctx.restore();
  liquidOn = true;
}

// ─────────────────────────────────────────────
// CLUSTERS — small knots of roots floating in space. Their roots wander in
// every direction but keep turning back inward, so they tangle up into a
// dense ball. Ordinary roots: they beat, pulse, shrink and dissolve.
// ─────────────────────────────────────────────

function bornCluster() {
  if (forms.length >= 255) return;
  const r = CLUSTER_R * U * random(0.6, 1.4);
  // a random empty spot
  for (let k = 0; k < 30; k++) {
    const x = random(-0.42, 0.42) * width, y = random(-0.45, 0.45) * height, z = random(-220, 80) * U;
    if (!roomFor(x, y, z, r)) continue;
    const f = newForm(x, y, z, r, PLANET_SPIN * random(0.5, 2));
    f.kind = 'cluster';
    forms.push(f);
    const tips = [];
    for (let n = 0; n < CLUSTER_ROOTS; n++) {
      const d = randomDir();
      tips.push({ x: d[0] * r * 0.2, y: d[1] * r * 0.2, z: d[2] * r * 0.2, d, w: random(2.5, 4.5), last: -1, id: random(1000), steps: 0 });
    }
    clusters.push({ fi: forms.length - 1, tips });
    return;
  }
}

function randomDir() {
  const a = random(TWO_PI), c = random(-1, 1), s = Math.sqrt(1 - c * c);
  return [Math.cos(a) * s, c, Math.sin(a) * s];
}

function growClusters() {
  if (sporing) return;
  // new clusters now and then, only while people move
  if (activity >= MOVE_STILL) clusterClock += (deltaTime / 1000) * activity;
  if (clusterClock > CLUSTER_EVERY) {
    clusterClock = 0;
    if (forms.filter((f) => f.kind === 'cluster').length < CLUSTERS_MAX) bornCluster();
  }
  if (activity < MOVE_STILL) return;              // like everything else: only grows with movement

  const step = 2 * U;
  const speed = CLUSTER_SPEED * lerp(0.3, 1, activity);
  for (let c = clusters.length - 1; c >= 0; c--) {
    const cl = clusters[c];
    const f = forms[cl.fi];
    for (let k = cl.tips.length - 1; k >= 0; k--) {
      const t = cl.tips[k];
      if (random() > speed) continue;
      // wander, and turn back inward the further out it gets: a tangle
      const q = t.id + t.steps * 0.08;
      t.d[0] += (noise(q, 1) - 0.5) * 0.7;
      t.d[1] += (noise(q, 2) - 0.5) * 0.7;
      t.d[2] += (noise(q, 3) - 0.5) * 0.7;
      const rad = Math.hypot(t.x, t.y, t.z) || 1;
      const pull = 0.5 * Math.pow(rad / f.r, 3);
      t.d[0] -= (t.x / rad) * pull; t.d[1] -= (t.y / rad) * pull; t.d[2] -= (t.z / rad) * pull;
      const dl = Math.hypot(...t.d) || 1;
      t.d[0] /= dl; t.d[1] /= dl; t.d[2] /= dl;
      const nx = t.x + t.d[0] * step, ny = t.y + t.d[1] * step, nz = t.z + t.d[2] * step;
      t.last = storeSeg(cl.fi, t.x, t.y, t.z, nx, ny, nz, t.w, t.last);
      t.x = nx; t.y = ny; t.z = nz;
      t.steps++;
      t.w *= 0.996;
      // branch now and then; the shoot starts on its root (no gap)
      if (t.last >= 0 && cl.tips.length < 30 && random() < 0.04) {
        const d = randomDir();
        cl.tips.push({ x: nx, y: ny, z: nz, d: [t.d[0] + d[0], t.d[1] + d[1], t.d[2] + d[2]], w: t.w * 0.7, last: t.last, id: random(1000), steps: 0 });
        t.w *= 0.92;
      }
      if (t.last < 0 || t.w < 0.6 || t.steps > 400) cl.tips.splice(k, 1);
    }
    if (!cl.tips.length) clusters.splice(c, 1);
  }
}

// ─────────────────────────────────────────────
// FLYING SPORES AND NEW GALAXIES — a spore lets go of a root, flies around on
// curling air, and where it finds an empty spot a small galaxy is born: a
// bright core growing spiral arms of roots (in its own disc, not on the grid).
// Its roots are ordinary roots: they turn, twist, beat, pulse and dissolve.
// ─────────────────────────────────────────────

function releaseSeed() {
  if (segCount === 0) return;
  const sg = floor(random(segCount));
  segEnd(sg);
  // off the surface, away from the middle of its planet or galaxy
  const f = forms[segForm[sg * 2 + 1]];
  let ox = PW.x - f.x, oy = PW.y - f.y, oz = PW.z - f.z;
  const ol = Math.hypot(ox, oy, oz) || 1;
  ox /= ol; oy /= ol; oz /= ol;
  const v = SEED_SPEED * U;
  seeds.push({
    x: PW.x, y: PW.y, z: PW.z, vx: ox * v, vy: oy * v, vz: oz * v,
    age: 0, seed: random(1000), trail: [],
  });
}

// is there room for a galaxy of radius r here (not inside or touching another)?
function roomFor(x, y, z, r) {
  if (abs(x) > width * 0.42 || abs(y) > height * 0.45) return false;
  for (const f of forms) {
    if (Math.hypot(x - f.x, y - f.y, z - f.z) < (f.r + r) * 1.1) return false;
  }
  return true;
}

function galaxyCount() {
  return forms.filter((f) => f.kind === 'galaxy').length;
}

function bornGalaxy(x, y, z) {
  if (galaxyCount() >= NEW_GALAXIES || forms.length >= 255) return;
  const r = NEW_GAL_R * U * random(0.75, 1.25);
  const f = newForm(x, y, z, r, PLANET_SPIN * random(0.8, 1.8));
  f.kind = 'galaxy';
  f.face = random(0.9, 1.3) * (random() < 0.5 ? -1 : 1);   // seen at a slant, not edge-on
  f.wind = NEW_GAL_WIND * random(0.8, 1.2) * (random() < 0.5 ? -1 : 1);
  forms.push(f);
  // every arm starts in the core
  const phase = random(TWO_PI), tips = [];
  for (let k = 0; k < NEW_GAL_ARMS; k++) {
    const a = phase + (k / NEW_GAL_ARMS) * TWO_PI;
    tips.push({ rad: 0.03 * r, ang: a, w: 6, last: -1, id: random(1000), drift: 0 });
    tips.push({ rad: 0.03 * r, ang: a, w: 3.5, last: -1, id: random(1000), drift: random(-0.03, 0.03) });
  }
  growers.push({ fi: forms.length - 1, tips });
}

// a point on a new galaxy's disc: radius and angle -> its own coordinates,
// with the core domed up
function galPoint(f, rad, ang) {
  const v = rad / f.r;
  return [Math.cos(ang) * rad, -NEW_GAL_BULGE * f.r * Math.exp(-((v / 0.22) ** 2)), Math.sin(ang) * rad];
}

function growNewGalaxies() {
  if (sporing || activity < MOVE_STILL) return;   // like everything else: only grows with movement
  const step = 2.5 * U;
  const speed = NEW_GAL_SPEED * lerp(0.3, 1, activity);
  for (let g = growers.length - 1; g >= 0; g--) {
    const gr = growers[g];
    const f = forms[gr.fi];
    for (let k = gr.tips.length - 1; k >= 0; k--) {
      const t = gr.tips[k];
      if (random() > speed) continue;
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

function drawSeeds() {
  if (sporing) { seeds = []; return; }
  // spores let go more often the more people move (none while everything is still)
  if (activity >= MOVE_STILL) seedClock += (deltaTime / 1000) * activity;
  if (seedClock > SEED_EVERY) {
    seedClock = 0;
    if (seeds.length < SEED_MAX && galaxyCount() + seeds.length < NEW_GALAXIES) releaseSeed();
  }
  if (!seeds.length) return;

  const ctx = drawingContext;
  const v = SEED_SPEED * U;
  const tm = millis() * 0.0002;
  ctx.save();
  ctx.lineCap = 'round';
  for (let k = seeds.length - 1; k >= 0; k--) {
    const sd = seeds[k];
    sd.age += deltaTime / 1000;
    // curling air: the direction slowly turns with the noise, faster with movement
    const ax = noise(sd.x * 0.004, sd.y * 0.004, tm + sd.seed) - 0.5;
    const ay = noise(sd.x * 0.004 + 40, sd.z * 0.004, tm + sd.seed) - 0.5;
    const az = noise(sd.y * 0.004 + 80, sd.z * 0.004, tm + sd.seed) - 0.5;
    sd.vx += ax * 0.08 * v; sd.vy += ay * 0.08 * v; sd.vz += az * 0.08 * v;
    // gently kept in view
    sd.vx -= sd.x * 0.00004; sd.vy -= sd.y * 0.00002; sd.vz -= (sd.z + 40 * U) * 0.00004;
    const sp = Math.hypot(sd.vx, sd.vy, sd.vz) || 1;
    const want = v * (1 + activity * 1.5);
    sd.vx *= want / sp; sd.vy *= want / sp; sd.vz *= want / sp;
    sd.x += sd.vx; sd.y += sd.vy; sd.z += sd.vz;
    sd.trail.push([sd.x, sd.y, sd.z]);
    if (sd.trail.length > 40) sd.trail.shift();

    // after its flight: settle where there is room, and a galaxy is born
    const r = NEW_GAL_R * U;
    if (sd.age > SEED_FLY && roomFor(sd.x, sd.y, sd.z, r)) {
      bornGalaxy(sd.x, sd.y, sd.z);
      seeds.splice(k, 1);
      continue;
    }
    if (sd.age > SEED_FLY * 4) { seeds.splice(k, 1); continue; }   // never found a place

    // its curling trail, fading behind it
    const fade = min(1, sd.age / 1.5);
    for (let j = 1; j < sd.trail.length; j++) {
      project(...sd.trail[j - 1]);
      const x0 = P.x, y0 = P.y;
      project(...sd.trail[j]);
      ctx.globalAlpha = fade * 0.35 * (j / sd.trail.length);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = max(0.4, 0.8 * P.s);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(P.x, P.y);
      ctx.stroke();
    }
    // the spore: a soft glow and a bright core, pulsing gently
    project(sd.x, sd.y, sd.z);
    const rr = 2 * P.s * (1 + 0.25 * Math.sin(sd.age * 6));
    ctx.fillStyle = '#fff';
    ctx.globalAlpha = 0.15 * fade;
    ctx.beginPath();
    ctx.arc(P.x, P.y, rr * 3, 0, TWO_PI);
    ctx.fill();
    ctx.globalAlpha = 0.9 * fade;
    ctx.beginPath();
    ctx.arc(P.x, P.y, rr, 0, TWO_PI);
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
