// DIVIDING — black and white, two layers
// Back:  fine dust hanging in the dark, drifting slowly. Walk through it and it
//        is kicked up along your path, swirls, and settles again.
// Front: one living thing in 3D: translucent cells that keep dividing, like an
//        early embryo (1, 2, 4, 8 …). Each cell grows and splits into two
//        spheres along its own axis. The cells float through 3D space on a
//        slow current, joined by thin threads that keep them together (the two
//        halves of a division stay joined, cells that drift close link up). Cells are seen
//        through each other: a glowing rim where you look along the membrane,
//        a soft highlight, a nucleus floating inside, granules drifting in the
//        cytoplasm. Far cells fade into the dark. Old cells shrink away, so the
//        cluster keeps renewing itself.
//
// Made for the RealSense above the room. Everyone it sees counts
// (poster.blobs); without the camera the mouse is one person.
//   walking through the dust  -> it swirls up behind you
//   left / right              -> the cluster spins: right side to the right, left side to the left,
//                                faster the further out you stand; the middle is calm
//   being near the cluster    -> nearby cells divide faster and lean toward you
//   up (closer to the poster) -> the cluster comes closer (grows bigger)
//   moving                    -> the cells beat, and pulses of light run from the
//                                cell nearest you along the threads, cell to cell
//   nobody there              -> it calms down, divides slowly, turns on its own
// Keys:  R = restart   S = save PNG   F = show fps

// ── settings ──
// dust
const DUST = 2400;            // dust particles
const DUST_DRIFT = 0.12;      // how much the dust drifts on its own
const KICK_R = 95;            // how far from a person the dust is stirred (px)
const KICK = 0.55;            // how strongly walking kicks the dust along
const SWIRL = 0.35;           // how much it swirls around a person
const SETTLE = 0.955;         // how quickly stirred dust calms down (lower = faster)
const RETURN = 0.0012;        // how strongly stirred dust drifts back to where it hung
// cells
const CELL_MAX = 48;          // cells at most in the cluster
const PTS = 32;               // points on each cell outline
const DIVIDE_R = 34;          // radius at which a cell divides (at a 1200 px tall poster)
const GROW = 0.016;           // growth per frame (radius, px): lower = the early stages (2, 4, 8 cells) last longer
const MOVE_GROW = 5;          // how much faster everything grows while people move (0 = no effect)
const NEAR_BOOST = 3;         // how much faster cells near a person grow and divide
const NEAR_R = 220;           // what counts as near a person (px)
const LEAN = 0.0009;          // how strongly the cluster leans toward people
const ZOOM_FAR = 0.85;        // cluster size with people far (bottom)
const ZOOM_NEAR = 1.3;        // cluster size with people close (top)
// 3D
const FOCAL = 900;            // camera lens: smaller = stronger perspective
const SPIN_SIDE = 1.6;        // how fast it spins when someone is at the far left/right (radians per second)
const SPIN_MID = 0.15;        // the calm zone in the middle where it doesn't spin (0..1 of half the width)
const SPIN = 0.05;            // how fast it turns on its own (radians per second)
const RIM = 0.42;             // brightness of the glowing rim of each cell
const SHELL = 0.05;           // how much each cell darkens what lies behind it (0 = glass)
// threads and movement in space
const SPACING = 2.3;          // thread length, in cell sizes: higher = a looser, more open cluster
const MAX_LINKS = 4;          // threads per cell at most
const DRIFT = 0.012;          // how strongly the slow 3D current moves the cells
// pulses (while people move)
const BEAT = 0.07;            // how much the cells beat while people move
const PULSE_RATE = 0.18;      // how often movement sends a pulse into the threads
const PULSE_SPEED = 0.05;     // how fast a pulse runs along a thread (per frame)
const PULSE_HOPS = 5;         // how far a pulse travels from cell to cell

// ── state ──
let U = 1, W0 = 0, H0 = 0, t = 0;
let showFps = false;
let zoom = 1, near = 0;
let yaw = 0, spinV = 0, cY = 1, sY = 0, cP = 1, sP = 0;
const ctrX = () => width / 2, ctrY = () => height * 0.5;

// dust
const dx = new Float32Array(DUST), dy = new Float32Array(DUST);
const dvx = new Float32Array(DUST), dvy = new Float32Array(DUST);
const dd = new Float32Array(DUST);   // depth 0 far .. 1 near
const hx = new Float32Array(DUST), hy = new Float32Array(DUST);   // where each grain hangs when calm

