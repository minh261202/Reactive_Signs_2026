// MYCELIUM POINT CLOUD — black & white, the roots drawn only as clouds of points
// (Team 21's sketch, with every root broken up into a scatter of dots)
// (Based on Team 2's "Mycelium 3D", by way of Team 13.)
// Roots:  3D mycelium growing in the shape of a corridor running deep into a
//         vanishing point, from right next to you deep into the distance. The
//         corridor itself is never drawn: only the roots show its shape.
//         The camera only turns left/right, so the vanishing point swings
//         sideways across the screen; up makes the room bigger, back smaller
//         (redrawn in perspective every frame). A hidden growth map steers
//         it: freshly generated lightning bolts (new ones every restart), or
//         the photo images/mycelium-map.jpg (see MAP_SOURCE). Strands seek the
//         bright parts of the map and die off in its dark parts. Thin ends grow
//         feathery side shoots (motion idea from " -4.gif").
// Motion trails: the faster the visitor moves, the longer everything smears,
// white fading into black (motion idea from " -2.gif").
// Life cycle: every root lives only a while (ROOT_LIFETIME, cords longer),
// then fades away dot by dot, and after a while (REGROW_DELAY) the nearest
// living roots branch out and grow back into the gap, so the
// colony keeps renewing itself. Now and then some roots grow back toward the
// middle. After RETURN_AFTER seconds every root returns to the origin: the
// colony draws back in, outermost roots first, over RETURN_FOR seconds, then
// grows outward again from the origin. When a second person comes in, all the
// roots turn into spores, then it grows again from one point.
// People: the RealSense hangs above the room, so it sees where you are along
// the screen and how close you stand (mouse when no camera runs).
// Growth: like a real colony, everything starts from one point (START_X/Y)
//   and spreads outward: tips grow at a steady pace, branch behind the tip at
//   30–65°, turn away from roots already there (so they fan out), sometimes
//   fuse into them, and old thick roots slowly swell into cords. Nothing
//   appears out of nowhere: every new root branches off an existing one.
//   walking by     -> the roots nearest the wall strip in front of you branch
//                     toward you, more the faster and closer you walk
//   standing still -> roots near you branch toward eye height in front of you,
//                     thicker the longer you stand (a resting mouse too)
//   left / right   -> the room turns (no tilting up or down)
//   up / back      -> the room gets bigger, the lens narrows / the room gets
//                     smaller, the lens widens (more spatial) and the roots grow much faster
// When nobody moves for a while, the camera drifts slowly by itself.
// Click: the nearest roots branch toward the click.   Keys:  R = restart   S = save PNG

