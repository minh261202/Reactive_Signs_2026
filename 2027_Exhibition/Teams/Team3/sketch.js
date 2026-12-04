// NETWORK GLOBE — black and white, organic. Main inspiration:
// Bildschirmfoto 2026-12-03 um 14.20.50.png
// A big wire globe filled with a 3D network that branches from the centre out
// to the globe's shell. Every branch ends in a radial "umbel" cluster: gently
// curved spokes to small hubs, each hub a burst of round dots of different
// sizes (like dill flowers). Clusters come in very different sizes, drift a
// little on their own and open quickly one after another. Far clusters are dim,
// near ones bright and crisp. Curved links and faint fan sheets join the branches.
// The globe keeps changing shape: sphere, egg, disc, blob, peanut (faster while
// people move), and the network bends with it. Clusters sit on four nested
// layers inside it.
// Plain black background (the slime-mould haze can be switched on: SHOW_SLIME).
// (The previous version is saved as "sketch before globe.js".)
//
// Made for the RealSense looking down from above (every person is tracked):
//   left / right   -> the globe turns with you and fills up with more clusters
//                     (denser the more you move; it thins out again when you
//                     stand still)
//   forward (up)   -> you go into the globe (zoom)
//   near a cluster -> it blooms: grows, lights up, and a fan of fine lines
//                     joins you to its dots
// Keys:  R = restart   S = save PNG   F = show fps

// ── settings ──
const PALETTE = 'bw';         // 'bw' (black and white) or 'picture' (yellow / green on dark purple)
const GLOBE_R = 330;          // globe radius (px at 1200 px tall); bigger than the poster is wide, like the picture
const FOCAL = 1300;           // camera lens: smaller = stronger perspective
const HUBS1 = 12;             // main branches from the centre
const HUBS2 = [3, 6];         // clusters on each main branch (min, max)
const CENTRE_CLUSTERS = 3;    // big clusters near the middle
const SPOKES = [8, 26];       // spokes per cluster (min, max)
const DOTS = [4, 12];         // square dots per spoke (min, max)
const UMBEL_SCALE = 1;        // size of all clusters
const DEPTH_LEVELS = 6;       // brightness steps from far to near
const AUTO_SPIN = 0.05;       // how fast the globe turns by itself
const ZOOM_NEAR = 1.35;       // zoom when a person stands far forward
const BLOOM_R = 150;          // how close (px) a person must be to make a cluster bloom
const OPEN_SPREAD = 1.5;      // seconds over which the clusters start opening
const GROW_TIME = 0.9;        // seconds one cluster takes to open
const CURVE = 0.18;           // how much links and spokes bend (0 = straight)
const DRIFT = 3;              // how far (px) the clusters drift on their own
const PIXEL_DENSITY = 1.5;    // drawing resolution on sharp screens (lower = smoother, 1 = fastest)
// layers: clusters sit on nested shells inside the globe (fractions of the radius)
const LAYERS = [0.42, 0.62, 0.8, 0.97];
const SHOW_LAYER_RINGS = true; // faint rings that show the inner shells
// density: moving left / right fills the globe with extra clusters
const EXTRA_CLUSTERS = 70;    // clusters that only appear with movement
const DENSE_GROW = 0.012;     // how fast moving fills it (per frame at full speed)
const DENSE_FADE = 0.0012;    // how fast it thins out again when nobody moves
// shapes: the globe morphs from one shape into the next
const SHAPE_HOLD = 6;         // seconds a shape holds
const SHAPE_MORPH = 4;        // seconds the change into the next shape takes
const SHAPES = [
  // sx, sy, sz: stretch along each axis; lump: bumps; f: how many bumps; pinch: squeezed waist
  { name: 'sphere', sx: 1, sy: 1, sz: 1, lump: 0, f: 3, pinch: 0 },
  { name: 'egg', sx: 0.75, sy: 1.45, sz: 0.75, lump: 0, f: 3, pinch: 0 },
  { name: 'disc', sx: 1.25, sy: 0.6, sz: 1.25, lump: 0.05, f: 3, pinch: 0 },
  { name: 'blob', sx: 1, sy: 1.1, sz: 1, lump: 0.22, f: 3, pinch: 0 },
  { name: 'peanut', sx: 0.85, sy: 1.35, sz: 0.85, lump: 0.04, f: 4, pinch: 0.45 },
];
// slime haze in the back
const SHOW_SLIME = false;    // true = faint slime-mould haze behind the globe, false = plain black
const SLIME_AMOUNT = 0.5;     // how visible the slime is (0..1)
const SW = 240, SH = 600;     // slime simulation grid (cells)
const AGENTS = 16000;         // slime agents (one per cell at most)
const SENSE_ANGLE = 0.4;      // how far left/right an agent feels (radians)
const SENSE_DIST = 9;         // how far ahead it feels (cells)
const TURN = 0.75;            // how sharply it turns (radians)
const DEPOSIT = 5;            // trail an agent leaves per step
const DECAY = 0.9;            // how quickly trails fade (lower = thinner net)
const GLOW = 5;               // trail strength that shows as full
const PERSON_FOOD = 3;        // how strongly people attract the slime
const CLUSTER_FOOD = 0.6;     // how strongly clusters attract the slime

