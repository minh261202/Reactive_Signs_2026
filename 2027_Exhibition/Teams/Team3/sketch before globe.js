// SLIME MOULD, MAPPED — black and white
// After the three Team 3 pictures:
//   14.20.58  a slime mould: a central mass, a lacy net of veins, food flakes
//   14.20.50  a wire globe full of radial "umbel" trees ending in square dots
//   14.20.43  Dataism: a ring of dots with hairlines, a sphere with spiky data
//             traces, a fan of lines from one point to many dots
//
// Back: a real slime mould simulation (Physarum): thousands of tiny agents that
//   follow each other's trails. They build the lacy network and thick veins by
//   themselves, between the central mass and the food flakes.
// Food flakes: each grows a radial umbel tree (hub, spokes, square dots) once
//   the slime reaches it. Flakes are eaten up after a while and new ones appear.
// Front: a thin wire globe around the mass, a ring of dots with hairlines on its
//   edge, and data spikes that read how much slime is under them.
//
// Made for the RealSense looking down from above (every person is tracked):
//   where you stand       -> you are food: the slime mould grows veins toward you
//   near a flake          -> a fan of fine lines joins you to its umbel
//   moving                -> the globe turns with you, the data spikes jump
//   forward (up)          -> the globe opens up
// Keys:  R = restart   S = save PNG   F = show fps

// ── settings ──
const SW = 240, SH = 600;     // slime simulation grid (cells)
const AGENTS = 16000;         // slime agents (one per cell at most)
const SENSE_ANGLE = 0.4;      // how far left/right an agent feels (radians)
const SENSE_DIST = 9;         // how far ahead it feels (cells)
const TURN = 0.75;            // how sharply it turns (radians)
const DEPOSIT = 5;            // trail an agent leaves per step
const DECAY = 0.9;            // how quickly trails fade (lower = thinner net)
const GLOW = 5;               // trail strength that shows as full white
const FLAKES = 7;             // food flakes
const FLAKE_LIFE = [50, 90];  // seconds a flake lasts before it is eaten
const PERSON_FOOD = 3;        // how strongly people attract the slime
const MASS_FOOD = 0.8;        // how strongly the central mass holds it
const GLOBE_R = 165;          // globe radius (px at 1200 px tall)
const RING_DOTS = 200;        // dots on the globe's edge
const SPIKES = 64;            // data spikes around the globe
const FAN_R = 260;            // how close (px) to a flake a person gets a fan
const FOCAL = 900;

// ── state ──
let U = 1, W0 = 0, H0 = 0, t = 0;
let showFps = false;
let people = [], activity = 0;
let near = 0, yaw = 0, cY = 1, sY = 0, cP = 1, sP = 0;
const P = { x: 0, y: 0, s: 1, d: 0.5 };

const ax = new Float32Array(AGENTS), ay = new Float32Array(AGENTS), ah = new Float32Array(AGENTS);
const occ = new Uint8Array(SW * SH);   // one agent per cell: this is what makes a net, not one thick tube
let trail = new Float32Array(SW * SH), trail2 = new Float32Array(SW * SH);
let simCanvas, simCtx, simImg;
let flakes = [];              // {x, y (cells), age, dur, life, g, umbel}
let ring = [];                // {a, r, s, ph, len}

function setup() {
  createPosterCanvas();
  pixelDensity(Math.min(2, displayDensity()));
  frameRate(60);
  simCanvas = document.createElement('canvas');
  simCanvas.width = SW; simCanvas.height = SH;
  simCtx = simCanvas.getContext('2d');
  simImg = simCtx.createImageData(SW, SH);
  for (let i = 3; i < simImg.data.length; i += 4) simImg.data[i] = 255;
  build();
}

function build() {
  W0 = width; H0 = height;
  U = height / 1200;
  restart();
}

function restart() {
  trail.fill(0); trail2.fill(0);
  // the slime starts as the central mass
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
  flakes = [];
  for (let k = 0; k < FLAKES; k++) flakes.push(newFlake(random(0, 0.6)));
  ring = [];
  for (let k = 0; k < RING_DOTS; k++) {
    // clustered like the photo: bunches of dots with gaps between
    const a = (k / RING_DOTS) * TWO_PI + random(-0.02, 0.02);
    ring.push({ a, r: 1.03 + Math.pow(Math.random(), 2) * 0.12, s: 0.8 + Math.pow(Math.random(), 4) * 3, ph: random(TWO_PI), len: random(12, 55) });
  }
}