// people
let people = [];              // {x, y, vx, vy, sx, sy}

// cells (world: origin in the middle of the cluster space, y down, z toward the viewer)
let cells = [];
const COS = new Float32Array(PTS), SIN = new Float32Array(PTS);
for (let i = 0; i < PTS; i++) { COS[i] = Math.cos((i / PTS) * Math.PI * 2); SIN[i] = Math.sin((i / PTS) * Math.PI * 2); }
const P = { x: 0, y: 0, s: 1, z: 0 };   // result of project()

function setup() {
  createPosterCanvas();
  pixelDensity(Math.min(2, displayDensity()));
  frameRate(60);
  build();
}

function build() {
  W0 = width; H0 = height;
  U = height / 1200;
  for (let i = 0; i < DUST; i++) {
    dx[i] = hx[i] = random(width); dy[i] = hy[i] = random(height);
    dvx[i] = dvy[i] = 0;
    dd[i] = Math.pow(random(), 1.6);
  }
  restart();
}

function restart() {
  cells = [];
  signals = [];
  addCell(0, 0, 0, DIVIDE_R * U * 0.75);
}

function keyPressed() {
  if (key === 'r' || key === 'R') restart();
  if (key === 's' || key === 'S') saveCanvas('dividing', 'png');
  if (key === 'f' || key === 'F') showFps = !showFps;
}

// ─────────────────────────────────────────────
// PEOPLE — everyone the camera sees, with how they move
// ─────────────────────────────────────────────

