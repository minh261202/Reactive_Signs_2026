// ROOTS FROM EVERY SIDE — Team 7, with the 3D roots of Team 1
// Roots grow in from all four edges of the poster toward the middle. Thick
// ropes split into ever finer, feathery fringes, growing in 3D: toward you and
// away from you, near ones bright and thick, far ones dim and thin.
// Roots from different places feel each other: when one comes close to a root
// from somewhere else, it turns toward it and grows into it. Where two meet,
// a small knot lights up. Over time everything becomes one connected net.
// The net breathes: when someone moves up (toward the poster) it begins to
// breathe, swelling and glowing on every in-breath; when nobody moves up for a
// while, the breath slowly fades out again.
// (Earlier versions: "sketch before layers.js", "sketch before halftone.js",
// "sketch before roots only.js".)
//
// Made for the RealSense above the room (poster.blobs); without the camera the
// mouse is one person.
//   nobody there      -> the poster rests: the roots stop growing and dim down
//   someone enters    -> the roots grow in from every side and connect
//   moving up         -> it starts to breathe; the more you move up, the deeper
//   left / right      -> the roots turn a little in 3D
// Keys:  R = restart   S = save PNG   F = show fps

// ── settings ──
const RES = 1.5;              // sharpness on sharp screens (1 = fastest, 2 = sharpest)
// roots
const SOURCES = 14;           // places along the edges where roots come in
const PRIMARIES = 2;          // main roots from each place
const GROW_BUDGET = 40;       // fine-root growth steps per frame (thick roots always grow)
const MAX_SEGS = 30000;
const MAX_TIPS = 2500;
const ROOT_DEPTH = 200;       // how far roots reach toward / away from you
const ROOT_FOCAL = 900;       // lens for the 3D: smaller = stronger perspective
const ROOT_YAW = 0.35;        // how far the roots turn when people move left / right (radians)
const TURN_EPS = 0.0015;      // turn that makes the roots get drawn again
// connecting
const SEEK = 30;              // how far a root feels a root from somewhere else (px)
const SEEK_PULL = 0.3;        // how strongly it turns toward it (0..1)
// breath
const BREATH_RATE = 0.2;      // breaths per second
const BREATH_AMT = 0.06;      // how much the net swells with each breath
const BREATH_GLOW = 0.6;      // the soft glow that comes with the in-breath
const UP_SPEED = 3;           // speed upward (px per frame) that makes it breathe fully
const BREATH_HOLD = 8;        // seconds the breath takes to fade after the last move up
// presence
const LEAVE_AFTER = 6;        // seconds without anyone before it goes to rest
const RESET_AFTER = 40;       // seconds at rest before it starts fresh for the next visitor
const MOUSE_PRESENT = 8;      // without the camera: seconds a still mouse still counts as someone
const REST_LEVEL = 0.45;      // brightness at rest
const PREGROW = 45;           // growth steps done at the start, so the edges already have roots

// ── state ──
let U = 1, W0 = 0, H0 = 0, K = 1;
let showFps = false;
let people = [], lastMouse = -1e9, lastSeen = -1e9;
let awake = 0, clock = 0, restT = 0, lastT = 0;
let energy = 0, breath = 0, px = 0, lastPX = null, lastPY = null;

// roots: segments in 3D and their projection, painted into their own canvas
const s_x0 = new Float32Array(MAX_SEGS), s_y0 = new Float32Array(MAX_SEGS), s_z0 = new Float32Array(MAX_SEGS);
const s_x1 = new Float32Array(MAX_SEGS), s_y1 = new Float32Array(MAX_SEGS), s_z1 = new Float32Array(MAX_SEGS);
const s_w = new Float32Array(MAX_SEGS);
const s_br = new Uint8Array(MAX_SEGS);
const p_x0 = new Float32Array(MAX_SEGS), p_y0 = new Float32Array(MAX_SEGS);
const p_x1 = new Float32Array(MAX_SEGS), p_y1 = new Float32Array(MAX_SEGS);
const p_w = new Float32Array(MAX_SEGS);
let segCount = 0, newFrom = 0, fullRedraw = true;
let tips = [], nextTipId = 1, gcols = 0, grows = 0, OC = 3;
let occSeg, occSrc, occTip;   // a grid over the poster: which root is where
let joints = [];              // where roots from different places met
let rootsC, rctx, hx = 0, hy = 0;
let rYaw = 0, lastYaw = 99, rcY = 1, rsY = 0;
const RP = { x: 0, y: 0, s: 1, d: 0.5 };
const ROOT_LEVELS = 14, ROOT_COLS = [];
for (let i = 0; i < ROOT_LEVELS; i++) {
  const v = Math.round(20 + (i / (ROOT_LEVELS - 1)) * 225);
  ROOT_COLS.push(`rgb(${v},${v},${v})`);
}

