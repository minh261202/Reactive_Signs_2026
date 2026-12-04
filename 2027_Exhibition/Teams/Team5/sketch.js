// FILAMENTS — black and white, in 3D
// After images/ref-particles.jpg (a burst of curly filaments) and
// images/ref-network.jpg (clusters of square dots joined by bundled strands).
//
// Middle: a burst of hundreds of fine filaments growing out of a bright core in
//   all directions, like hair or a sea anemone. They wave on their own and curl
//   at their tips.
// Around it: small clusters of square dots, each a little 3D grid. Bundles of
//   curved strands run from the core out to every cluster (and between some
//   clusters), tight in the middle, fanning out to the single dots at the end.
//   Light pulses run along the strands.
// Front: a few technical marks (brackets, dot matrices) that read out the growth
//   and how many people are there.
// Life: it grows out, holds, draws back in, and grows again in a new form.
//
// Made for the RealSense looking down from above (every person is tracked):
//   walking through it    -> the filaments are swept along like hair in the wind,
//                            and spring back
//   moving at all         -> it grows faster, waves faster, more pulses run
//   forward (up)          -> it comes closer
//   left / right          -> it turns to you
// Keys:  R = new form   S = save PNG   F = show fps

// ── settings ──
const FIL = 520;              // filaments in the burst
const FIL_SEG = 20;           // points along each filament
const FIL_LEN = 210;          // filament length (px at a 1200 px tall poster)
const CURL = 1;               // how much the filaments curl at their tips
const CORE_R = 10;            // size of the core they grow from
const CLUSTERS = 6;           // clusters of square dots
const LINKS = 3;              // bundles between clusters
const STR_SEG = 14;           // points along each strand
const PULSES = 120;           // light pulses on the strands (with people moving)
const PULSE_SPEED = 0.008;    // how fast a pulse runs along a strand
const GROW_TIME = 20;         // seconds to grow out (faster while people move)
const HOLD_TIME = 45;         // seconds it stays grown
const RETRACT_TIME = 5;       // seconds to draw back in
const TOUCH_R = 110;          // how close (px) to a filament tip a person sweeps it
const WIND = 0.035;           // how strongly walking sweeps the filaments
const SPRING = 0.03;          // how firmly they spring back
const DAMP = 0.9;             // how quickly the swaying settles
const ZOOM_FAR = 0.85;        // size with people far (bottom)
const ZOOM_NEAR = 1.35;       // size with people close (top)
const YAW_MAX = 0.8;          // how far left/right turns it (radians)
const FOCAL = 900;            // camera lens: smaller = stronger perspective
const SHOW_HUD = true;        // the technical marks in front

// ── state ──
let U = 1, W0 = 0, H0 = 0, t = 0, tw = 0;
let showFps = false;
let people = [];              // {x, y, vx, vy, sx, sy}
let activity = 0;             // how much people move (smoothed, 0..1)
let near = 0, zoom = 1, yaw = 0, cY = 1, sY = 0, cP = 1, sP = 0;
let phase = 'grow', grow = 0, phaseT = 0;
const P = { x: 0, y: 0, s: 1, d: 0.5 };   // result of project()

// filaments: direction, two side directions to curl around, length, rhythm, sway
const fdx = new Float32Array(FIL), fdy = new Float32Array(FIL), fdz = new Float32Array(FIL);
const f1x = new Float32Array(FIL), f1y = new Float32Array(FIL), f1z = new Float32Array(FIL);
const f2x = new Float32Array(FIL), f2y = new Float32Array(FIL), f2z = new Float32Array(FIL);
const flen = new Float32Array(FIL), fcurl = new Float32Array(FIL), fdel = new Float32Array(FIL);
const fph = new Float32Array(FIL), fw1 = new Float32Array(FIL), fw2 = new Float32Array(FIL);
const fex = new Float32Array(FIL), fey = new Float32Array(FIL), fvx = new Float32Array(FIL), fvy = new Float32Array(FIL);
const ftx = new Float32Array(FIL), fty = new Float32Array(FIL);