const PALETTES = {
  picture: {
    bg: [30, 21, 33], near: [236, 240, 80], far: [88, 98, 44],
    line: [112, 192, 106], lineFar: [44, 78, 50], globe: [150, 205, 170],
    sheet: [90, 170, 80], slime: [72, 92, 42],
  },
  bw: {
    bg: [0, 0, 0], near: [255, 255, 255], far: [85, 85, 85],
    line: [205, 205, 205], lineFar: [60, 60, 60], globe: [255, 255, 255],
    sheet: [255, 255, 255], slime: [110, 110, 110],
  },
};
const PAL = PALETTES[PALETTE] || PALETTES.picture;

// ── state ──
let U = 1, W0 = 0, H0 = 0, t = 0, startT = 0;
let showFps = false;
let people = [], activity = 0;
let near = 0, yaw = 0, zoomK = 1, cY = 1, sY = 0, cP = 1, sP = 0;
let dense = 0;                // 0..1, how many of the extra clusters are showing
let lastT = 0;
let shapeA = 0, shapeB = 1, shapeT = 0;   // morphing from shape A to shape B
let S = { ...SHAPES[0] };     // the current, blended shape
const Dp = { x: 0, y: 0, z: 0 };          // result of deform()
const P = { x: 0, y: 0, s: 1, d: 0.5 };
let hubs = [];                // {x, y, z, parent, kids, umbel, born, ph, glow, grow, px, py, ps, pd, ends}
const BX = new Float32Array(2048), BY = new Float32Array(2048);
let DOT_COL = [], LINE_COL = [], SIZE_F = [];

const ax = new Float32Array(AGENTS), ay = new Float32Array(AGENTS), ah = new Float32Array(AGENTS);
const occ = new Uint8Array(SW * SH);   // one agent per cell: this is what makes a net, not one thick tube
let trail = new Float32Array(SW * SH), trail2 = new Float32Array(SW * SH);
let simCanvas, simCtx, simImg;

function setup() {
  createPosterCanvas();
  pixelDensity(Math.min(PIXEL_DENSITY, displayDensity()));
  frameRate(60);
  simCanvas = document.createElement('canvas');
  simCanvas.width = SW; simCanvas.height = SH;
  simCtx = simCanvas.getContext('2d');
  simImg = simCtx.createImageData(SW, SH);
  for (let i = 3; i < simImg.data.length; i += 4) simImg.data[i] = 255;
  makeColours();
  build();
}

function build() {
  W0 = width; H0 = height;
  U = height / 1200;
  restart();
}

function restart() {
  startT = millis() * 0.001;
  trail.fill(0); trail2.fill(0);
  occ.fill(0);
  for (let i = 0; i < AGENTS; i++) {
    let x, y;
    do {
      const a = random(TWO_PI), r = Math.sqrt(Math.random());
      x = SW / 2 + Math.cos(a) * r * 100; y = SH / 2 + Math.sin(a) * r * 160;
    } while (occ[(y | 0) * SW + (x | 0)]);
    ax[i] = x; ay[i] = y; ah[i] = random(TWO_PI);
    occ[(y | 0) * SW + (x | 0)] = 1;
  }
  buildTree();
}