function setup() {
  createPosterCanvas();
  pixelDensity(Math.min(2, displayDensity()));
  frameRate(60);
  build();
}

function build() {
  W0 = width; H0 = height;
  U = height / 1200;
  const res = Math.min(RES, pixelDensity());
  rootsC = document.createElement('canvas');
  rootsC.width = Math.round(width * res); rootsC.height = Math.round(height * res);
  K = rootsC.width / width;
  rctx = rootsC.getContext('2d');
  hx = width / 2; hy = height / 2;
  OC = 3 * U;
  restart();
}

function restart() {
  restT = 0;
  startRoots();
  for (let i = 0; i < PREGROW; i++) growRoots(1);   // short roots already reaching in from the edges
}

function keyPressed() {
  if (key === 'r' || key === 'R') restart();
  if (key === 's' || key === 'S') saveCanvas('roots-from-every-side', 'png');
  if (key === 'f' || key === 'F') showFps = !showFps;
}

function mouseMoved() { lastMouse = millis() * 0.001; }

// ─────────────────────────────────────────────
// PEOPLE — everyone the camera sees, with how they move
// ─────────────────────────────────────────────

function updatePeople() {
  const now = [];
  const blobs = poster.blobs;
  const tracked = blobs && blobs.length;
  if (tracked) {
    for (const b of blobs) now.push({ x: b.x <= 1.5 ? b.x * width : b.x, y: b.y <= 1.5 ? b.y * height : b.y });
  } else {
    now.push({ x: poster.position.x, y: poster.position.y });
    // the position moved (mouse or poster library): someone is there
    if (lastPX !== null && (poster.position.x !== lastPX || poster.position.y !== lastPY)) lastMouse = millis() * 0.001;
    lastPX = poster.position.x; lastPY = poster.position.y;
  }
  for (const p of now) {
    let best = null, bd = (120 * U) ** 2;
    for (const o of people) {
      const d = (o.x - p.x) ** 2 + (o.y - p.y) ** 2;
      if (d < bd) { bd = d; best = o; }
    }
    p.vx = best ? best.vx * 0.6 + (p.x - best.x) * 0.4 : 0;
    p.vy = best ? best.vy * 0.6 + (p.y - best.y) * 0.4 : 0;
  }
  people = now;
  // someone is in the room: the camera sees a person, or (without camera) the mouse moved lately
  return tracked || millis() * 0.001 - lastMouse < MOUSE_PRESENT;
}

// ─────────────────────────────────────────────
// ROOTS — coming in from every side, growing in 3D, connecting
// ─────────────────────────────────────────────

function startRoots() {
  segCount = 0; newFrom = 0; fullRedraw = true;
  tips = []; joints = [];
  gcols = Math.ceil(width / OC); grows = Math.ceil(height / OC);
  occSeg = new Int32Array(gcols * grows);
  occSrc = new Int16Array(gcols * grows);
  occTip = new Int32Array(gcols * grows);
  // places spread around the edge; their roots head inward, roughly to the middle
  const m = 2 * U, per = 2 * (width + height);
  for (let k = 0; k < SOURCES; k++) {
    let d = ((k + random(0.2, 0.8)) / SOURCES) * per, x, y;
    if (d < width) { x = d; y = m; }
    else if ((d -= width) < height) { x = width - m; y = d; }
    else if ((d -= height) < width) { x = width - d; y = height - m; }
    else { d -= width; x = m; y = height - d; }
    const toC = Math.atan2(hy - y, hx - x);
    for (let p = 0; p < PRIMARIES; p++) {
      tips.push(makeTip(x, y, 0, toC + random(-0.6, 0.6), random(-0.5, 0.5), random(4, 7.5) * U, 0, k + 1));
    }
  }
}