let clusters = [];            // {x, y, z, dots: [[x,y,z]...], delay}
let bundles = [];             // {bx, by, bz, ph, delay}
let strands = [];             // {sx..ez, j1, j2, b, g}
let pulses = [];              // {s, u}

function setup() {
  createPosterCanvas();
  pixelDensity(Math.min(2, displayDensity()));
  frameRate(60);
  build();
}

function build() {
  W0 = width; H0 = height;
  U = height / 1200;
  generate();
}

function keyPressed() {
  if (key === 'r' || key === 'R') { generate(); grow = 0; phase = 'grow'; }
  if (key === 's' || key === 'S') saveCanvas('filaments', 'png');
  if (key === 'f' || key === 'F') showFps = !showFps;
}

function randomDir() {
  const z = random(-1, 1), a = random(TWO_PI), q = Math.sqrt(1 - z * z);
  return [Math.cos(a) * q, Math.sin(a) * q, z];
}

// ─────────────────────────────────────────────
// A NEW FORM
// ─────────────────────────────────────────────

function generate() {
  for (let f = 0; f < FIL; f++) {
    const d = randomDir();
    fdx[f] = d[0]; fdy[f] = d[1]; fdz[f] = d[2];
    // two directions at right angles to it, to curl around
    const ax = Math.abs(d[0]) < 0.9 ? 1 : 0, ay = 1 - ax;
    let ux = -d[2] * ay, uy = d[2] * ax, uz = d[0] * ay - d[1] * ax;
    const ul = Math.hypot(ux, uy, uz) || 1;
    ux /= ul; uy /= ul; uz /= ul;
    f1x[f] = ux; f1y[f] = uy; f1z[f] = uz;
    f2x[f] = d[1] * uz - d[2] * uy; f2y[f] = d[2] * ux - d[0] * uz; f2z[f] = d[0] * uy - d[1] * ux;
    // most are medium, a few reach far out like the wild hairs in the photo
    flen[f] = FIL_LEN * U * (Math.random() < 0.08 ? random(1.1, 1.45) : Math.pow(random(0.35, 1), 0.7));
    fcurl[f] = CURL * random(0.4, 1.5);
    fph[f] = random(TWO_PI); fw1[f] = random(0.4, 1); fw2[f] = random(0.3, 0.9);
    fdel[f] = random(0, 0.45);
    fex[f] = fey[f] = fvx[f] = fvy[f] = 0;
    ftx[f] = fty[f] = -9999;
  }

  // clusters on a shell around the burst, apart from each other
  clusters = [];
  for (let tries = 0; clusters.length < CLUSTERS && tries < 500; tries++) {
    const d = randomDir(), r = random(0.75, 1);
    const x = d[0] * 175 * U * r, y = d[1] * 410 * U * r, z = d[2] * 150 * U * r;
    if (clusters.some((c) => Math.hypot(c.x - x, c.y - y, c.z - z) < 160 * U)) continue;
    const nx = 3 + ((Math.random() * 4) | 0), ny = 3 + ((Math.random() * 4) | 0), nz = 2 + ((Math.random() * 2) | 0);
    const sp = 9 * U, dots = [];
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) {
      if (Math.random() < 0.12) continue;   // a few gaps
      dots.push([x + (i - (nx - 1) / 2) * sp, y + (j - (ny - 1) / 2) * sp, z + (k - (nz - 1) / 2) * sp]);
    }
    clusters.push({ x, y, z, dots, delay: 0.25 + 0.08 * clusters.length });
  }

  // bundles of strands: from the core to every dot of a cluster, and between clusters
  bundles = []; strands = []; pulses = [];
  const addBundle = (ax, ay, az, bx, by, bz, delay, bendK) => {
    // the bundle bows to one side, all its strands together
    const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz) || 1;
    const r = randomDir();
    const dot = (r[0] * dx + r[1] * dy + r[2] * dz) / L;
    const k = L * bendK * random(0.6, 1);
    bundles.push({ bx: (r[0] - (dot * dx) / L) * k, by: (r[1] - (dot * dy) / L) * k, bz: (r[2] - (dot * dz) / L) * k, ph: random(TWO_PI), delay });
    return bundles.length - 1;
  };
  const jit = (s) => { const d = randomDir(), q = random(0, s); return [d[0] * q, d[1] * q, d[2] * q]; };
  clusters.forEach((c) => {
    const b = addBundle(0, 0, 0, c.x, c.y, c.z, c.delay, 0.35);
    for (const d of c.dots) {
      const j0 = jit(CORE_R * U);
      strands.push({ sx: j0[0], sy: j0[1], sz: j0[2], ex: d[0], ey: d[1], ez: d[2], j1: jit(4 * U), j2: jit(16 * U), b, g: 0 });
    }
  });
  for (let l = 0; l < LINKS && clusters.length > 1; l++) {
    const A = clusters[(Math.random() * clusters.length) | 0];
    let B = A;
    while (B === A) B = clusters[(Math.random() * clusters.length) | 0];
    const b = addBundle(A.x, A.y, A.z, B.x, B.y, B.z, Math.max(A.delay, B.delay) + 0.1, 0.25);
    for (let k = 0; k < 24; k++) {
      const a = A.dots[(Math.random() * A.dots.length) | 0], e = B.dots[(Math.random() * B.dots.length) | 0];
      strands.push({ sx: a[0], sy: a[1], sz: a[2], ex: e[0], ey: e[1], ez: e[2], j1: jit(6 * U), j2: jit(6 * U), b, g: 0 });
    }
  }
}