function keyPressed() {
  if (key === 'r' || key === 'R') restart();
  if (key === 's' || key === 'S') saveCanvas('network-globe', 'png');
  if (key === 'f' || key === 'F') showFps = !showFps;
}

const ease = (q) => { q = constrain(q, 0, 1); return q * q * (3 - 2 * q); };
const mix = (a, c, f) => a.map((v, i) => Math.round(v + (c[i] - v) * f));

// colours per depth level: far = dim, olive and a little bigger (hazy), near = bright and crisp
function makeColours() {
  DOT_COL = []; LINE_COL = []; SIZE_F = [];
  for (let l = 0; l < DEPTH_LEVELS; l++) {
    const f = l / (DEPTH_LEVELS - 1);
    const d = mix(PAL.far, PAL.near, f), ln = mix(PAL.lineFar, PAL.line, f);
    DOT_COL.push(`rgba(${d[0]},${d[1]},${d[2]},${0.5 + 0.5 * f})`);
    LINE_COL.push(`rgba(${ln[0]},${ln[1]},${ln[2]},${0.3 + 0.45 * f})`);
    SIZE_F.push(1.8 - 0.8 * f);
  }
}

// ─────────────────────────────────────────────
// THE NETWORK — centre -> main branches -> clusters near the shell
// ─────────────────────────────────────────────

function randomDir() {
  const z = random(-1, 1), a = random(TWO_PI), r = Math.sqrt(1 - z * z);
  return [Math.cos(a) * r, Math.sin(a) * r, z];
}

function addHub(x, y, z, parent, size, normal, need = 0) {
  hubs.push({
    x, y, z, parent, kids: [],
    need,                              // 0 = always there, else the density it needs to appear
    vis: need === 0 ? 1 : 0,           // 0..1, how far it has appeared
    umbel: size > 0 ? makeUmbel(size, normal) : null,
    born: random(0, OPEN_SPREAD) + (parent > 0 ? 0.4 : 0),   // clusters open one after another
    ph: random(TWO_PI), glow: 0, grow: 0,
    bend: random(-1, 1),               // how its link curves
    wx: x, wy: y, wz: z,               // current position (shaped and drifting)
    px: 0, py: 0, ps: 1, pd: 0.5, ends: [],
  });
  const id = hubs.length - 1;
  if (parent >= 0) hubs[parent].kids.push(id);
  return id;
}

function buildTree() {
  hubs = [];
  const R = GLOBE_R * U;
  addHub(0, 0, 0, -1, 0, null);                       // the centre
  const branches = [];
  // a cluster on one of the layers, spread around its branch's direction.
  // Inner layers carry smaller clusters.
  const cluster = (h1, d, size, need) => {
    const o = randomDir();
    let d2 = [d[0] + o[0] * 0.6, d[1] + o[1] * 0.6, d[2] + o[2] * 0.6];
    const l = Math.hypot(...d2);
    d2 = d2.map((v) => v / l);
    const li = floor(random(LAYERS.length));
    const r2 = LAYERS[li] * R * random(0.97, 1.03);
    const s = size * lerp(0.6, 1, li / (LAYERS.length - 1));
    addHub(d2[0] * r2, d2[1] * r2, d2[2] * r2, h1, s, d2, need);
  };
  for (let i = 0; i < HUBS1; i++) {
    const d = randomDir(), r = random(0.25, 0.38) * R;
    // some main branches carry a small cluster of their own
    const h1 = addHub(d[0] * r, d[1] * r, d[2] * r, 0, Math.random() < 0.4 ? random(0.4, 0.7) : 0, d);
    branches.push([h1, d]);
    const n2 = floor(random(HUBS2[0], HUBS2[1] + 1));
    // mostly small clusters, a few big ones
    for (let j = 0; j < n2; j++) cluster(h1, d, 0.45 + Math.pow(Math.random(), 2.5) * 1.3, 0);
  }
  for (let i = 0; i < CENTRE_CLUSTERS; i++) {
    const d = randomDir(), r = random(0.08, 0.22) * R;
    addHub(d[0] * r, d[1] * r, d[2] * r, 0, random(1.3, 1.9), null);
  }
  // extra clusters, hidden until movement makes the globe denser
  for (let i = 0; i < EXTRA_CLUSTERS; i++) {
    const [h1, d] = random(branches);
    cluster(h1, d, random(0.35, 0.9), random(0.03, 1));
  }
}