// a: heading in the poster plane, el: elevation toward (+) / away from (-) the viewer
function makeTip(x, y, z, a, el, w, parentId, src) {
  return {
    x, y, z, a, home: a, el, w, parentId, src,
    id: nextTipId++, steps: 0,
    life: w < 0.9 * U ? floor(random(8, 40)) : Infinity,
  };
}

function addSeg(x0, y0, z0, x1, y1, z1, w, br) {
  if (segCount >= MAX_SEGS) return -1;
  const s = segCount++;
  s_x0[s] = x0; s_y0[s] = y0; s_z0[s] = z0;
  s_x1[s] = x1; s_y1[s] = y1; s_z1[s] = z1;
  s_w[s] = w;
  s_br[s] = br !== undefined ? br : constrain(115 + 140 * Math.min(1, w / (3.5 * U)) + random(-14, 14), 0, 255);
  return s;
}

function growRoots(speed) {
  if (!tips.length) return;
  let thin = 0;
  for (const tp of tips) if (tp.w <= 2 * U) thin++;
  const p = Math.min(1, (GROW_BUDGET * speed) / Math.max(1, thin));
  for (let i = tips.length - 1; i >= 0; i--) {
    const tp = tips[i];
    if ((tp.w <= 2 * U ? Math.random() > p : Math.random() > speed)) continue;
    if (!growTip(tp)) {
      tips[i] = tips[tips.length - 1];
      tips.pop();
    }
  }
}

// look around for the nearest root from another place; turn toward it
function seek(tp) {
  const R = Math.ceil((SEEK * U) / OC), cx = (tp.x / OC) | 0, cy = (tp.y / OC) | 0;
  let best = -1, bd = 1e9;
  for (let dy = -R; dy <= R; dy += 2) {
    const y = cy + dy;
    if (y < 0 || y >= grows) continue;
    for (let dx = -R; dx <= R; dx += 2) {
      const x = cx + dx;
      if (x < 0 || x >= gcols) continue;
      const g = y * gcols + x, s = occSrc[g];
      if (!s || s === tp.src) continue;
      const d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = g; }
    }
  }
  if (best < 0) return;
  const o = occSeg[best] - 1;
  const ta = Math.atan2(s_y1[o] - tp.y, s_x1[o] - tp.x);
  const d = ta - tp.a;
  tp.a += Math.atan2(Math.sin(d), Math.cos(d)) * SEEK_PULL;
  tp.home = tp.a;
  // and in depth, toward its height
  const dz = s_z1[o] - tp.z, dist = Math.hypot(s_x1[o] - tp.x, s_y1[o] - tp.y) + 1;
  tp.el += (Math.atan2(dz, dist) - tp.el) * SEEK_PULL;
}