function keyPressed() {
  if (key === 'r' || key === 'R') restart();
  if (key === 's' || key === 'S') saveCanvas('slime-mould', 'png');
  if (key === 'f' || key === 'F') showFps = !showFps;
}

const ease = (q) => { q = constrain(q, 0, 1); return q * q * (3 - 2 * q); };

// a food flake somewhere away from the middle, with its umbel tree
function newFlake(startAge = 0) {
  let x, y;
  for (let k = 0; k < 50; k++) {
    x = random(20, SW - 20); y = random(40, SH - 40);
    const far = Math.hypot(x - SW / 2, (y - SH / 2) * 0.6) > 60;
    if (far && !flakes.some((f) => Math.hypot(f.x - x, f.y - y) < 70)) break;
  }
  // umbel: hub -> spokes on a dome -> small spokes -> square dots
  const n1 = 7 + ((Math.random() * 5) | 0), spokes = [];
  for (let i = 0; i < n1; i++) {
    const th = (i / n1) * TWO_PI + random(-0.2, 0.2), ph = random(0.35, 1.1);
    const d = [Math.sin(ph) * Math.cos(th), Math.sin(ph) * Math.sin(th), Math.cos(ph)];
    const n2 = 4 + ((Math.random() * 5) | 0), kids = [];
    for (let j = 0; j < n2; j++) {
      const th2 = (j / n2) * TWO_PI, sp = random(0.3, 0.6);
      kids.push([d[0] + Math.cos(th2) * sp, d[1] + Math.sin(th2) * sp, d[2] + random(-0.2, 0.3)]);
    }
    spokes.push({ d, len: random(22, 34), kids, klen: random(9, 15) });
  }
  const dur = random(FLAKE_LIFE[0], FLAKE_LIFE[1]);
  return { x, y, age: startAge * dur, dur, life: 0, g: 0, spin: random(TWO_PI), tilt: random(-0.6, 0.6), spokes };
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
  // food: the mass, the flakes, the people
  feed(SW / 2, SH / 2, 20, MASS_FOOD);
  for (const f of flakes) feed(f.x, f.y, 6, 1.5 * f.life);
  const cs = width / SW;
  for (const p of people) feed(p.sx / cs, p.sy / cs, 9, PERSON_FOOD);

  const T = trail;
  const at = (x, y) => (x < 0 || y < 0 || x >= SW || y >= SH ? -1 : T[(y | 0) * SW + (x | 0)]);
  for (let i = 0; i < AGENTS; i++) {
    let x = ax[i], y = ay[i], h = ah[i];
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

function drawSlime(ctx) {
  const d = simImg.data, T = trail;
  for (let i = 0; i < SW * SH; i++) {
    const v = 1 - Math.exp(-T[i] / GLOW);
    const g = (v * v * 235) | 0;   // dim mesh, bright veins
    d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = g;
  }
  simCtx.putImageData(simImg, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(simCanvas, 0, 0, width, height);
}

// how much slime is around a cell
function slimeAt(cx, cy) {
  const x = constrain(cx | 0, 0, SW - 1), y = constrain(cy | 0, 0, SH - 1);
  return 1 - Math.exp(-trail[y * SW + x] / GLOW);
}

// ─────────────────────────────────────────────
// 3D — the globe sits around the central mass
// ─────────────────────────────────────────────

function project(x, y, z) {
  const x1 = x * cY + z * sY;
  const z1 = -x * sY + z * cY;
  const y1 = y * cP - z1 * sP;
  const z2 = y * sP + z1 * cP;
  const f = FOCAL * U;
  const s = f / Math.max(f - z2, f * 0.2);
  P.x = width / 2 + x1 * s; P.y = height / 2 + y1 * s; P.s = s;
  P.d = constrain(0.5 + z2 / (400 * U), 0, 1);
}

// ─────────────────────────────────────────────

function draw() {
  if (width !== W0 || height !== H0) build();
  const now = millis() * 0.001;
  const dt = Math.min(0.05, Math.max(0, now - t));
  t = now;
  updatePeople();

  let top = 1, sumX = 0;
  for (const p of people) { top = Math.min(top, p.sy / height); sumX += p.sx; }
  near += (constrain(1 - top, 0, 1) - near) * 0.03;
  const side = constrain((sumX / Math.max(1, people.length) / width) * 2 - 1, -1, 1);
  yaw += (side * 0.9 + t * 0.05 - yaw) * 0.03;
  const pitch = 0.35 + 0.1 * Math.sin(t * 0.07);
  cY = Math.cos(yaw); sY = Math.sin(yaw);
  cP = Math.cos(pitch); sP = Math.sin(pitch);

  // flakes: appear, are eaten, and come back somewhere else
  for (let i = 0; i < flakes.length; i++) {
    const f = flakes[i];
    f.age += dt;
    f.life = Math.min(ease(f.age / 4), ease((f.dur - f.age) / 6));
    if (f.age > f.dur) { flakes[i] = newFlake(); continue; }
    // the umbel grows once the slime has reached the flake
    f.g += (Math.min(f.life, ease((slimeAt(f.x, f.y) - 0.35) / 0.4)) - f.g) * 0.02;
    f.spin += dt * 0.15;
  }

  stepSlime();

  const ctx = drawingContext;
  drawSlime(ctx);
  drawGlobe(ctx);
  drawUmbels(ctx);
  drawFans(ctx);

  if (showFps) {
    ctx.fillStyle = '#fff';
    ctx.font = `${12 * U + 4}px monospace`;
    ctx.fillText(`${frameRate().toFixed(0)} fps  people ${people.length}`, 10, height - 10);
  }
}

// ─────────────────────────────────────────────
// GLOBE — wire sphere, a ring of dots with hairlines, data spikes
// ─────────────────────────────────────────────

function drawGlobe(ctx) {
  const k = ease(near);
  const R = GLOBE_R * U * (1 + 0.3 * k);
  const cx = width / 2, cy = height / 2, cs = width / SW;
  ctx.save();
  ctx.lineCap = 'round';

  // meridians and parallels, the back half fainter
  const front = new Path2D(), back = new Path2D();
  const line = (fn) => {
    let prev = null;
    for (let q = 0; q <= 40; q++) {
      const v = fn(q / 40);
      project(v[0] * R, v[1] * R, v[2] * R);
      const p = P.d >= 0.5 ? front : back;
      if (prev && prev.p === p) p.lineTo(P.x, P.y); else p.moveTo(P.x, P.y);
      prev = { p };
    }
  };
  for (let m = 0; m < 10; m++) {
    const ph = (m / 10) * Math.PI;
    line((u) => { const th = u * TWO_PI; return [Math.cos(th) * Math.cos(ph), Math.sin(th), Math.cos(th) * Math.sin(ph)]; });
  }
  for (let l = 1; l < 6; l++) {
    const la = (l / 6) * Math.PI - HALF_PI;
    line((u) => { const th = u * TWO_PI; return [Math.cos(th) * Math.cos(la), Math.sin(la), Math.sin(th) * Math.cos(la)]; });
  }
  ctx.lineWidth = 0.6 * U;
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.stroke(back);
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.stroke(front);

  // ring of dots on the edge, each with a hairline flowing outward
  const dots = new Path2D(), hairs = new Path2D();
  for (const d of ring) {
    const r = R * d.r, a = d.a + t * 0.01;
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    const s = d.s * U;
    dots.moveTo(x + s, y); dots.arc(x, y, s, 0, TWO_PI);
    const bend = Math.sin(t * 0.6 + d.ph) * 0.25, L = d.len * U * (1 + activity);
    hairs.moveTo(x, y);
    hairs.quadraticCurveTo(x + Math.cos(a + bend) * L * 0.6, y + Math.sin(a + bend) * L * 0.6,
      x + Math.cos(a + bend * 2) * L, y + Math.sin(a + bend * 2) * L);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 0.5 * U;
  ctx.stroke(hairs);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fill(dots);

  // data spikes: each reads how much slime lies under it, and jitters with movement
  const spikes = new Path2D(), tips = new Path2D();
  for (let i = 0; i < SPIKES; i++) {
    const a = (i / SPIKES) * TWO_PI + 0.03;
    const sx = cx + Math.cos(a) * R * 1.18, sy = cy + Math.sin(a) * R * 1.18;
    const v = slimeAt(sx / cs, sy / cs);
    const len = R * (0.06 + 0.45 * v), n = 10;
    spikes.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
    let x = 0, y = 0;
    for (let q = 1; q <= n; q++) {
      const r = R + (len * q) / n;
      const j = (q % 2 ? 1 : -1) * (1.5 + 4 * activity) * U * Math.sin(t * 9 + i * 1.7 + q);
      x = cx + Math.cos(a) * r - Math.sin(a) * j;
      y = cy + Math.sin(a) * r + Math.cos(a) * j;
      spikes.lineTo(x, y);
    }
    tips.moveTo(x + 2 * U, y); tips.arc(x, y, 2 * U, 0, TWO_PI);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 0.8 * U;
  ctx.stroke(spikes);
  ctx.fillStyle = '#fff';
  ctx.fill(tips);
  ctx.beginPath(); ctx.arc(cx, cy, 3.5 * U, 0, TWO_PI); ctx.fill();   // the centre point
  ctx.restore();
}

// ─────────────────────────────────────────────
// UMBELS — radial trees on the flakes, turning slowly in 3D
// ─────────────────────────────────────────────

function umbelPoint(f, v, len, hx, hy) {
  // spin around the umbel's own axis, then tilt it
  const c = Math.cos(f.spin), s = Math.sin(f.spin);
  let x = v[0] * c - v[1] * s, y = v[0] * s + v[1] * c, z = v[2];
  const ct = Math.cos(f.tilt + 0.9), st = Math.sin(f.tilt + 0.9);
  const y2 = y * ct - z * st;
  return [hx + x * len, hy + y2 * len];
}

function drawUmbels(ctx) {
  const cs = width / SW, lines = new Path2D(), squares = new Path2D(), hubs = new Path2D();
  for (const f of flakes) {
    const hx = f.x * cs, hy = f.y * cs, g = f.g * U;
    const hr = (2 + 3 * f.life) * U;
    hubs.moveTo(hx + hr, hy); hubs.arc(hx, hy, hr, 0, TWO_PI);   // the flake itself
    if (f.g < 0.03) continue;
    f.ends = [];
    for (const sp of f.spokes) {
      const e = umbelPoint(f, sp.d, sp.len * g, hx, hy);
      lines.moveTo(hx, hy); lines.lineTo(e[0], e[1]);
      for (const kd of sp.kids) {
        const q = umbelPoint(f, kd, sp.klen * g, 0, 0);
        const x = e[0] + q[0], y = e[1] + q[1];
        lines.moveTo(e[0], e[1]); lines.lineTo(x, y);
        const s = 2.4 * U * f.g;
        squares.rect(x - s / 2, y - s / 2, s, s);
        f.ends.push(x, y);
      }
    }
  }
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 0.6 * U;
  ctx.stroke(lines);
  ctx.fillStyle = '#fff';
  ctx.fill(squares);
  ctx.fill(hubs);
  ctx.restore();
}

// a fan of fine lines from each person to the square dots of the nearest umbel
function drawFans(ctx) {
  const cs = width / SW, path = new Path2D();
  let alpha = 0;
  for (const p of people) {
    let best = null, bd = FAN_R * U;
    for (const f of flakes) {
      if (!f.ends || f.g < 0.2) continue;
      const d = Math.hypot(f.x * cs - p.sx, f.y * cs - p.sy);
      if (d < bd) { bd = d; best = f; }
    }
    if (!best) continue;
    alpha = Math.max(alpha, (1 - bd / (FAN_R * U)) * best.g);
    for (let k = 0; k < best.ends.length; k += 2) { path.moveTo(p.sx, p.sy); path.lineTo(best.ends[k], best.ends[k + 1]); }
  }
  if (alpha <= 0) return;
  ctx.save();
  ctx.strokeStyle = `rgba(255,255,255,${0.35 * alpha})`;
  ctx.lineWidth = 0.5 * U;
  ctx.stroke(path);
  ctx.fillStyle = `rgba(255,255,255,${0.9 * alpha})`;
  for (const p of people) { ctx.beginPath(); ctx.arc(p.sx, p.sy, 2.5 * U, 0, TWO_PI); ctx.fill(); }
  ctx.restore();
}