// ── settings ──
const BREATH_BASE = 0.2;    // calm breathing speed
const BREATH_MOUSE = 0.004;  // how much movement speeds up the breathing
const CAM_YAW = 0.32;        // how far the camera turns left/right (radians)
const CAM_PITCH = 0.2;       // how far the camera turns up/down (radians)
const FOCAL = 900;           // the lens the roots' corridor shape is built for
const FOCAL_NEAR = 1500;     // lens with the cursor up / visitor close: long, narrow, flatter
const FOCAL_FAR = 550;       // lens with the cursor back / visitor far: wide, deep, more spatial
const GROW_UP = 1;           // how many times faster the roots grow with the cursor up / visitor close
const GROW_BACK = 6;         // and with the cursor down / visitor far (much faster)
// over a life the growth speeds up: slow at the start, faster and faster
const GROW_START = 0.15;     // growth speed at the start of a life (times normal)
const GROW_END = 2.5;        // growth speed once it has fully sped up (times normal)
const GROW_RAMP = 70;        // seconds it takes to speed up fully
const GROW_CURVE = 2;        // shape of the speed-up (1 = even, 2 = stays slow longer, then rushes)
const ZOOM_TOP = 1.6;        // room size with the cursor up / visitor close (bigger)
const ZOOM_BOTTOM = 0.7;     // room size with the cursor back / visitor far (smaller)
const CAM_BREATH_RATE = 0.035; // breaths of the camera (phase per frame at full movement)
const CAM_BREATH_DOLLY = 70; // how far the camera moves in and out with each breath
const CAM_BREATH_SWAY = 0.035; // how much the camera sways and nods (radians)
const CAM_BREATH_ROLL = 0.025; // how much the camera rolls (radians)
const CAM_BREATH_WAKE = 6;   // movement speed at which the camera breathes fully
const GROW_SPEED = 0.5;      // steps per frame a hypha tip grows on its own (steady, like a real colony)
// realistic growth: one colony from one point
const START_X = 0.5;         // where the colony starts, part of the screen width (0.5 = middle)
const START_Y = 0.5;         // and of the height (0.5, 0.5 = deep in the vanishing point)
const START_HYPHAE = 7;      // first hyphae radiating out of the start point
const RADIAL = 0.035;        // how strongly hyphae keep growing outward, away from the start point
const AVOID = 1.2;           // how strongly hyphae turn away from other roots (they spread out, not crowd)
const BRANCH_MIN = 0.55;     // smallest branching angle (radians, ~30°)
const BRANCH_MAX = 1.15;     // largest branching angle (radians, ~65°)
const CORD_THICKEN = 1.2;    // how much older, thick roots swell into cords (0 = never)
const CORD_TIME = 40;        // seconds until a root has fully thickened
// roots die back and grow again: each root fades away after a while, and new
// roots keep growing into the gaps, so the colony renews itself
const ROOT_LIFETIME = 45;    // seconds a thin root lives (each one a bit more or less)
const CORD_LIFE = 2;         // how much longer thick roots and cords live (2 = up to three times as long)
const ROOT_FADE = 6;         // seconds a dying root takes to fade away
const REGROW_DELAY = 4;      // seconds after a root has gone before roots grow back into its place
const REGROW_RATE = 1.2;     // new roots per frame growing back into empty places
const REGROW_SPOTS = 0.25;   // part of the dead roots' places that get grown back into (0..1)
const REGROW_TIPS = 150;     // most roots growing back at once
const MAX_TIPS = 500;        // max growing mycelium tips at once
const MAP_STEER = 0.9;       // how strongly strands follow the hidden photo
const FEATHER = 0.18;        // chance per step that a thin end grows a feather shoot
const ROOT_INSET = 0.96;     // how close the roots lie to the walls (1 = on the wall, smaller = further in)
const ROOT_BREATH = 14;      // how far the roots rise and sink with the breath
const ROOT_THICK = 2;        // how wide the clouds of points around each root are
// point cloud: every root is drawn as a scatter of dots, no lines
const POINT_SIZE = 3.2;      // size of one dot up close (px)
const POINT_DENSITY = 0.6;   // dots per pixel of root width (more = denser clouds)
const POINT_MAX = 6;         // most dots per root piece (keeps drawing fast)
const POINT_SPREAD = 1.2;    // how far the dots scatter around the root (times its width; small = crisp roots)
const CORE_WIDTH = 0.3;      // a thin line along the middle of each root, so its shape reads clearly (0 = none)
const CORE_BRIGHT = 0.55;    // how bright that line is compared to the dots
const NEW_GLOW = 5;          // seconds fresh growth glows brighter and bigger, so you see roots growing back
const INWARD_SHARE = 0.25;   // part of the roots growing back that head back to the middle (the start point)
const INWARD_PULL = 0.08;    // how firmly those roots steer toward the middle
// now and then every root returns to the origin
const RETURN_AFTER = 60;     // seconds the colony grows outward before every root returns to the origin
const RETURN_FOR = 20;       // seconds the return takes; then it grows outward again from the origin
// keep the animation smooth: the point cloud is thinned out when it gets too big
const MAX_DOTS = 50000;      // most dots drawn per frame (fewer = smoother)
const TARGET_FPS = 50;       // below this frame rate the dots are thinned out further
const MAX_SEGS = 60000;      // max root segments (keeps drawing fast)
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
const LIFE_TIME = Infinity;  // seconds before everything turns into spores (Infinity = never: the roots renew themselves)
const ROOT_DISSOLVE = 2.5;   // seconds the roots take to dissolve into spores
const SPORE_COUNT = 1800;    // how many spores the roots break into
const SPORE_TIME = 9;        // seconds the spores fly before everything starts again
const SPORE_PULL = 0.35;     // how hard the hall pulls the spores into the distance
const SPORE_SIZE = 2.2;      // size of a spore up close (px)
// a second person comes in: all the roots turn into spores, then it grows again from one point
const SECOND_HOLD = 600;     // ms a second person must be there before the roots turn into spores
const SECOND_REARM = 2000;   // ms with fewer than two people before it can happen again
// people (RealSense above the room; without it the mouse is one person)
const NEAR_IS_TOP = true;    // the camera's top edge is the side next to the screen (false = bottom edge)
const FLIP_X = false;        // extra left/right mirror; the tracker already flips its image, so leave off
const FLIP_Y = false;        // extra near/far mirror; same
const WALK_COLUMN = 90;      // half width (px) of the strip in front of a person where roots grow
const WALK_SPROUT = 0.6;     // new shoots per frame a person sprouts when walking at full speed
const WALK_FULL = 10;        // walking speed (px per frame) that counts as full speed
const EYE_Y = 0.35;          // where a standing person's roots sprout (part of the height from the top)
// the corridor shape the roots grow in (never drawn)
const ROOM_DEPTH = 10000;    // how far the roots reach into the distance
const HALL_END = 70;         // brightness of the roots at the end of the hall (0 = black, 255 = white)
const HALL_FADE = 1.1;       // how quickly the roots darken into the hall (bigger = darker sooner)
const HALL_STEPS = 48;       // steps of the gradient from the dark end of the hall to the front (more = smoother)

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
let U = 1;                   // world unit, scales with the canvas
let zoom = 1;                // current camera zoom (follows the visitor's height)
let focal = FOCAL;           // current lens (follows the visitor's height)
let growBoost = 1;           // how much faster the roots grow right now (follows the visitor's height)
let cosY = 1, sinY = 0, cosP = 1, sinP = 0, cosR = 1, sinR = 0;
let camPhase = 0;            // the camera's own breath, only advances while the visitor moves
let camLife = 0;             // 0..1, how strongly the camera breathes right now
let dolly = 0;              // camera moved toward the scene by this much
const P = { x: 0, y: 0, s: 1 }; // result of project()
let sheet;                   // screen transform of the depth z = 0 (to map the mouse onto the roots)