// returns false when the tip stops
function growTip(tp) {
  const thick = tp.w > 2 * U;
  tp.a += (Math.random() - 0.5) * (thick ? 0.22 : 0.45);
  const d = tp.home - tp.a;
  tp.a += Math.atan2(Math.sin(d), Math.cos(d)) * 0.05;
  const depth = ROOT_DEPTH * U;
  tp.el += (Math.random() - 0.5) * 0.25 - (tp.z / depth) * 0.06;
  tp.el = constrain(tp.el, -1.1, 1.1);
  if (tp.steps % 3 === 0) seek(tp);

  const step = (thick ? 3 : 2.2) * U;
  const ce = Math.cos(tp.el);
  const nx = tp.x + Math.cos(tp.a) * step * ce;
  const ny = tp.y + Math.sin(tp.a) * step * ce;
  const nz = tp.z + Math.sin(tp.el) * step;
  if (nx < 1 || ny < 1 || nx >= width - 1 || ny >= height - 1 || Math.abs(nz) > depth * 1.3) return false;

  const gi = ((ny / OC) | 0) * gcols + ((nx / OC) | 0);
  const os = occSrc[gi];
  if (os && tp.steps > 2) {
    if (os !== tp.src) {
      // a root from somewhere else: grow into it and tie a knot
      const o = occSeg[gi] - 1;
      const s = addSeg(tp.x, tp.y, tp.z, s_x1[o], s_y1[o], s_z1[o], Math.max(tp.w, 1 * U), 255);
      if (s >= 0) joints.push({ s, born: clock, w: tp.w });
      return false;
    }
    // its own kind: fine roots never cross, they stop
    const ot = occTip[gi];
    if (ot !== tp.id && ot !== tp.parentId && tp.w < 4.5 * U) return false;
  }

  const s = addSeg(tp.x, tp.y, tp.z, nx, ny, nz, tp.w);
  if (s < 0) return false;
  occSeg[gi] = s + 1; occSrc[gi] = tp.src; occTip[gi] = tp.id;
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
    tips.push(makeTip(tp.x, tp.y, tp.z, ca, cel, cw, tp.id, tp.src));
    if (tp.w > 2.5 * U) tp.w *= 0.95;
  }
  return true;
}

// the 3D view: turns a little with the people, around the middle of the poster
function rootCamera(yawT) {
  rYaw += (yawT - rYaw) * 0.05;
  rcY = Math.cos(rYaw); rsY = Math.sin(rYaw);
  if (Math.abs(rYaw - lastYaw) > TURN_EPS) { lastYaw = rYaw; fullRedraw = true; }
}

function rootProject(x, y, z) {
  x -= hx;
  const x1 = x * rcY + z * rsY;
  const z1 = -x * rsY + z * rcY;
  const f = ROOT_FOCAL * U;
  const s = f / Math.max(f - z1, f * 0.2);
  RP.x = hx + x1 * s; RP.y = hy + (y - hy) * s; RP.s = s;
  RP.d = constrain(0.5 + z1 / (2 * ROOT_DEPTH * U), 0, 1);
}

// project segment i and return its group: brightness level * 64 + width
function projectSeg(i) {
  rootProject(s_x0[i], s_y0[i], s_z0[i]);
  p_x0[i] = RP.x; p_y0[i] = RP.y;
  const s0 = RP.s, d0 = RP.d;
  rootProject(s_x1[i], s_y1[i], s_z1[i]);
  p_x1[i] = RP.x; p_y1[i] = RP.y;
  const w = s_w[i] * (s0 + RP.s) * 0.5;
  p_w[i] = w;
  const depth = (d0 + RP.d) * 0.5;                  // far roots fade into the dark
  const br = s_br[i] * (0.28 + 0.72 * depth);
  const level = Math.min(ROOT_LEVELS - 1, Math.round((br / 255) * (ROOT_LEVELS - 1)));
  return level * 64 + Math.min(63, Math.round((w / U) * 4));
}

// paint roots into their canvas: only the new ones, or all again after they turned
function paintRoots() {
  const ctx = rctx;
  ctx.setTransform(K, 0, 0, K, 0, 0);
  ctx.lineCap = 'round';
  if (fullRedraw) {
    ctx.clearRect(0, 0, width, height);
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
      ctx.strokeStyle = ROOT_COLS[key >> 6];
      ctx.lineWidth = Math.max(0.5, ((key & 63) / 4) * U);
      ctx.stroke(paths.get(key));
    }
    fullRedraw = false;
  } else {
    for (let s = newFrom; s < segCount; s++) {
      const key = projectSeg(s);
      ctx.strokeStyle = ROOT_COLS[key >> 6];
      ctx.lineWidth = Math.max(0.5, p_w[s]);
      ctx.beginPath();
      ctx.moveTo(p_x0[s], p_y0[s]);
      ctx.lineTo(p_x1[s], p_y1[s]);
      ctx.stroke();
    }
  }
  newFrom = segCount;
}