// ─────────────────────────────────────────────
// PEOPLE — everyone the camera sees, with how they move
// ─────────────────────────────────────────────

function updatePeople() {
  const now = [];
  const blobs = poster.blobs;
  if (blobs && blobs.length) {
    for (const b of blobs) {
      // the camera sends 0..1; be safe if it sends pixels
      now.push({ x: b.x <= 1.5 ? b.x * width : b.x, y: b.y <= 1.5 ? b.y * height : b.y });
    }
  } else {
    now.push({ x: poster.position.x, y: poster.position.y });
  }
  // match everyone to where they were a frame ago, to know how they move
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
  P.d = constrain(0.5 + z2 / (400 * U), 0, 1);
}

const ease = (q) => { q = constrain(q, 0, 1); return q * q * (3 - 2 * q); };

// ─────────────────────────────────────────────

function draw() {
  if (width !== W0 || height !== H0) build();
  const now = millis() * 0.001;
  const dt = Math.min(0.05, Math.max(0, now - t));
  t = now;
  tw += dt * (1 + activity * 2.5);    // waving runs faster while people move

  updatePeople();

  // camera: the closest person brings it near, everyone's side turns it
  let top = 1, sumX = 0;
  for (const p of people) { top = Math.min(top, p.sy / height); sumX += p.sx; }
  near += (constrain(1 - top, 0, 1) - near) * 0.03;
  const k = ease(near);
  zoom = lerp(ZOOM_FAR, ZOOM_NEAR, k) * (1 + 0.012 * Math.sin(t * 0.7));
  const side = constrain((sumX / Math.max(1, people.length) / width) * 2 - 1, -1, 1);
  yaw += (side * YAW_MAX + 0.3 * Math.sin(t * 0.05) - yaw) * 0.03;
  const pitch = 0.2 * Math.sin(t * 0.06) - 0.15 * k;
  cY = Math.cos(yaw); sY = Math.sin(yaw);
  cP = Math.cos(pitch); sP = Math.sin(pitch);

  // life: grow out, hold, draw back in, grow again in a new form
  if (phase === 'grow') {
    grow = Math.min(1, grow + (dt / GROW_TIME) * (1 + activity * 1.5));
    if (grow >= 1) { phase = 'hold'; phaseT = 0; }
  } else if (phase === 'hold') {
    if ((phaseT += dt) > HOLD_TIME) phase = 'retract';
  } else {
    grow -= dt / RETRACT_TIME;
    if (grow <= 0) { grow = 0; generate(); phase = 'grow'; }
  }

  const ctx = drawingContext;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, width, height);

  drawStrands(ctx);
  drawCore(ctx);
  drawFilaments(ctx);
  drawPulses(ctx);
  if (SHOW_HUD) drawHud(ctx);

  if (showFps) {
    ctx.fillStyle = '#fff';
    ctx.font = `${12 * U + 4}px monospace`;
    ctx.fillText(`${frameRate().toFixed(0)} fps  ${phase} ${(grow * 100) | 0}%  people ${people.length}`, 10, height - 10);
  }
}