let bw = 0, bh = 0;          // size of the growth area (screen plus a border)
const M = 300;               // growth area beyond the screen, so the roots reach past its border
const R_RIM = 1.15;          // where the corridor ends near you and flares out flat past the screen's edge
let segs = new Float32Array(MAX_SEGS * 7); // root segments in 3D: x0 y0 z0 x1 y1 z1 width
let segCount = 0;
const segBorn = new Float64Array(MAX_SEGS); // when each segment grew (ms), so old roots can thicken
const segDie = new Float64Array(MAX_SEGS);  // when each segment starts to fade away (ms)
const segGX = new Float32Array(MAX_SEGS);   // its end in the growth grid, to free its cells once it is gone
const segGY = new Float32Array(MAX_SEGS);
const segId = new Int32Array(MAX_SEGS);     // the tip that grew it
const segSeed = new Float32Array(MAX_SEGS); // fixed seed for its dots, so they stay put
let lastCull = 0;            // when dead roots were last cleared away (ms)
let gaps = [];               // places where roots died, waiting to be grown back into
let dotScale = 1;            // how many of the dots are drawn (thinned out to keep the frame rate)
let perfScale = 1;           // the part of that set by the frame rate
let returning = false;       // true while every root returns to the origin
let retractMax = 0;          // how far the colony reached when the return began (growth-grid px)
let crowdSince = 0;          // when a second person came in (ms), 0 = fewer than two
let loneSince = 0;           // when it went back to fewer than two (ms)
let crowdArmed = true;       // false after the spores, until people have been alone a while
let rootAlpha = 1;           // fades the roots out before a restart
let ox = 0, oy = 0;          // the colony's start point (growth-grid coordinates)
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