// the current shape, applied to a world point -> Dp.
// Directions keep their bumps as the shape turns, and the bumps move slowly.
function deform(x, y, z) {
  const r = Math.hypot(x, y, z) || 1;
  const nx = x / r, ny = y / r, nz = z / r;
  let k = 1 + S.lump * (Math.sin(S.f * nx + t * 0.5) * Math.cos(S.f * ny - t * 0.4) + 0.5 * Math.sin(S.f * nz + t * 0.3));
  k *= 1 - S.pinch * Math.exp(-ny * ny * 10);          // squeezed waist (peanut)
  Dp.x = x * S.sx * k; Dp.y = y * S.sy * k; Dp.z = z * S.sz * k;
}

// move on through the shapes; movement speeds the change up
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

// one cluster around (0,0,0): x, y, z, parent point (-1 = the hub), level (1 = spoke end, 2 = dot), bend
// The disc faces outward from the globe's centre (normal), so clusters near the
// shell show up as tilted rings and ellipses, like in the picture.
function makeUmbel(size, normal) {
  const n = normal || randomDir();
  let [nx, ny, nz] = n;
  let ux = ny, uy = -nx, uz = 0;
  if (Math.hypot(ux, uy) < 0.2) { ux = 0; uy = nz; uz = -ny; }
  const l = Math.hypot(ux, uy, uz);
  ux /= l; uy /= l; uz /= l;
  const vx = ny * uz - nz * uy, vy = nz * ux - nx * uz, vz = nx * uy - ny * ux;

  const out = [];
  const at = (cx, cy, cz, th, r, dome, parent, level) => {
    const c = Math.cos(th) * r, s = Math.sin(th) * r;
    out.push(cx + c * ux + s * vx + dome * nx, cy + c * uy + s * vy + dome * ny, cz + c * uz + s * vz + dome * nz,
      parent, level, random(-1, 1));
    return out.length / 6 - 1;
  };
  const R1 = random(20, 32) * size * UMBEL_SCALE * U;
  const n1 = Math.min(40, floor(random(SPOKES[0], SPOKES[1]) * Math.sqrt(size)));
  for (let i = 0; i < n1; i++) {
    const th = ((i + random(-0.25, 0.25)) / n1) * TWO_PI;
    const r = R1 * random(0.8, 1.05);
    const k = at(0, 0, 0, th, r, r * random(0.25, 0.5), -1, 1);
    const o = k * 6;
    const n2 = floor(random(DOTS[0], DOTS[1] + 1)), R2 = R1 * random(0.22, 0.38);
    for (let j = 0; j < n2; j++) {
      const r2 = R2 * random(0.7, 1);
      at(out[o], out[o + 1], out[o + 2], ((j + random(-0.3, 0.3)) / n2) * TWO_PI, r2, r2 * 0.5, k, 2);
    }
  }
  return new Float32Array(out);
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
// SLIME MOULD — Physarum: sense ahead, turn toward the stronger trail, step, deposit
// ─────────────────────────────────────────────

function feed(cx, cy, r, amount) {
  const r2 = r * r;
  for (let y = Math.max(1, (cy - r) | 0); y <= Math.min(SH - 2, (cy + r) | 0); y++) {
    for (let x = Math.max(1, (cx - r) | 0); x <= Math.min(SW - 2, (cx + r) | 0); x++) {
      const d2 = (x - cx) ** 2 + (y - cy) ** 2;
      if (d2 < r2) trail[y * SW + x] += amount * (1 - d2 / r2);
    }
  }
}

function stepSlime() {
  // food: the centre, the clusters (where they are on screen right now), the people
  const cs = width / SW;
  feed(SW / 2, SH / 2, 16, 0.8);
  for (const h of hubs) if (h.umbel) feed(h.px / cs, h.py / cs, 4, CLUSTER_FOOD * h.grow);
  for (const p of people) feed(p.sx / cs, p.sy / cs, 9, PERSON_FOOD);

  const T = trail;
  const at = (x, y) => (x < 0 || y < 0 || x >= SW || y >= SH ? -1 : T[(y | 0) * SW + (x | 0)]);
  for (let i = 0; i < AGENTS; i++) {
    const x = ax[i], y = ay[i];
    let h = ah[i];
    const F = at(x + Math.cos(h) * SENSE_DIST, y + Math.sin(h) * SENSE_DIST);
    const L = at(x + Math.cos(h - SENSE_ANGLE) * SENSE_DIST, y + Math.sin(h - SENSE_ANGLE) * SENSE_DIST);
    const R = at(x + Math.cos(h + SENSE_ANGLE) * SENSE_DIST, y + Math.sin(h + SENSE_ANGLE) * SENSE_DIST);
    if (F > L && F > R) { /* keep going */ }
    else if (F < L && F < R) h += Math.random() < 0.5 ? TURN : -TURN;
    else if (L > R) h -= TURN;
    else if (R > L) h += TURN;
    h += (Math.random() - 0.5) * 0.1;
    const nx = x + Math.cos(h), ny = y + Math.sin(h);
    if (nx < 1 || ny < 1 || nx >= SW - 1 || ny >= SH - 1) { ah[i] = random(TWO_PI); continue; }
    const from = (y | 0) * SW + (x | 0), to = (ny | 0) * SW + (nx | 0);
    if (to !== from && occ[to]) { ah[i] = random(TWO_PI); continue; }   // cell taken: turn somewhere else
    occ[from] = 0; occ[to] = 1;
    ax[i] = nx; ay[i] = ny; ah[i] = h;
    T[to] += DEPOSIT;
  }

  // spread and fade the trails
  const O = trail2;
  for (let y = 1; y < SH - 1; y++) {
    const r0 = (y - 1) * SW, r1 = y * SW, r2 = (y + 1) * SW;
    for (let x = 1; x < SW - 1; x++) {
      O[r1 + x] = (T[r0 + x - 1] + T[r0 + x] + T[r0 + x + 1] + T[r1 + x - 1] + T[r1 + x] + T[r1 + x + 1] +
        T[r2 + x - 1] + T[r2 + x] + T[r2 + x + 1]) * (DECAY / 9);
    }
  }
  trail = O; trail2 = T;
}

// the slime as a dim haze in the background colour
function drawSlime(ctx) {
  const d = simImg.data, T = trail, bg = PAL.bg, sc = PAL.slime;
  for (let i = 0; i < SW * SH; i++) {
    const v = 1 - Math.exp(-T[i] / GLOW);
    const a = v * v * SLIME_AMOUNT;
    d[i * 4] = bg[0] + (sc[0] - bg[0]) * a;
    d[i * 4 + 1] = bg[1] + (sc[1] - bg[1]) * a;
    d[i * 4 + 2] = bg[2] + (sc[2] - bg[2]) * a;
  }
  simCtx.putImageData(simImg, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(simCanvas, 0, 0, width, height);
}

// ─────────────────────────────────────────────
// 3D — world origin at the centre of the globe, y down, z toward the viewer
// ─────────────────────────────────────────────

function project(x, y, z) {
  const x1 = x * cY + z * sY;
  const z1 = -x * sY + z * cY;
  const y1 = y * cP - z1 * sP;
  const z2 = y * sP + z1 * cP;
  const f = FOCAL * U;
  const s = (f / Math.max(f - z2, f * 0.2)) * zoomK;
  P.x = width / 2 + x1 * s; P.y = height / 2 + y1 * s; P.s = s;
  P.d = constrain(0.5 + z2 / (2 * GLOBE_R * U), 0, 1);
}

const levelOf = (d) => Math.min(DEPTH_LEVELS - 1, Math.floor(d * DEPTH_LEVELS));

// ─────────────────────────────────────────────

function draw() {
  if (width !== W0 || height !== H0) build();
  const now = millis() * 0.001;
  const dt = Math.min(0.05, Math.max(0, now - lastT));
  lastT = now;
  t = now;
  const age = now - startT;
  updatePeople();
  updateShape(dt);

  // density: moving sideways fills the globe, standing still lets it thin out
  let sideMove = 0;
  for (const p of people) sideMove = Math.max(sideMove, Math.abs(p.vx));
  dense = constrain(dense + constrain(sideMove / (6 * U), 0, 1) * DENSE_GROW - DENSE_FADE, 0, 1);

  // camera: people left/right turn the globe, forward goes into it
  let top = 1, sumX = 0;
  for (const p of people) { top = Math.min(top, p.sy / height); sumX += p.sx; }
  near += (constrain(1 - top, 0, 1) - near) * 0.03;
  const side = constrain((sumX / Math.max(1, people.length) / width) * 2 - 1, -1, 1);
  yaw += (side * 0.9 + t * AUTO_SPIN - yaw) * 0.03;
  const pitch = 0.25 + 0.1 * Math.sin(t * 0.07);
  cY = Math.cos(yaw); sY = Math.sin(yaw);
  cP = Math.cos(pitch); sP = Math.sin(pitch);
  zoomK = lerp(1, ZOOM_NEAR, ease(near));

  // hubs: where they are on screen, how far they have opened, whether someone is near
  for (const h of hubs) {
    // the network takes on the globe's current shape
    deform(h.x, h.y, h.z);
    h.wx = Dp.x + Math.sin(t * 0.5 + h.ph) * DRIFT * U;
    h.wy = Dp.y + Math.cos(t * 0.4 + h.ph * 1.3) * DRIFT * U;
    h.wz = Dp.z;
    project(h.wx, h.wy, h.wz);
    h.px = P.x; h.py = P.y; h.ps = P.s; h.pd = P.d;
    // extra clusters appear (link first, then the cluster) once it is dense enough
    h.vis += ((dense >= h.need ? 1 : 0) - h.vis) * 0.06;
    h.grow = ease((age - h.born) / GROW_TIME) * ease((h.vis - 0.3) / 0.7);
    let close = 0;
    if (h.umbel) {
      for (const p of people) close = Math.max(close, 1 - Math.hypot(p.sx - h.px, p.sy - h.py) / (BLOOM_R * U));
    }
    h.glow += (Math.max(0, close) - h.glow) * 0.06;
  }

  const ctx = drawingContext;
  if (SHOW_SLIME) {
    stepSlime();
    drawSlime(ctx);
  } else {
    ctx.fillStyle = `rgb(${PAL.bg.join(',')})`;
    ctx.fillRect(0, 0, width, height);
  }

  buildGlobe();                // computed once, drawn in two halves
  drawGlobe(ctx, false);       // back half of the globe
  drawNetwork(ctx);
  drawGlobe(ctx, true);        // front half
  drawFans(ctx);

  if (showFps) {
    ctx.fillStyle = '#fff';
    ctx.font = `${12 * U + 4}px monospace`;
    ctx.fillText(`${frameRate().toFixed(0)} fps  people ${people.length}  clusters ${hubs.filter((h) => h.umbel && h.grow > 0.05).length}  dense ${(dense * 100) | 0}%  shape ${SHAPES[shapeA].name} > ${SHAPES[shapeB].name}`, 10, height - 10);
  }
}

// ─────────────────────────────────────────────
// GLOBE — thin wire sphere: meridians, the equator and two parallels,
// slightly uneven, in the current shape. Computed once per frame.
// ─────────────────────────────────────────────

let globe = null;
function buildGlobe() {
  const R0 = GLOBE_R * U;
  globe = { outerF: new Path2D(), outerB: new Path2D(), innerF: new Path2D(), innerB: new Path2D() };
  // one ring of the globe at radius R, split into its front and back halves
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
  for (let m = 0; m < 6; m++) line(globe.outerF, globe.outerB, R0, meridian((m / 6) * Math.PI), m);
  for (const la of [-0.75, 0, 0.75]) line(globe.outerF, globe.outerB, R0, parallel(la), la * 5);
  // the inner shells the clusters sit on: an equator and one meridian each
  if (SHOW_LAYER_RINGS) {
    for (let i = 0; i < LAYERS.length - 1; i++) {
      const R = LAYERS[i] * R0;
      line(globe.innerF, globe.innerB, R, parallel(0), i * 2);
      line(globe.innerF, globe.innerB, R, meridian(i * 1.1 + 0.4), i * 3);
    }
  }
}

function drawGlobe(ctx, frontHalf) {
  const g = PAL.globe;
  ctx.save();
  ctx.lineWidth = 0.7 * U;
  ctx.strokeStyle = `rgba(${g[0]},${g[1]},${g[2]},${frontHalf ? 0.32 : 0.13})`;
  ctx.stroke(frontHalf ? globe.outerF : globe.outerB);
  ctx.lineWidth = 0.5 * U;
  ctx.strokeStyle = `rgba(${g[0]},${g[1]},${g[2]},${frontHalf ? 0.14 : 0.06})`;
  ctx.stroke(frontHalf ? globe.innerF : globe.innerB);
  ctx.restore();
}

// ─────────────────────────────────────────────
// NETWORK — curved links, fan sheets and clusters of round dots, sorted into depth levels
// ─────────────────────────────────────────────

// a gently bowed line from (x0, y0) to (x1, y1); bend -1..1 picks the side and amount
function curveTo(path, x0, y0, x1, y1, bend) {
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  const k = bend * CURVE;
  path.moveTo(x0, y0);
  path.quadraticCurveTo(mx - (y1 - y0) * k, my + (x1 - x0) * k, x1, y1);
}

function drawNetwork(ctx) {
  // dots are drawn as tiny round-capped strokes, grouped by size: one stroke call
  // per group instead of one circle per dot
  const DOT_SIZES = 8, DOT_STEP = 0.45 * U;
  const links = [], lines = [], dots = [];
  for (let l = 0; l < DEPTH_LEVELS; l++) {
    links.push(new Path2D()); lines.push(new Path2D());
    const d = [];
    for (let i = 0; i < DOT_SIZES; i++) d.push(new Path2D());
    dots.push(d);
  }
  const sheets = new Path2D();
  const age = t - startT;

  // links from each hub to its parent, drawn out as the hub opens
  for (let i = 1; i < hubs.length; i++) {
    const h = hubs[i], p = hubs[h.parent];
    const g = Math.min(ease((age - h.born + 0.4) / 0.6), ease(h.vis * 1.6));
    if (g <= 0) continue;
    curveTo(links[levelOf((h.pd + p.pd) / 2)], p.px, p.py, lerp(p.px, h.px, g), lerp(p.py, h.py, g), h.bend * 1.3);
  }

  // translucent sheets fanning from main branches to their clusters
  for (const h of hubs) {
    if (h.parent !== 0 || h.kids.length < 3) continue;
    const ks = h.kids.map((k) => hubs[k]).filter((k) => k.grow > 0.05);
    for (const k of ks) k.ang = Math.atan2(k.py - h.py, k.px - h.px);
    ks.sort((a, c) => a.ang - c.ang);
    for (let i = 0; i + 1 < ks.length; i++) {
      sheets.moveTo(h.px, h.py);
      sheets.lineTo(ks[i].px, ks[i].py);
      sheets.lineTo(ks[i + 1].px, ks[i + 1].py);
      sheets.closePath();
    }
  }

  // clusters: curved spokes to small hubs, each hub a burst of round dots
  const margin = 150 * U;
  for (const h of hubs) {
    h.ends = [];
    if (!h.umbel || h.grow <= 0) continue;
    // skip clusters that are off the poster
    const m = margin * h.ps;
    if (h.px < -m || h.px > width + m || h.py < -m || h.py > height + m) continue;
    const g = h.grow * (1 + 0.35 * h.glow) * (1 + 0.04 * Math.sin(t * 1.3 + h.ph));
    const lvl = Math.min(DEPTH_LEVELS - 1, levelOf(h.pd) + Math.round(h.glow * 2)); // near people: brighter
    const L = lines[lvl], D = dots[lvl], sf = SIZE_F[lvl];
    const pts = h.umbel, n = pts.length / 6;
    let first = true;
    for (let k = 0; k < n; k++) {
      const o = k * 6;
      const level = pts[o + 4];
      project(h.wx + pts[o] * g, h.wy + pts[o + 1] * g, h.wz + pts[o + 2] * g);
      BX[k] = P.x; BY[k] = P.y;
      const par = pts[o + 3];
      if (level === 2) {
        // short spoke to a dot: straight (a curve would not show at this size)
        L.moveTo(BX[par], BY[par]);
        L.lineTo(P.x, P.y);
        const r = 1.05 * U * P.s * sf * (0.6 + 0.8 * ((k * 0.618) % 1));   // dots of different sizes
        const si = Math.min(DOT_SIZES - 1, Math.max(0, Math.round(r / DOT_STEP) - 1));
        D[si].moveTo(P.x, P.y);
        D[si].lineTo(P.x + 0.01, P.y);
        if (h.glow > 0.15) h.ends.push(P.x, P.y);
      } else {
        curveTo(L, h.px, h.py, P.x, P.y, pts[o + 5]);
        // the disc of the cluster, a faint sheet through its spoke ends
        if (first) { sheets.moveTo(P.x, P.y); first = false; } else sheets.lineTo(P.x, P.y);
      }
    }
    if (!first) sheets.closePath();
  }

  const sc = PAL.sheet;
  ctx.save();
  ctx.fillStyle = `rgba(${sc[0]},${sc[1]},${sc[2]},0.05)`;
  ctx.fill(sheets);
  ctx.lineCap = 'round';
  for (let l = 0; l < DEPTH_LEVELS; l++) {   // far first, near on top
    ctx.strokeStyle = LINE_COL[l];
    ctx.lineWidth = 0.7 * U;
    ctx.stroke(links[l]);
    ctx.lineWidth = 0.55 * U;
    ctx.stroke(lines[l]);
    ctx.strokeStyle = DOT_COL[l];
    for (let i = 0; i < DOT_SIZES; i++) {
      ctx.lineWidth = (i + 1) * DOT_STEP * 2;
      ctx.stroke(dots[l][i]);
    }
  }
  // the centre point
  const c = hubs[0];
  ctx.fillStyle = DOT_COL[DEPTH_LEVELS - 1];
  ctx.beginPath();
  ctx.arc(c.px, c.py, 3.2 * U, 0, TWO_PI);
  ctx.fill();
  ctx.restore();
}

// a fan of fine lines from each person to the dots of the nearest blooming cluster
function drawFans(ctx) {
  const path = new Path2D();
  let alpha = 0;
  for (const p of people) {
    let best = null, bd = BLOOM_R * U;
    for (const h of hubs) {
      if (!h.ends.length) continue;
      const d = Math.hypot(h.px - p.sx, h.py - p.sy);
      if (d < bd) { bd = d; best = h; }
    }
    if (!best) continue;
    alpha = Math.max(alpha, best.glow);
    for (let k = 0; k < best.ends.length; k += 2) {
      curveTo(path, p.sx, p.sy, best.ends[k], best.ends[k + 1], ((k * 0.37) % 1) - 0.5);
    }
  }
  const ln = PAL.line, nr = PAL.near;
  ctx.save();
  if (alpha > 0) {
    ctx.strokeStyle = `rgba(${ln[0]},${ln[1]},${ln[2]},${0.4 * alpha})`;
    ctx.lineWidth = 0.5 * U;
    ctx.stroke(path);
  }
  // a small dot where each person stands
  ctx.fillStyle = `rgba(${nr[0]},${nr[1]},${nr[2]},0.8)`;
  for (const p of people) {
    ctx.beginPath();
    ctx.arc(p.sx, p.sy, 2.6 * U, 0, TWO_PI);
    ctx.fill();
  }
  ctx.restore();
}