// ─────────────────────────────────────────────
// FILAMENTS — each curls a little more toward its tip, waving in its own rhythm
// ─────────────────────────────────────────────

const fpts = new Float32Array((FIL_SEG + 1) * 2);
function drawFilaments(ctx) {
  const inner = [], outer = [];
  for (let k = 0; k < 8; k++) { inner.push(new Path2D()); outer.push(new Path2D()); }
  const K = FIL_SEG, half = K >> 1, R = TOUCH_R * U, R2 = R * R;
  for (let f = 0; f < FIL; f++) {
    // people sweep the tips along; they spring back
    for (const p of people) {
      const dx = ftx[f] - p.x, dy = fty[f] - p.y, d2 = dx * dx + dy * dy;
      if (d2 < R2) {
        const w = (1 - Math.sqrt(d2) / R) * WIND;
        fvx[f] += p.vx * w; fvy[f] += p.vy * w;
      }
    }
    fvx[f] = (fvx[f] - fex[f] * SPRING) * DAMP; fvy[f] = (fvy[f] - fey[f] * SPRING) * DAMP;
    fex[f] = constrain(fex[f] + fvx[f], -3, 3); fey[f] = constrain(fey[f] + fvy[f], -3, 3);

    const g = ease((grow - fdel[f]) / 0.5);
    if (g <= 0.01) { ftx[f] = fty[f] = -9999; continue; }
    const seg = (flen[f] * g * (1 + 0.04 * Math.sin(t * 0.5 + fph[f]))) / K;
    let hx = fdx[f], hy = fdy[f], hz = fdz[f];
    let x = hx * CORE_R * U, y = hy * CORE_R * U, z = hz * CORE_R * U;
    project(x, y, z);
    fpts[0] = P.x; fpts[1] = P.y;
    let dMid = 0.5;
    for (let k = 1; k <= K; k++) {
      const s = k / K, c = fcurl[f] * 0.17 * Math.pow(s, 1.4);
      const c1 = c * Math.sin(tw * fw1[f] + fph[f] + k * 0.35);
      const c2 = c * Math.cos(tw * fw2[f] + fph[f] * 1.7 + k * 0.28);
      const sw = s * s * 0.12;
      hx += f1x[f] * c1 + f2x[f] * c2 + fex[f] * sw;
      hy += f1y[f] * c1 + f2y[f] * c2 + fey[f] * sw;
      hz += f1z[f] * c1 + f2z[f] * c2;
      const hl = Math.hypot(hx, hy, hz) || 1;
      hx /= hl; hy /= hl; hz /= hl;
      x += hx * seg; y += hy * seg; z += hz * seg;
      project(x, y, z);
      fpts[k * 2] = P.x; fpts[k * 2 + 1] = P.y;
      if (k === half) dMid = P.d;
    }
    ftx[f] = P.x; fty[f] = P.y;
    const band = Math.min(7, (dMid * 8) | 0);
    const a = inner[band], b = outer[band];
    a.moveTo(fpts[0], fpts[1]);
    for (let k = 1; k <= half; k++) a.lineTo(fpts[k * 2], fpts[k * 2 + 1]);
    b.moveTo(fpts[half * 2], fpts[half * 2 + 1]);
    for (let k = half + 1; k <= K; k++) b.lineTo(fpts[k * 2], fpts[k * 2 + 1]);
  }
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let k = 0; k < 8; k++) {
    const d = k / 7;
    let g = Math.round(95 + 160 * d);
    ctx.strokeStyle = `rgb(${g},${g},${g})`;
    ctx.lineWidth = (0.7 + 0.6 * d) * U * zoom;
    ctx.stroke(inner[k]);
    g = Math.round(55 + 140 * d);
    ctx.strokeStyle = `rgb(${g},${g},${g})`;
    ctx.lineWidth = (0.5 + 0.4 * d) * U * zoom;
    ctx.stroke(outer[k]);
  }
  ctx.restore();
}