async function setup() {
  createPosterCanvas();
  // if the photo is missing, carry on without it (falls back to the lightning map)
  if (MAP_SOURCE === 'photo') {
    try { mapImg = await loadImage('images/mycelium-map.jpg'); } catch (e) { mapImg = null; }
  }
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
  // the nearest roots branch toward where you click
  const b = toSheet(mouseX, mouseY);
  idleFrames = 0;
  for (let k = 0; k < 3; k++) branchToward(b.x, b.y, 6);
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
  breatheCamera();
  updateCamera();

  // motion trails: fade the last frame into a dark warm grey
  noStroke();
  fill(...BG, map(mouseSpeed, 0, 30, TRAIL_CALM, TRAIL_FAST, true));
  rect(0, 0, width, height);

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
  // Only left/right turns the view; up/back only makes the room bigger/smaller.
  // On top of that the breath: drift in on the in-breath and sway sideways.
  const yaw = -px * CAM_YAW + life * CAM_BREATH_SWAY * 2 * sway;
  const pitch = 0;                                 // never tilts up or down
  const roll = 0;                                  // never rolls, so it stays level
  dolly = life * CAM_BREATH_DOLLY * U * (0.5 + 0.5 * br);
  zoom = map(py, -1, 1, ZOOM_TOP, ZOOM_BOTTOM);
  // up / near: a long, narrow lens; back / far: a wide lens, deep and spatial
  focal = map(py, -1, 1, FOCAL_NEAR, FOCAL_FAR);
  growBoost = map(py, -1, 1, GROW_UP, GROW_BACK);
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
  const x1 = x * cosY + z * sinY;
  const z1 = -x * sinY + z * cosY;
  const y1 = y * cosP - z1 * sinP;
  const z2 = y * sinP + z1 * cosP;
  const f = focal * U;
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
  cols = ceil(bw / CELL);
  rows = ceil(bh / CELL);
  grid = new Int32Array(cols * rows).fill(0);
  tips = [];
  anchors = [];
  gaps = [];
  totalSteps = 0;
  idleFrames = 0;
  startFrame = frameCount;
  lifeStart = millis();
  sporing = false;
  spores = [];
  buildGrowthMap();

  // one point: the first hyphae radiate out of it in all directions,
  // evenly spaced but not quite regular, some thicker than others
  ox = M + START_X * width;
  oy = M + START_Y * height;
  seedOrigin();
}

// the first hyphae radiate out of the origin in all directions
function seedOrigin() {
  const turn = random(TWO_PI);
  for (let k = 0; k < START_HYPHAE; k++) {
    const a = turn + (k / START_HYPHAE) * TWO_PI + random(-0.25, 0.25);
    addTip(ox, oy, a, random(5, 9));
  }
  anchors.push({ x: ox, y: oy, a: turn, w: 8, die: Infinity }); // the start point never dies, so it can always regrow
}

// a new root, branching off the existing root nearest to (x, y) and heading
// there: nothing grows out of nowhere, the colony reaches toward it
function branchToward(x, y, w) {
  let best = null, bd = Infinity;
  for (const an of anchors) {
    const d = (an.x - x) ** 2 + (an.y - y) ** 2;
    if (d < bd) { bd = d; best = an; }
  }
  if (!best) return;
  const a = atan2(y - best.y, x - best.x) + random(-0.3, 0.3);
  addTip(best.x, best.y, a, max(1.2, min(w, best.w * 0.9)), false, true);
}