// the knots where roots met: a flash when they are new, then they breathe
function drawJoints(ctx, b) {
  const calm = new Path2D(), fresh = new Path2D();
  for (const j of joints) {
    rootProject(s_x1[j.s], s_y1[j.s], s_z1[j.s]);
    const age = clock - j.born;
    const r = (1.2 + 0.35 * j.w / U) * U * RP.s * (1 + 0.5 * Math.max(0, b)) * (age < 1.5 ? 1 + 2 * (1 - age / 1.5) : 1);
    const P = age < 1.5 ? fresh : calm;
    P.moveTo(RP.x + r, RP.y);
    P.arc(RP.x, RP.y, r, 0, TWO_PI);
  }
  ctx.fillStyle = 'rgba(235,235,235,0.75)';
  ctx.fill(calm);
  ctx.fillStyle = '#fff';
  ctx.fill(fresh);
}

// ─────────────────────────────────────────────

function draw() {
  if (width !== W0 || height !== H0) build();
  const now = millis() * 0.001;
  const dt = Math.min(0.05, Math.max(0, now - lastT));
  lastT = now;

  // someone in the room? wake up; nobody for a while: slow down to a still rest
  if (updatePeople()) lastSeen = now;
  const there = now - lastSeen < LEAVE_AFTER;
  if (there && awake < 0.05 && restT > RESET_AFTER) restart();   // a fresh start for the next visitor
  awake += ((there ? 1 : 0) - awake) * (there ? 0.03 : 0.012);
  restT = there ? 0 : restT + dt;
  clock += dt * awake;

  // moving up starts the breath; without it, the breath slowly fades out
  let up = 0, sumX = 0;
  for (const p of people) { up = Math.max(up, -p.vy); sumX += p.x; }
  const push = constrain(up / (UP_SPEED * U), 0, 1) * awake;
  if (push > energy) energy += (push - energy) * 0.08;
  else energy *= Math.exp(-dt / BREATH_HOLD);
  breath += dt * BREATH_RATE * TWO_PI * (0.6 + 0.4 * energy);
  const b = Math.sin(breath) * energy;

  // left / right turns the roots a little
  const vx = constrain((sumX / Math.max(1, people.length) / width) * 2 - 1, -1, 1);
  px += (vx * awake - px) * 0.04;
  rootCamera(-px * ROOT_YAW + 0.06 * Math.sin(clock * 0.05));
  if (awake > 0.05) growRoots(awake);
  paintRoots();

  const out = drawingContext;
  out.save();
  out.setTransform(pixelDensity(), 0, 0, pixelDensity(), 0, 0);
  out.fillStyle = '#000';
  out.fillRect(0, 0, width, height);
  // the breath: the whole net swells from the middle, a little more sideways
  const sc = 1 + BREATH_AMT * b;
  out.translate(hx, hy);
  out.scale(sc * (1 + 0.012 * b), sc);
  out.translate(-hx, -hy);
  const level = lerp(REST_LEVEL, 1, awake);
  // a soft glow on the in-breath
  const glow = BREATH_GLOW * energy * Math.max(0, b + 0.3) * level;
  if (glow > 0.01) {
    out.filter = `blur(${((5 + 4 * b) * U).toFixed(2)}px)`;
    out.globalCompositeOperation = 'lighter';
    out.globalAlpha = Math.min(1, glow);
    out.drawImage(rootsC, 0, 0, width, height);
    out.filter = 'none';
    out.globalCompositeOperation = 'source-over';
  }
  out.globalAlpha = Math.min(1, level * (1 + 0.12 * b));
  out.drawImage(rootsC, 0, 0, width, height);
  drawJoints(out, b);
  out.restore();

  if (showFps) {
    const ctx = drawingContext;
    ctx.fillStyle = '#f00';
    ctx.font = `${12 * U + 4}px monospace`;
    ctx.fillText(`${frameRate().toFixed(0)} fps  awake ${awake.toFixed(2)}  breath ${energy.toFixed(2)}  roots ${segCount}  knots ${joints.length}`, 10, height - 10);
  }
}