// the bright core the filaments grow from
function drawCore(ctx) {
  const g = ease(grow / 0.2);
  if (g <= 0) return;
  project(0, 0, 0);
  const r = 46 * U * P.s * (1 + 0.08 * Math.sin(t * 1.3));
  const gr = ctx.createRadialGradient(P.x, P.y, 0, P.x, P.y, r);
  gr.addColorStop(0, `rgba(255,255,255,${0.55 * g})`);
  gr.addColorStop(0.25, `rgba(255,255,255,${0.18 * g})`);
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gr;
  ctx.fillRect(P.x - r, P.y - r, r * 2, r * 2);
}

// ─────────────────────────────────────────────
// STRANDS — bundled curves out to the clusters of square dots
// ─────────────────────────────────────────────

// point at u on strand st (a curve bowed with its bundle), projected into P
function strandPoint(st, B, u, sway) {
  const dx = st.ex - st.sx, dy = st.ey - st.sy, dz = st.ez - st.sz;
  const p1x = st.sx + dx * 0.33 + B.bx * sway + st.j1[0], p1y = st.sy + dy * 0.33 + B.by * sway + st.j1[1], p1z = st.sz + dz * 0.33 + B.bz * sway + st.j1[2];
  const p2x = st.sx + dx * 0.7 + B.bx * sway * 0.8 + st.j2[0], p2y = st.sy + dy * 0.7 + B.by * sway * 0.8 + st.j2[1], p2z = st.sz + dz * 0.7 + B.bz * sway * 0.8 + st.j2[2];
  const q = 1 - u, a = q * q * q, b = 3 * q * q * u, c = 3 * q * u * u, d = u * u * u;
  project(
    a * st.sx + b * p1x + c * p2x + d * st.ex,
    a * st.sy + b * p1y + c * p2y + d * st.ey,
    a * st.sz + b * p1z + c * p2z + d * st.ez
  );
}

function drawStrands(ctx) {
  const paths = [];
  for (let k = 0; k < 8; k++) paths.push(new Path2D());
  for (const st of strands) {
    const B = bundles[st.b];
    const g = ease((grow - B.delay) / 0.35);
    st.g = g;
    if (g <= 0.01) continue;
    const sway = 1 + 0.15 * Math.sin(t * 0.35 + B.ph);
    const n = Math.max(1, Math.ceil(STR_SEG * g));
    strandPoint(st, B, 0, sway);
    let dSum = P.d;
    fpts[0] = P.x; fpts[1] = P.y;
    for (let k = 1; k <= n; k++) {
      strandPoint(st, B, (k / n) * g, sway);
      fpts[k * 2] = P.x; fpts[k * 2 + 1] = P.y; dSum += P.d;
    }
    const p = paths[Math.min(7, ((dSum / (n + 1)) * 8) | 0)];
    p.moveTo(fpts[0], fpts[1]);
    for (let k = 1; k <= n; k++) p.lineTo(fpts[k * 2], fpts[k * 2 + 1]);
  }
  ctx.save();
  ctx.lineCap = 'round';
  for (let k = 0; k < 8; k++) {
    const g = Math.round(40 + 120 * (k / 7));
    ctx.strokeStyle = `rgb(${g},${g},${g})`;
    ctx.lineWidth = (0.5 + 0.5 * (k / 7)) * U * zoom;
    ctx.stroke(paths[k]);
  }
  ctx.restore();

  // the square dots, once their bundle has reached them
  const sq = [];
  for (let k = 0; k < 8; k++) sq.push(new Path2D());
  for (const c of clusters) {
    const a = ease((grow - c.delay - 0.25) / 0.15);
    if (a <= 0.02) continue;
    for (const d of c.dots) {
      project(d[0], d[1], d[2]);
      const s = 2.4 * U * P.s * a;
      sq[Math.min(7, (P.d * 8) | 0)].rect(P.x - s / 2, P.y - s / 2, s, s);
    }
  }
  for (let k = 0; k < 8; k++) {
    const g = Math.round(90 + 165 * (k / 7));
    ctx.fillStyle = `rgb(${g},${g},${g})`;
    ctx.fill(sq[k]);
  }
}