// a root that grows back toward the middle, from a living root somewhere
function growInward(w) {
  if (anchors.length < 2) return;
  const an = random(anchors);
  if (Math.hypot(an.x - ox, an.y - oy) < 60) return; // already in the middle
  const a = atan2(oy - an.y, ox - an.x) + random(-0.4, 0.4);
  addTip(an.x, an.y, a, max(1.2, min(w, an.w * 0.9)));
  if (tips.length) tips[tips.length - 1].inward = true;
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

function addTip(x, y, a, w, feather = false, sprout = false) {
  if (tips.length >= MAX_TIPS) return;
  tips.push({
    x, y, a, home: a, w, id: nextId++, steps: 0, grow: random(),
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

// planting keeps the roots from turning into spores early
function wake() {
  idleFrames = 0;
}

// walking by sprouts roots all along the strip of wall in front of you, more
// the faster and closer you walk. Standing still grows thick roots at eye
// height in front of you: the longer you stand, the thicker.
function walkGrow() {
  if (sporing || returning) return;               // nothing sprouts while the roots draw back
  for (const p of people) {
    // walking
    const pace = constrain(p.speed / WALK_FULL, 0, 1);
    if (random() < WALK_SPROUT * pace * (0.4 + 0.6 * p.close)) {
      const b = toSheet(p.x + random(-WALK_COLUMN, WALK_COLUMN) * U, random(0.05, 0.95) * height);
      branchToward(b.x, b.y, random(2, 5) * (0.6 + 0.8 * p.close));
      wake();
    }

    // standing still (a resting mouse counts too, however long it rests)
    if (p.dwell < DWELL_START) continue;
    const held = p.dwell - DWELL_START;
    const sx = p.ax, sy = EYE_Y * height;
    if (random() < min(0.6, 0.08 + held / 5000)) {
      const b = toSheet(sx, sy);
      const w = min(DWELL_MAX_W, 2 + held / 500);
      branchToward(b.x + random(-4, 4), b.y + random(-4, 4), w);
      wake();
    }
  }
}

function growMycelium() {
  if (sporing) return;
  cullDeadRoots();
  // old enough, or everything has stopped growing: the roots turn into spores
  if (tips.length === 0 && segCount === 0 && !returning) idleFrames++; // only if nothing is left at all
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
  // full only counts living roots: as old ones die, new ones grow again
  const full = segCount > MAX_SEGS * 0.85;
  // slow at the start of a life, faster and faster with time
  const ramp = lerp(GROW_START, GROW_END, Math.pow(min(1, (millis() - lifeStart) / (GROW_RAMP * 1000)), GROW_CURVE));

  // now and then every root returns to the origin: the colony draws back in,
  // the outermost roots first, until only the origin is left; then it grows
  // outward again from there
  const lived = (millis() - lifeStart) / 1000;
  const cycle = RETURN_AFTER + RETURN_FOR;
  const wasReturning = returning;
  returning = lived > RETURN_AFTER && lived % cycle > RETURN_AFTER;
  if (returning && !wasReturning) {
    tips = [];                                      // all growth stops
    gaps = [];
    retractMax = 1;
    for (let k = 0; k < segCount; k++) retractMax = max(retractMax, Math.hypot(segGX[k] - ox, segGY[k] - oy));
  }
  if (!returning && wasReturning) {
    anchors = [];
    seedOrigin();                                   // and it grows out again from the origin
  }
  if (returning) {
    // the edge of the colony moves back to the origin (done after 70% of the
    // return, so the last roots have time to fade)
    const p = ((lived % cycle) - RETURN_AFTER) / RETURN_FOR;
    const reach = retractMax * max(0, 1 - Math.pow(p / 0.7, 0.8));
    const now = millis();
    for (let k = 0; k < segCount; k++) {
      if (segDie[k] > now && Math.hypot(segGX[k] - ox, segGY[k] - oy) > reach) segDie[k] = now;
    }
    anchors = anchors.filter((an) => an.die === Infinity || Math.hypot(an.x - ox, an.y - oy) <= reach);
    return;                                         // nothing grows while it draws back
  }
  if (!full && tips.length < 40 && anchors.length > 0 && random() < ramp / GROW_END) {
    let an = random(anchors);
    for (let k = 0; k < 3; k++) {
      const o = random(anchors);
      if (mapAt(o.x, o.y) > mapAt(an.x, an.y)) an = o;
    }
    const side = random() < 0.5 ? -1 : 1;
    if (segCount > 2000 && random() < INWARD_SHARE * 0.5) growInward(max(1.5, an.w * 0.6));
    else addTip(an.x, an.y, an.a + side * random(BRANCH_MIN, BRANCH_MAX), max(1.5, an.w * 0.6));
  }

  // roots grow back with time: a while after a root has died, the nearest
  // living root branches out into the empty place again
  if (!full && gaps.length) {
    const now = millis();
    for (let born = REGROW_RATE * (ramp / GROW_END + 0.5); born > 0; born -= 1) {
      if (random() >= born || tips.length >= REGROW_TIPS) break;
      const gi = floor(random(gaps.length));
      const g = gaps[gi];
      if (now < g.at) continue;                       // not yet
      gaps[gi] = gaps[gaps.length - 1];
      gaps.pop();
      // most grow into the gap, some head back to the middle instead
      if (random() < INWARD_SHARE) growInward(random(2, 5));
      else branchToward(g.x, g.y, random(2, 5));
    }
  }

  for (let i = tips.length - 1; i >= 0; i--) {
    const t = tips[i];
    let lane = null;
    for (const l of lanes) if (abs(t.x - l.x) < l.half) { lane = l; break; }
    const near = lane !== null;
    // tips grow at a steady pace (no stop-and-go), a little faster on the
    // photo's bright veins, slower in the dark; near the visitor faster still
    const pace = GROW_SPEED * ramp * growBoost * (0.6 + 0.8 * mapAt(t.x, t.y)) * (near ? 3 : 1);
    t.grow += pace;
    const steps = floor(t.grow);
    t.grow -= steps;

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

  // feel for other roots ahead and turn away from them, so the colony fans
  // out into empty space instead of crowding (hyphae avoid each other)
  const own = (gx, gy) => {
    const cx = floor(gx / CELL), cy = floor(gy / CELL);
    if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) return 0;
    const o = grid[cy * cols + cx];
    return o !== 0 && o !== t.id ? 1 : 0;
  };
  const FEEL = 10;
  const oL = own(t.x + cos(t.a - 0.5) * FEEL, t.y + sin(t.a - 0.5) * FEEL);
  const oR = own(t.x + cos(t.a + 0.5) * FEEL, t.y + sin(t.a + 0.5) * FEEL);
  t.a += (oL - oR) * AVOID * 0.2;

  // roots growing back to the middle steer toward the start point and end there
  if (t.inward) {
    let back = atan2(oy - t.y, ox - t.x) - t.a;
    back = atan2(sin(back), cos(back));
    t.a += back * INWARD_PULL;
    if (Math.hypot(t.x - ox, t.y - oy) < 10) return false;
  } else if (!t.sprout) {
    // keep heading outward, away from where the colony started
    let out = atan2(t.y - oy, t.x - ox) - t.a;
    out = atan2(sin(out), cos(out));
    t.a += out * RADIAL;
  }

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
  const fused = t.steps > 10 && owner !== 0 && owner !== t.id && random() < (t.inward ? 0.05 : 0.5); // inward roots push on through

  if (!drawSegment(t.x, t.y, nx, ny, t.w, t.id)) return false;
  markGrid(nx, ny, t.w, t.id);

  t.x = nx;
  t.y = ny;
  t.steps++;
  t.w *= 0.998;
  totalSteps++;
  if (fused) return false;

  // feather shoots are short and do not branch further
  if (t.feather) return t.steps < t.life;

  if (t.steps % 8 === 0) anchors.push({ x: t.x, y: t.y, a: t.a, w: t.w, die: millis() + rootLife(t.w) });

  // strands starve in the dark parts of the photo
  const here = mapAt(t.x, t.y);
  if (t.steps > 20 && here < 0.12 && random() < 0.04) return false;

  // branch behind the tip, more often on bright veins; the branch is thinner
  // than its parent and leaves at 30–65°
  if (t.w > 1.1 && t.steps > 6 && random() < 0.03 + 0.06 * here) {
    const side = random() < 0.5 ? -1 : 1;
    addTip(t.x, t.y, t.a + side * random(BRANCH_MIN, BRANCH_MAX), t.w * 0.7, false, t.sprout);
    t.w *= 0.93;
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
  if (r <= R_RIM) {
    W.x = (fx / r) * ROOT_INSET;
    W.y = (fy / r) * ROOT_INSET;
    W.z = f * (1 - 1 / r);                          // the wall appears at size r at this depth
  } else {
    // past the corridor's mouth the roots spread out flat, like a rim, all
    // the way past the screen's border (instead of coming ever closer to you)
    W.x = (fx / R_RIM) * ROOT_INSET;
    W.y = (fy / R_RIM) * ROOT_INSET;
    W.z = f * (1 - 1 / R_RIM);
  }
}

// store one root segment in 3D; returns false when the store is full
function drawSegment(x0, y0, x1, y1, w, id = 0) {
  if (segCount >= MAX_SEGS) return false;
  const i = segCount * 7;
  toWorld(x0, y0);
  segs[i] = W.x; segs[i + 1] = W.y; segs[i + 2] = W.z;
  toWorld(x1, y1);
  segs[i + 3] = W.x; segs[i + 4] = W.y; segs[i + 5] = W.z;
  segs[i + 6] = w;
  segBorn[segCount] = millis();
  segDie[segCount] = millis() + rootLife(w);
  segGX[segCount] = x1; segGY[segCount] = y1;
  segId[segCount] = id;
  segSeed[segCount] = random(100000);
  segCount++;
  return true;
}

// how long a root of width w lives (ms): thin hyphae die young, cords last
function rootLife(w) {
  return ROOT_LIFETIME * 1000 * random(0.6, 1.4) * (1 + CORD_LIFE * min(1, w / 8));
}

// every second: clear away roots that have faded out, free their cells in the
// growth grid so new roots can grow there again, and drop dead branch points
function cullDeadRoots() {
  const now = millis();
  if (now - lastCull < 1000) return;
  lastCull = now;
  const gone = ROOT_FADE * 1000;
  let n = 0;
  for (let k = 0; k < segCount; k++) {
    if (now > segDie[k] + gone) {                   // faded out: drop it, and remember the place
      if (!returning && gaps.length < 600 && random() < REGROW_SPOTS) {
        gaps.push({ x: segGX[k], y: segGY[k], at: now + REGROW_DELAY * 1000 * random(0.5, 1.5) });
      }
      continue;
    }
    if (n !== k) {
      segs.copyWithin(n * 7, k * 7, k * 7 + 7);
      segBorn[n] = segBorn[k]; segDie[n] = segDie[k];
      segGX[n] = segGX[k]; segGY[n] = segGY[k];
      segId[n] = segId[k]; segSeed[n] = segSeed[k];
    }
    n++;
  }
  if (n === segCount) return;                       // nothing died
  segCount = n;
  grid.fill(0);
  for (let k = 0; k < segCount; k++) markGrid(segGX[k], segGY[k], segs[k * 7 + 6], segId[k]);
  for (const t of tips) markGrid(t.x, t.y, t.w, t.id);
  anchors = anchors.filter((an) => now < an.die);
}

// draw every root as a cloud of dots in perspective. The dots of each piece
// sit at fixed random spots along and across it (the same every frame, so
// they don't flicker); thick roots get more dots, scattered wider. Dots are
// grouped by brightness and size, so the whole cloud costs only a few fills.
function hash(n) {
  const v = Math.sin(n * 12.9898) * 43758.5453;
  return v - Math.floor(v);
}

function drawRoots() {
  const ctx = drawingContext;
  const paths = new Map();
  const cores = new Map();                          // the thin lines along the middle of the roots
  const wave = ROOT_BREATH * U;
  const now = millis();
  // smooth animation: thin out the dots when there are too many or frames get slow
  const slow = deltaTime > 1000 / TARGET_FPS * 1.15;
  perfScale = slow ? max(0.15, perfScale * 0.96) : min(1, perfScale * 1.01);
  let wanted = 0;                                   // dots the cloud would have without thinning

  for (let k = 0; k < segCount; k++) {
    const i = k * 7;
    // roots slowly rise and sink with the breath
    const z0 = segs[i + 2] + wave * sin(breathPhase * 0.7 + segs[i + 1] * 0.01);
    const z1 = segs[i + 5] + wave * sin(breathPhase * 0.7 + segs[i + 4] * 0.01);
    project(segs[i], segs[i + 1], z0);
    const x0 = P.x, y0 = P.y, s0 = P.s;
    project(segs[i + 3], segs[i + 4], z1);
    const x1 = P.x, y1 = P.y, sm = (s0 + P.s) * 0.5;

    // old thick roots slowly swell into cords; thin hyphae barely change
    const age = min(1, (now - segBorn[k]) / (CORD_TIME * 1000));
    const cord = 1 + CORD_THICKEN * age * min(1, segs[i + 6] / 6);
    const w = segs[i + 6] * cord * sm * ROOT_THICK;  // near roots look thicker
    const near = sm / zoom;                         // 1 = at the screen, small = deep in the corridor
    // a smooth gradient into the dark: evenly spaced in brightness, not in depth
    // a dying root fades into the dark and loses its dots one by one
    const fade = constrain(1 - (now - segDie[k]) / (ROOT_FADE * 1000), 0, 1);
    if (fade <= 0) continue;
    // fresh growth flares up bright and big, then settles: you see roots growing back
    const fresh = constrain(1 - (now - segBorn[k]) / (NEW_GLOW * 1000), 0, 1);
    let bright = lerp(HALL_END, 255, Math.pow(constrain(near, 0, 1), HALL_FADE));
    bright = lerp(bright, 255, fresh * 0.85) * fade;
    const shade = round((bright / 255) * (HALL_STEPS - 1)); // 0 dark .. bright
    const size = max(0.5, POINT_SIZE * Math.sqrt(sm) * (1 + 0.6 * fresh)); // near and fresh dots bigger
    const si = min(99, round(size * 4));            // size in quarter pixels
    const key = shade * 100 + si;

    let path = paths.get(key);
    if (!path) { path = new Path2D(); paths.set(key, path); }

    // the thin core line, so each root reads as a clear shape under its dots
    if (CORE_WIDTH > 0) {
      const cs = round(shade * CORE_BRIGHT);
      const cw = min(40, max(1, round(w * CORE_WIDTH * 2)));  // width in half pixels
      const ck = cs * 100 + cw;
      let core = cores.get(ck);
      if (!core) { core = new Path2D(); cores.set(ck, core); }
      core.moveTo(x0, y0);
      core.lineTo(x1, y1);
    }
    // across the root, on screen
    const dx = x1 - x0, dy = y1 - y0;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    const nAll = constrain(round(w * POINT_DENSITY), 1, POINT_MAX) * Math.sqrt(fade);
    wanted += nAll;
    // thinned evenly: each root keeps the same dots, it just shows fewer of them
    // (the core line keeps the root visible even with no dots left)
    const n = floor(nAll * dotScale + hash(segSeed[k] + 99));
    const half = size / 2;
    for (let j = 0; j < n; j++) {
      const seed = segSeed[k] + j * 5;
      const u = hash(seed);
      // denser near the middle of the root, thinning out to the sides
      const v = (hash(seed + 1) + hash(seed + 2) - 1) * w * POINT_SPREAD;
      path.rect(x0 + dx * u + nx * v - half, y0 + dy * u + ny * v - half, size, size);
    }
  }

  dotScale = min(MAX_DOTS / max(wanted, 1), 1) * perfScale;  // used next frame

  ctx.save();
  ctx.globalAlpha = rootAlpha;
  ctx.lineCap = 'round';
  for (const [key, core] of cores) {
    const g = round((255 * floor(key / 100)) / (HALL_STEPS - 1));
    ctx.strokeStyle = `rgb(${g},${g},${g})`;
    ctx.lineWidth = (key % 100) / 2;
    ctx.stroke(core);
  }
  for (const [key, path] of paths) {
    const shade = floor(key / 100), si = key % 100;
    const g = round((255 * shade) / (HALL_STEPS - 1)); // deep in the hall dark, near dots pure white, dying ones fading
    ctx.fillStyle = `rgb(${g},${g},${g})`;
    ctx.fill(path);
  }

  // the growing front glows a little brighter
  for (const t of tips) {
    toWorld(t.x, t.y);
    project(W.x, W.y, W.z + wave * sin(breathPhase * 0.7 + W.y * 0.01));
    // roots growing back (toward a gap or a visitor) have a big bright head
    const tg = t.sprout ? 255 : hallShade(constrain(P.s / zoom, 0, 1)); // dark at the end of the hall too
    ctx.fillStyle = `rgb(${tg},${tg},${tg})`;
    const r = (t.feather ? 0.6 : 0.8 + t.w * 0.15) * POINT_SIZE * Math.sqrt(P.s) * (t.sprout ? 1.8 : 1);
    ctx.beginPath();
    ctx.arc(P.x, P.y, r, 0, TWO_PI);
    ctx.fill();
  }
  ctx.restore();
}

// brightness of a root by how near it is (0 = end of the hall, 1 = at the screen)
function hallShade(near) {
  return round(lerp(HALL_END, 255, Math.pow(near, HALL_FADE)));
}

// ─────────────────────────────────────────────
// SPORES — the end of a life: the roots break up into spores that drift off
// down the hall into the distance, then everything starts from the beginning
// ─────────────────────────────────────────────

// a second person walks in: all the roots turn into spores and fly off, then it
// grows again from one point. Only once per visit of two or more.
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