function updatePeople() {
  let now = [];
  const blobs = poster.blobs;
  if (blobs && blobs.length) {
    for (const b of blobs) {
      // the camera sends 0..1; be safe if it sends pixels
      const x = b.x <= 1.5 ? b.x * width : b.x, y = b.y <= 1.5 ? b.y * height : b.y;
      now.push({ x, y });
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
    const vx = best ? p.x - best.x : 0, vy = best ? p.y - best.y : 0;
    p.vx = best ? best.vx * 0.6 + vx * 0.4 : 0;
    p.vy = best ? best.vy * 0.6 + vy * 0.4 : 0;
    p.sx = best ? best.sx + (p.x - best.sx) * 0.08 : p.x;   // smoothed, for the slow reactions
    p.sy = best ? best.sy + (p.y - best.sy) * 0.08 : p.y;
  }
  people = now;
}

// ─────────────────────────────────────────────
// DUST
// ─────────────────────────────────────────────

function updateDust() {
  const r = KICK_R * U, r2 = r * r;
  for (let i = 0; i < DUST; i++) {
    let x = dx[i], y = dy[i];
    // slow drift: a soft current plus a little trembling
    const a = Math.sin(x * 0.004 / U + t * 0.05) + Math.cos(y * 0.003 / U - t * 0.04);
    let ax = Math.cos(a * 2) * DUST_DRIFT * 0.04 + (Math.random() - 0.5) * 0.02;
    let ay = Math.sin(a * 2) * DUST_DRIFT * 0.04 + (Math.random() - 0.5) * 0.02;
    // people walking through: kicked along their path and swirled around them
    for (const p of people) {
      const ex = x - p.x, ey = y - p.y, e2 = ex * ex + ey * ey;
      if (e2 > r2) continue;
      const e = Math.sqrt(e2) + 0.001, f = 1 - e / r;
      const sp = Math.min(25, Math.hypot(p.vx, p.vy));
      ax += p.vx * f * KICK * 0.2 * (0.5 + dd[i]);
      ay += p.vy * f * KICK * 0.2 * (0.5 + dd[i]);
      // the swirl turns with the walking direction, and grows with speed
      const side = Math.sign(ex * p.vy - ey * p.vx) || 1;
      ax += (-ey / e) * side * f * SWIRL * sp * 0.04;
      ay += (ex / e) * side * f * SWIRL * sp * 0.04;
    }
    // the place it hangs drifts slowly; stirred dust settles back toward it
    let h = hx[i] + Math.cos(a) * DUST_DRIFT * (0.3 + dd[i]);
    let v = hy[i] + Math.sin(a) * DUST_DRIFT * (0.3 + dd[i]) * 0.6;
    if (h < 0) h += width; else if (h > width) h -= width;
    if (v < 0) v += height; else if (v > height) v -= height;
    hx[i] = h; hy[i] = v;
    let ox = h - x, oy = v - y;                 // shortest way home, across the edges too
    if (ox > width / 2) ox -= width; else if (ox < -width / 2) ox += width;
    if (oy > height / 2) oy -= height; else if (oy < -height / 2) oy += height;
    ax += ox * RETURN; ay += oy * RETURN;
    dvx[i] = (dvx[i] + ax) * SETTLE;
    dvy[i] = (dvy[i] + ay) * SETTLE;
    x += dvx[i] + Math.cos(a) * DUST_DRIFT * (0.3 + dd[i]);
    y += dvy[i] + Math.sin(a) * DUST_DRIFT * (0.3 + dd[i]) * 0.6;
    if (x < 0) x += width; else if (x > width) x -= width;
    if (y < 0) y += height; else if (y > height) y -= height;
    dx[i] = x; dy[i] = y;
  }
}

function drawDust(ctx) {
  // two depths: far dust is finer and dimmer
  const far = new Path2D(), nearP = new Path2D();
  for (let i = 0; i < DUST; i++) {
    const p = dd[i] < 0.5 ? far : nearP;
    const x = dx[i], y = dy[i];
    p.moveTo(x, y);
    // stirred dust streaks a little
    p.lineTo(x - dvx[i] * 2.2 + 0.01, y - dvy[i] * 2.2);
  }
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 0.9 * U;
  ctx.stroke(far);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 1.5 * U;
  ctx.stroke(nearP);
}

// ─────────────────────────────────────────────
// 3D
// ─────────────────────────────────────────────

// world point -> screen, in P (x, y, perspective scale s, depth z: + = toward you)
function project(x, y, z) {
  const x1 = x * cY + z * sY;
  const z1 = -x * sY + z * cY;
  const y1 = y * cP - z1 * sP;
  const z2 = y * sP + z1 * cP;
  const f = FOCAL * U;
  const s = (f / Math.max(f - z2, f * 0.2)) * zoom;
  P.x = ctrX() + x1 * s;
  P.y = ctrY() + y1 * s;
  P.s = s;
  P.z = z2;
}

// a screen point -> the world point in the plane through the cluster's middle
function unproject(sx, sy) {
  const x1 = (sx - ctrX()) / zoom, y1 = (sy - ctrY()) / zoom;
  // undo the tilt (roughly) and the turn
  const y = y1 * cP, z1 = -y1 * sP;
  return [x1 * cY - z1 * sY, y, x1 * sY + z1 * cY];
}

// ─────────────────────────────────────────────
// CELLS — float through 3D space, held together by threads
// ─────────────────────────────────────────────

function addCell(x, y, z, r) {
  // the nucleus sits somewhere inside, granules float around it
  const nd = randomDir(), gr = [];
  for (let k = 0; k < 7; k++) {
    const d = randomDir();
    gr.push([d[0], d[1], d[2], random(0.35, 0.8), random(TWO_PI), random(0.004, 0.012)]);
  }
  const c = {
    x, y, z, vx: 0, vy: 0, vz: 0, r,
    divR: DIVIDE_R * U * random(0.88, 1.12),   // each cell divides at its own size
    phase: random(TWO_PI),
    born: frameCount, dying: false, alpha: 0,
    nx: nd[0] * 0.18, ny: nd[1] * 0.18, nz: nd[2] * 0.18,
    grains: gr, excite: 1, flash: 0,
    links: [],                                  // threads to other cells
    id: nextId++,
  };
  cells.push(c);
  return c;
}
let nextId = 1;

function randomDir() {
  const z = random(-1, 1), a = random(TWO_PI), q = Math.sqrt(1 - z * z);
  return [Math.cos(a) * q, Math.sin(a) * q, z];
}

function link(a, b) {
  if (a === b || a.links.includes(b)) return;
  a.links.push(b); b.links.push(a);
}
function unlink(a, b) {
  a.links = a.links.filter((o) => o !== b);
  b.links = b.links.filter((o) => o !== a);
}

// one cell becomes two spheres, split along a random axis (or toward a person).
// The two stay joined by a thread, and share out the mother's threads.
function divide(c, toward) {
  let u = randomDir();
  if (toward) {
    u = [toward[0] + u[0] * 0.6, toward[1] + u[1] * 0.6, toward[2] + u[2] * 0.6];
    const l = Math.hypot(u[0], u[1], u[2]) || 1;
    u = [u[0] / l, u[1] / l, u[2] / l];
  }
  const r = c.r * 0.794;                    // half the volume each
  const off = c.r * 0.25;
  const k = addCell(c.x - u[0] * off, c.y - u[1] * off, c.z - u[2] * off, r);
  const m = addCell(c.x + u[0] * off, c.y + u[1] * off, c.z + u[2] * off, r);
  k.alpha = m.alpha = c.alpha;
  k.vx = -u[0] * 0.6; k.vy = -u[1] * 0.6; k.vz = -u[2] * 0.6;
  m.vx = u[0] * 0.6; m.vy = u[1] * 0.6; m.vz = u[2] * 0.6;
  k.split = m.split = frameCount;
  k.flash = m.flash = 0.6;
  for (const o of [...c.links]) {
    unlink(c, o);
    const dk = (o.x - k.x) ** 2 + (o.y - k.y) ** 2 + (o.z - k.z) ** 2;
    const dm = (o.x - m.x) ** 2 + (o.y - m.y) ** 2 + (o.z - m.z) ** 2;
    link(dk < dm ? k : m, o);
  }
  link(k, m);
  c.gone = true;
}

function updateCells() {
  // where people stand, in the cluster's space
  const ppl = people.map((p) => unproject(p.sx, p.sy));
  const nearR2 = (NEAR_R * U / zoom) ** 2;

  let mx = 0, my = 0, mz = 0;
  for (const c of cells) { mx += c.x; my += c.y; mz += c.z; }
  const n = Math.max(1, cells.length);
  mx /= n; my /= n; mz /= n;

  // grow, divide, die
  for (const c of cells) {
    c.flash *= 0.93;
    if (c.dying) {
      c.r *= 0.985;
      c.alpha *= 0.97;
      if (c.r < 3 * U) c.gone = true;
      continue;
    }
    c.alpha = Math.min(1, c.alpha + 0.03);
    let boost = 1, toward = null, bd = nearR2;
    for (const p of ppl) {
      const d = (p[0] - c.x) ** 2 + (p[1] - c.y) ** 2 + (p[2] - c.z) ** 2;
      if (d < bd) {
        bd = d;
        boost = 1 + NEAR_BOOST * (1 - d / nearR2);
        const l = Math.sqrt(d) || 1;
        toward = [(p[0] - c.x) / l, (p[1] - c.y) / l, (p[2] - c.z) / l];
      }
    }
    c.excite = boost;
    c.r += GROW * U * boost * (1 + MOVE_GROW * motion);   // more movement, faster growth
    if (c.r >= c.divR && cells.length < CELL_MAX) divide(c, toward);
    else if (c.r > c.divR * 1.15) c.r = c.divR * 1.15;
  }
  for (const c of cells) if (c.gone) for (const o of [...c.links]) unlink(c, o);
  cells = cells.filter((c) => !c.gone);

  // renewal: when the cluster is full, old cells on the outside shrink away
  let alive = 0;
  for (const c of cells) if (!c.dying) alive++;
  if (alive >= CELL_MAX * 0.95 && Math.random() < 0.08 * (1 + MOVE_GROW * motion)) {
    let pick = null, far = -1;
    for (const c of cells) {
      if (c.dying) continue;
      const d = (c.x - mx) ** 2 + (c.y - my) ** 2 + (c.z - mz) ** 2 + (frameCount - c.born) * 2;
      if (d > far && Math.random() < 0.5) { far = d; pick = c; }
    }
    if (pick) pick.dying = true;
  }

  // threads: every so often, cells that drift close find each other; overstretched threads snap
  if (frameCount % 10 === 0) {
    for (const a of cells) {
      if (a.links.length >= MAX_LINKS) continue;
      let best = null, bd = Infinity;
      for (const b of cells) {
        if (b === a || b.links.length >= MAX_LINKS || a.links.includes(b)) continue;
        const d = (b.x - a.x) ** 2 + (b.y - a.y) ** 2 + (b.z - a.z) ** 2;
        if (d < bd) { bd = d; best = b; }
      }
      if (best && Math.sqrt(bd) < (a.r + best.r) * SPACING * 1.15) link(a, best);
    }
    for (const a of cells) {
      for (const b of [...a.links]) {
        const d = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
        if (d > (a.r + b.r) * SPACING * 2.6) unlink(a, b);
      }
    }
  }

  // forces: threads pull to their length, spheres keep apart, a slow current carries them
  for (let i = 0; i < cells.length; i++) {
    const a = cells[i];
    for (let j = i + 1; j < cells.length; j++) {
      const b = cells[j];
      const ex = b.x - a.x, ey = b.y - a.y, ez = b.z - a.z;
      const touch = (a.r + b.r) * 1.4;     // a little room around each cell
      const d2 = ex * ex + ey * ey + ez * ez;
      if (d2 > touch * touch) continue;
      const d = Math.sqrt(d2) + 0.001;
      const f = (touch - d) * 0.03;
      a.vx -= (ex / d) * f; a.vy -= (ey / d) * f; a.vz -= (ez / d) * f;
      b.vx += (ex / d) * f; b.vy += (ey / d) * f; b.vz += (ez / d) * f;
    }
    for (const b of a.links) {
      if (b.id < a.id) continue;              // each thread once
      const ex = b.x - a.x, ey = b.y - a.y, ez = b.z - a.z;
      const d = Math.hypot(ex, ey, ez) + 0.001;
      const f = (d - (a.r + b.r) * SPACING) * 0.006;
      a.vx += (ex / d) * f; a.vy += (ey / d) * f; a.vz += (ez / d) * f;
      b.vx -= (ex / d) * f; b.vy -= (ey / d) * f; b.vz -= (ez / d) * f;
    }
  }
  const tt = t * 0.25, sc = 0.006 / U;
  for (const c of cells) {
    // a slow 3D current: each cell drifts and turns through the space
    c.vx += Math.sin(c.y * sc + tt) * Math.cos(c.z * sc * 0.7 - tt) * DRIFT;
    c.vy += Math.sin(c.z * sc + tt * 1.3) * Math.cos(c.x * sc * 0.8) * DRIFT;
    c.vz += Math.sin(c.x * sc - tt * 0.8) * Math.cos(c.y * sc * 0.9 + tt) * DRIFT;
    // the whole stays around the middle, and leans toward people
    c.vx += (mx - c.x) * 0.00008 - mx * 0.0006;
    c.vy += (my - c.y) * 0.00008 - my * 0.0006;
    c.vz += (mz - c.z) * 0.00008 - mz * 0.0006;
    for (const p of ppl) {
      c.vx += (p[0] - c.x) * LEAN * 0.08;
      c.vy += (p[1] - c.y) * LEAN * 0.08;
    }
    c.vx *= 0.9; c.vy *= 0.9; c.vz *= 0.9;
    c.x += c.vx; c.y += c.vy; c.z += c.vz;
    c.phase += 0.02 * c.excite * (1 + motion);
  }
}

// ─────────────────────────────────────────────
// PULSES — movement sends light along the threads, from cell to cell
// ─────────────────────────────────────────────

let signals = [];             // {a, b, u, hops}
let motion = 0;               // how much people are moving (smoothed, 0..1)

function updatePulses() {
  let m = 0;
  for (const p of people) m = Math.max(m, Math.hypot(p.vx, p.vy));
  motion += (constrain(m / (8 * U), 0, 1) - motion) * 0.08;

  // moving people send pulses out from the cell nearest to them
  if (motion > 0.08 && cells.length && Math.random() < motion * PULSE_RATE) {
    for (const p of people) {
      if (Math.hypot(p.vx, p.vy) < 1) continue;
      let best = null, bd = Infinity;
      for (const c of cells) {
        const d = (c.px - p.x) ** 2 + (c.py - p.y) ** 2;
        if (d < bd) { bd = d; best = c; }
      }
      if (best) fire(best, 0);
    }
  }
  for (let i = signals.length - 1; i >= 0; i--) {
    const s = signals[i];
    s.u += PULSE_SPEED;
    if (s.u < 1) continue;
    signals[i] = signals[signals.length - 1];
    signals.pop();
    if (!s.b.gone) fire(s.b, s.hops + 1, s.a);
  }
}

// a cell lights up and passes the pulse on along its threads
function fire(c, hops, from) {
  c.flash = 1;
  if (hops >= PULSE_HOPS) return;
  for (const o of c.links) {
    if (o === from || signals.length > 120) continue;
    if (Math.random() < 0.55) signals.push({ a: c, b: o, u: 0, hops });
  }
}

// ─────────────────────────────────────────────
// DRAWING
// ─────────────────────────────────────────────

function drawCells(ctx) {
  for (const c of cells) {
    project(c.x, c.y, c.z);
    c.px = P.x; c.py = P.y; c.ps = P.s; c.pz = P.z;
  }
  const depth = DIVIDE_R * U * 5;
  const fogOf = (c) => constrain(0.45 + 0.55 * (c.pz / depth + 0.5), 0.2, 1) * c.alpha;
  // the beat: while people move, every cell pulses with its own rhythm
  const beat = (c) => 1 + BEAT * motion * Math.max(0, Math.sin(t * 7 + c.phase * 3)) + 0.08 * c.flash;

  // threads, from membrane to membrane, dimmer far away
  const threads = [new Path2D(), new Path2D(), new Path2D()];
  for (const a of cells) {
    for (const b of a.links) {
      if (b.id < a.id) continue;
      const dx = b.px - a.px, dy = b.py - a.py, d = Math.hypot(dx, dy) || 1;
      const ra = a.r * a.ps * beat(a), rb = b.r * b.ps * beat(b);
      if (d <= ra + rb) continue;               // overlapping on screen: nothing to show
      const f = Math.min(fogOf(a), fogOf(b));
      const p = threads[f < 0.45 ? 0 : f < 0.75 ? 1 : 2];
      p.moveTo(a.px + (dx / d) * ra, a.py + (dy / d) * ra);
      // a slight sag, like a soft thread
      const mxp = (a.px + b.px) / 2, myp = (a.py + b.py) / 2 + d * 0.06;
      p.quadraticCurveTo(mxp, myp, b.px - (dx / d) * rb, b.py - (dy / d) * rb);
    }
  }
  ctx.save();
  ctx.lineCap = 'round';
  [0.18, 0.32, 0.5].forEach((al, i) => {
    ctx.strokeStyle = `rgba(255,255,255,${al * (1 + 0.6 * motion)})`;
    ctx.lineWidth = (0.6 + 0.35 * i) * U;
    ctx.stroke(threads[i]);
  });
  ctx.restore();

  // cells, far ones first
  cells.sort((a, b) => a.pz - b.pz);
  ctx.save();
  ctx.lineJoin = 'round';
  for (const c of cells) {
    const R = c.r * c.ps * beat(c);
    if (R < 0.5) continue;
    const fog = fogOf(c);
    const glow = Math.min(1, fog * (1 + 0.8 * c.flash));
    const ex = c.excite;

    // the outline: a sphere's silhouette, wobbling a little like a living membrane
    const wob = 0.03 * ex;
    const outline = new Path2D();
    for (let i = 0; i <= PTS; i++) {
      const k = i % PTS, a = (k / PTS) * Math.PI * 2;
      const rr = R * (1 + wob * Math.sin(a * 3 + c.phase) + wob * 0.6 * Math.sin(a * 5 - c.phase * 1.3));
      const x = c.px + COS[k] * rr, y = c.py + SIN[k] * rr;
      if (i === 0) outline.moveTo(x, y); else outline.lineTo(x, y);
    }
    outline.closePath();

    // body: dark inside (it hides a little of what is behind), glowing toward the rim
    ctx.fillStyle = `rgba(0,0,0,${SHELL * (1 + fog)})`;
    ctx.fill(outline);
    const g = ctx.createRadialGradient(c.px - R * 0.2, c.py - R * 0.25, R * 0.05, c.px, c.py, R);
    g.addColorStop(0, `rgba(255,255,255,${(0.05 + 0.15 * c.flash) * fog})`);
    g.addColorStop(0.65, `rgba(255,255,255,${(0.04 + 0.1 * c.flash) * fog})`);
    g.addColorStop(0.92, `rgba(255,255,255,${RIM * 0.55 * glow})`);
    g.addColorStop(1, `rgba(255,255,255,${RIM * glow})`);
    ctx.fillStyle = g;
    ctx.fill(outline);
    ctx.strokeStyle = `rgba(255,255,255,${0.75 * glow})`;
    ctx.lineWidth = Math.max(0.6, 1.1 * U * c.ps * (1 + c.flash));
    ctx.stroke(outline);

    // nucleus: a smaller sphere floating inside, turning with the cluster
    const since = c.split ? frameCount - c.split : 999;
    const nr = c.r * 0.32 * (since < 50 ? 0.6 + 0.4 * since / 50 : 1) * beat(c);
    const wobN = Math.sin(c.phase * 0.7) * 0.05;
    project(c.x + (c.nx + wobN) * c.r, c.y + (c.ny - wobN) * c.r, c.z + c.nz * c.r);
    const NR = nr * P.s;
    const ng = ctx.createRadialGradient(P.x - NR * 0.3, P.y - NR * 0.3, NR * 0.1, P.x, P.y, NR);
    ng.addColorStop(0, `rgba(255,255,255,${(0.32 + 0.4 * c.flash) * fog})`);
    ng.addColorStop(0.7, `rgba(255,255,255,${0.12 * fog})`);
    ng.addColorStop(1, `rgba(255,255,255,${0.4 * fog})`);
    ctx.fillStyle = ng;
    ctx.beginPath();
    ctx.arc(P.x, P.y, NR, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${0.8 * fog})`;
    ctx.beginPath();
    ctx.arc(P.x + NR * 0.25, P.y - NR * 0.2, NR * 0.25, 0, TWO_PI);
    ctx.fill();

    // granules drifting in the cytoplasm
    ctx.fillStyle = `rgba(255,255,255,${0.4 * fog})`;
    ctx.beginPath();
    for (const q of c.grains) {
      q[4] += q[5] * ex;
      const w = Math.sin(q[4]) * q[3] * c.r * 0.85;
      project(c.x + q[0] * w, c.y + q[1] * w, c.z + q[2] * w);
      const gr = 0.9 * U * P.s;
      ctx.moveTo(P.x + gr, P.y);
      ctx.arc(P.x, P.y, gr, 0, TWO_PI);
    }
    ctx.fill();

    // a soft highlight up left: light falls on the sphere
    ctx.fillStyle = `rgba(255,255,255,${0.22 * fog})`;
    ctx.beginPath();
    ctx.ellipse(c.px - R * 0.42, c.py - R * 0.5, R * 0.2, R * 0.1, -0.6, 0, TWO_PI);
    ctx.fill();
  }
  ctx.restore();

  // pulses travelling along the threads
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const s of signals) {
    const a = s.a, b = s.b, u = s.u;
    const x = a.px + (b.px - a.px) * u;
    const y = a.py + (b.py - a.py) * u + Math.sin(u * Math.PI) * Math.hypot(b.px - a.px, b.py - a.py) * 0.06 * 0.5;
    const r = 1.6 * U * ((a.ps + b.ps) / 2);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.arc(x, y, r * 2.6, 0, TWO_PI); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath(); ctx.arc(x, y, r, 0, TWO_PI); ctx.fill();
  }
  ctx.restore();
}

// ─────────────────────────────────────────────

function draw() {
  if (width !== W0 || height !== H0) build();
  t = millis() * 0.001;
  updatePeople();

  // the closest person decides how near the cluster comes (up = closer to the poster)
  let top = 1, sumX = 0;
  for (const p of people) { top = Math.min(top, p.sy / height); sumX += p.sx; }
  near += (constrain(1 - top, 0, 1) - near) * 0.03;
  const k = near * near * (3 - 2 * near);
  zoom = lerp(ZOOM_FAR, ZOOM_NEAR, k) * (1 + 0.01 * Math.sin(t * 0.8));

  // spinning: standing right spins it right, left spins it left, faster further out.
  // In the middle it only turns slowly on its own. Speed changes smoothly, like a heavy wheel.
  const side = people.length ? constrain((sumX / people.length / width) * 2 - 1, -1, 1) : 0;
  let out = constrain((Math.abs(side) - SPIN_MID) / (1 - SPIN_MID), 0, 1);
  out = out * out * (3 - 2 * out);
  spinV += (Math.sign(side) * out * SPIN_SIDE - spinV) * 0.03;
  yaw += (spinV + SPIN) / 60;
  const pitch = 0.25 * Math.sin(t * 0.05) - 0.15 * k;
  cY = Math.cos(yaw); sY = Math.sin(yaw);
  cP = Math.cos(pitch); sP = Math.sin(pitch);

  updateDust();
  updateCells();
  updatePulses();

  const ctx = drawingContext;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, width, height);
  drawDust(ctx);
  drawCells(ctx);

  if (showFps) {
    ctx.fillStyle = '#fff';
    ctx.font = `${12 * U + 4}px monospace`;
    ctx.fillText(`${frameRate().toFixed(0)} fps  cells ${cells.length}  people ${people.length}`, 10, height - 10);
  }
}