// light running along the strands, more while people move
function drawPulses(ctx) {
  const want = Math.round(PULSES * (0.25 + 0.75 * activity));
  if (pulses.length < want && strands.length) {
    for (let k = 0; k < 2; k++) {
      const s = (Math.random() * strands.length) | 0;
      if (strands[s].g >= 0.99) pulses.push({ s, u: 0 });
    }
  }
  const path = new Path2D(), glow = new Path2D();
  const sp = PULSE_SPEED * (1 + 2 * activity);
  for (let i = pulses.length - 1; i >= 0; i--) {
    const pu = pulses[i];
    pu.u += sp;
    const st = strands[pu.s];
    if (pu.u >= 1 || !st || st.g < 0.99) { pulses[i] = pulses[pulses.length - 1]; pulses.pop(); continue; }
    const B = bundles[st.b];
    strandPoint(st, B, pu.u, 1 + 0.15 * Math.sin(t * 0.35 + B.ph));
    const r = 1.4 * U * P.s;
    path.moveTo(P.x + r, P.y); path.arc(P.x, P.y, r, 0, TWO_PI);
    glow.moveTo(P.x + r * 3, P.y); glow.arc(P.x, P.y, r * 3, 0, TWO_PI);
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
// HUD — technical marks: brackets, a rule, a plus, and two dot matrices that
// read out the growth (left) and the people and their movement (right)
// ─────────────────────────────────────────────

function drawHud(ctx) {
  const W = width, H = height, u = U;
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
  ctx.moveTo(W * 0.08, H * 0.06); ctx.lineTo(W * 0.08 + 80 * u * ease(grow * 1.5), H * 0.06);
  ctx.moveTo(W * 0.1 - 6 * u, H * 0.82); ctx.lineTo(W * 0.1 + 6 * u, H * 0.82);
  ctx.moveTo(W * 0.1, H * 0.82 - 6 * u); ctx.lineTo(W * 0.1, H * 0.82 + 6 * u);
  ctx.stroke();

  // dot matrices: lit dots are full, unlit ones are small
  const matrix = (x0, y0, cols, rows, lit, blink) => {
    const g = 11 * u;
    const path = new Path2D();
    let n = 0;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++, n++) {
      const on = n < lit && (!blink || Math.sin(t * 6 + n) > -0.6);
      const r = (on ? 3.2 : 1.1) * u, x = x0 + i * g, y = y0 + j * g;
      path.moveTo(x + r, y);
      path.arc(x, y, r, 0, TWO_PI);
    }
    ctx.fill(path);
  };
  matrix(W * 0.09, H * 0.62, 3, 4, Math.round(grow * 12), false);
  matrix(W * 0.78, H * 0.4, 4, 3, Math.min(12, people.length * 2 + Math.round(activity * 6)), true);
  ctx.restore();
}
