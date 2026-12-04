// SPORE / MYCELIUM — Team 10, black and white, really abstract
// How a fungus spreads, as a diagram that runs by itself: a cut through the
// world. Above the line is the air, below it three bands of ground, each only
// a texture: SOIL (a fine stipple), WOOD (long grain lines) and COMPOST (short
// broken fragments).
//   Spores: microscopic points drift down through the air. Where one lands on
//   the ground it may germinate: a small ring, and a hypha starts growing.
//   Mycelium: the hyphae grow as fine lines through the ground, branching as
//   they go. Each band shapes them: in soil they wander, along the wood grain
//   they run fast and straight, in compost they turn bushy and dense. Where
//   two networks meet they fuse (a small dot).
//   Fruiting: once a network is big enough, a fruiting body rises above it,
//   kept as a pure sign: a stem line with a cap that is either a fan of GILLS,
//   a dome of PORES or a round PUFFBALL. Light pulses carry food up the network
//   and the stem to the cap, and every pulse that arrives sets free a puff of
//   spores. Those drift off, land, germinate, and the cycle goes on.
//   Old networks and caps fade away and make room for new ones.
// It starts nearly empty: a few spores blow in from above.
//
// Made for the RealSense above the room (poster.blobs); without the camera the
// mouse is one person.
//   in the air       -> walking stirs the spores along like wind
//   near a cap       -> it opens up and releases far more spores
//   over the ground  -> the hyphae grow toward you (you are food)
// Keys:  R = restart   S = save PNG   F = show fps

// ── settings ──
// the cut
const GROUND = 0.4;           // where the ground starts (part of the height)
const SOIL_END = 0.62;        // soil down to here, then wood
const WOOD_END = 0.8;         // wood down to here, then compost
const LABELS = true;          // small labels: AIR, SOIL, WOOD, COMPOST and the counters
// spores
const SPORES_MAX = 2600;      // most spores in the air at once
const SPORE_RATE = 22;        // spores per second from a ripe cap
const PUFF = 14;              // spores set free by each pulse that reaches a cap
const SPORE_FALL = 7;         // how fast spores sink (px per second)
const AIR = 12;               // how strongly the air moves them sideways
const SPORE_LIFE = 40;        // seconds before a spore in the air is gone
const INTRO = 14;             // seconds at the start when spores blow in from above
const GERMINATE = 0.05;       // chance that a landed spore starts a network (0..1)
const ROOT_GAP = 45;          // a new network starts no nearer than this to another (px)
// mycelium
const CELL = 4;               // grid for collisions (px)
const STEP = 1.5;             // growth per step (px)
const MAX_COLONIES = 10;      // networks at once
const COLONY_NODES = 1100;    // how big one network can get
const COLONY_TIPS = 36;       // growing tips per network at most
const COLONY_LIFE = 100;      // seconds a network lives before it fades
// fruiting bodies
const FRUIT_AT = 240;         // network size from which a fruiting body rises
const MAX_FRUITS = 5;
const FRUIT_GAP = 70;         // smallest distance between two (px)
const FRUIT_LIFE = [45, 75];  // seconds (min, max)
const FRUIT_GROW = 6;         // seconds to rise and open
const PULSE_RATE = 2.5;       // food pulses per second along a network with a cap
const PULSE_SPEED = 14;       // network points per second
// people
const WIND_R = 130;           // how near (px) a person stirs the spores
const WIND = 0.5;             // how strongly
const OPEN_R = 150;           // how near (px) a person makes a cap open up
const SEEK_R = 220;           // how near (px) the hyphae feel a person

// ── state ──
let U = 1, W0 = 0, H0 = 0, t = 0, lastT = 0;
let showFps = false;
let people = [];
let gY, soilY, woodY;         // band edges in px
let bgC = null;               // the bands, drawn once
let cols = 0, rows = 0, gridT, gridO;
let colonies = [], fruits = [], pulses = [], rings = [];
let nextId = 1, landed = 0;
const sx = new Float32Array(SPORES_MAX), sy = new Float32Array(SPORES_MAX);
const svx = new Float32Array(SPORES_MAX), svy = new Float32Array(SPORES_MAX), sl = new Float32Array(SPORES_MAX);
let nSp = 0;

function setup() {
  createPosterCanvas();
  pixelDensity(Math.min(1.5, displayDensity()));
  frameRate(60);
  build();
}

function build() {
  W0 = width; H0 = height;
  U = height / 1200;
  gY = GROUND * height; soilY = SOIL_END * height; woodY = WOOD_END * height;
  cols = Math.ceil(width / (CELL * U)); rows = Math.ceil(height / (CELL * U));
  gridT = new Float32Array(cols * rows);
  gridO = new Int32Array(cols * rows);
  drawBands();
  restart();
}

function restart() {
  t = 0;
  gridT.fill(-1e9); gridO.fill(0);
  colonies = []; fruits = []; pulses = []; rings = [];
  nSp = 0; landed = 0;
}

function keyPressed() {
  if (key === 'r' || key === 'R') restart();
  if (key === 's' || key === 'S') saveCanvas('spore-mycelium', 'png');
  if (key === 'f' || key === 'F') showFps = !showFps;
}

const ease = (q) => { q = Math.min(1, Math.max(0, q)); return q * q * (3 - 2 * q); };
const layerAt = (y) => (y < soilY ? 0 : y < woodY ? 1 : 2);   // 0 soil, 1 wood, 2 compost

// ─────────────────────────────────────────────
// THE BANDS — soil, wood, compost as pure textures (drawn once)
// ─────────────────────────────────────────────

function drawBands() {
  const pd = pixelDensity();
  bgC = document.createElement('canvas');
  bgC.width = Math.round(width * pd); bgC.height = Math.round(height * pd);
  const c = bgC.getContext('2d');
  c.scale(pd, pd);
  c.fillStyle = '#000';
  c.fillRect(0, 0, width, height);
  // soil: a fine stipple, a little denser further down
  for (let i = 0; i < (width * (soilY - gY)) / 30; i++) {
    const y = gY + Math.pow(Math.random(), 0.8) * (soilY - gY);
    const g = 30 + Math.random() * 45;
    c.fillStyle = `rgb(${g},${g},${g})`;
    c.fillRect(Math.random() * width, y, 1.1 * U, 1.1 * U);
  }
  // wood: long grain lines, gently waving, with a few knots
  c.lineWidth = 0.6 * U;
  for (let y = soilY + 4 * U; y < woodY - 2 * U; y += 5 * U) {
    const g = 32 + Math.random() * 30, ph = Math.random() * 10;
    c.strokeStyle = `rgb(${g},${g},${g})`;
    c.beginPath();
    for (let x = 0; x <= width; x += 6 * U) {
      const w = Math.sin(x * 0.012 / U + ph) * 1.6 * U + Math.sin(x * 0.041 / U + ph * 2) * 0.6 * U;
      if (x === 0) c.moveTo(x, y + w); else c.lineTo(x, y + w);
    }
    c.stroke();
  }
  for (let k = 0; k < 3; k++) {
    const kx = Math.random() * width, ky = lerp(soilY, woodY, 0.25 + Math.random() * 0.5);
    for (let r = 1; r <= 4; r++) {
      c.strokeStyle = `rgb(${60 - r * 6},${60 - r * 6},${60 - r * 6})`;
      c.beginPath(); c.ellipse(kx, ky, r * 7 * U, r * 2.6 * U, 0, 0, TWO_PI); c.stroke();
    }
  }
  // compost: short broken fragments and a few small rings
  for (let i = 0; i < (width * (height - woodY)) / 90; i++) {
    const x = Math.random() * width, y = woodY + 3 * U + Math.random() * (height - woodY - 3 * U);
    const a = Math.random() * Math.PI, l = (3 + Math.random() * 9) * U, g = 32 + Math.random() * 48;
    c.strokeStyle = `rgb(${g},${g},${g})`;
    c.lineWidth = (0.5 + Math.random() * 0.8) * U;
    c.beginPath();
    if (Math.random() < 0.12) c.arc(x, y, l * 0.35, 0, TWO_PI);
    else { c.moveTo(x - Math.cos(a) * l / 2, y - Math.sin(a) * l / 2); c.lineTo(x + Math.cos(a) * l / 2, y + Math.sin(a) * l / 2); }
    c.stroke();
  }
  // the band edges: the ground line bright, the others only faint
  c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 1 * U;
  c.beginPath(); c.moveTo(0, gY); c.lineTo(width, gY); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 0.6 * U;
  c.setLineDash([2 * U, 5 * U]);
  for (const y of [soilY, woodY]) { c.beginPath(); c.moveTo(0, y); c.lineTo(width, y); c.stroke(); }
  c.setLineDash([]);
  if (LABELS) {
    c.fillStyle = 'rgba(255,255,255,0.45)';
    c.font = `${9 * U + 2}px monospace`;
    c.textAlign = 'right';
    const lab = (s, y) => c.fillText(s, width - 8 * U, y + 14 * U);
    lab('AIR', 0); lab('SOIL', gY); lab('WOOD', soilY); lab('COMPOST', woodY);
  }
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
  }
  people = now;
}

// ─────────────────────────────────────────────

function draw() {
  if (width !== W0 || height !== H0) build();
  const now = millis() * 0.001;
  const dt = Math.min(0.05, Math.max(0, now - lastT));
  lastT = now;
  t += dt;
  updatePeople();

  // spores blowing in from outside: at the start, and a trickle whenever no cap is there
  const inflow = t < INTRO ? 30 : fruits.length ? 0 : 5;
  let k = inflow * dt;
  while (k > 0) {
    if (Math.random() < k) addSpore(Math.random() * width, -4 * U, random(-6, 6) * U, SPORE_FALL * U, SPORE_LIFE);
    k -= 1;
  }

  const ctx = drawingContext;
  ctx.drawImage(bgC, 0, 0, width, height);
  growColonies(dt);
  drawColonies(ctx);
  updateFruits(dt);
  drawFruits(ctx);
  drawPulses(ctx, dt);
  updateSpores(dt);
  drawSpores(ctx);
  drawRings(ctx, dt);
  if (LABELS) drawCounters(ctx);

  if (showFps) {
    ctx.fillStyle = '#f00';
    ctx.font = `${12 * U + 4}px monospace`;
    ctx.fillText(`${frameRate().toFixed(0)} fps`, 10, height - 26 * U);
  }
}

// ─────────────────────────────────────────────
// SPORES — microscopic points in the air
// ─────────────────────────────────────────────

function addSpore(x, y, vx, vy, life) {
  if (nSp >= SPORES_MAX) return;
  sx[nSp] = x; sy[nSp] = y; svx[nSp] = vx; svy[nSp] = vy; sl[nSp] = life;
  nSp++;
}

function updateSpores(dt) {
  const R = WIND_R * U, R2 = R * R;
  for (let i = nSp - 1; i >= 0; i--) {
    let x = sx[i], y = sy[i];
    // the air: slow sideways currents, and a gentle sinking
    const flow = Math.sin(y * 0.011 / U + t * 0.25) * AIR * U + Math.sin(x * 0.007 / U - t * 0.17) * AIR * 0.4 * U;
    svx[i] += (flow - svx[i]) * dt * 0.7;
    svy[i] += (SPORE_FALL * U - svy[i]) * dt * 0.5;
    // people stir them along
    for (const p of people) {
      const dx = x - p.x, dy = y - p.y, d2 = dx * dx + dy * dy;
      if (d2 < R2) {
        const q = 1 - Math.sqrt(d2) / R;
        svx[i] += p.vx * q * WIND; svy[i] += p.vy * q * WIND;
      }
    }
    x += svx[i] * dt; y += svy[i] * dt;
    sl[i] -= dt;
    let gone = sl[i] <= 0 || x < -10 * U || x > width + 10 * U || y < -60 * U;
    if (!gone && y >= gY) { land(x); gone = true; }
    if (gone) {
      nSp--;
      sx[i] = sx[nSp]; sy[i] = sy[nSp]; svx[i] = svx[nSp]; svy[i] = svy[nSp]; sl[i] = sl[nSp];
      continue;
    }
    sx[i] = x; sy[i] = y;
  }
}

function drawSpores(ctx) {
  const s = 1.2 * U, path = new Path2D();
  for (let i = 0; i < nSp; i++) path.rect(sx[i] - s / 2, sy[i] - s / 2, s, s);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fill(path);
}

// a spore reaches the ground: sometimes it germinates
function land(x) {
  landed++;
  if (colonies.length >= MAX_COLONIES || Math.random() > GERMINATE) return;
  for (const c of colonies) if (Math.abs(c.rx - x) < ROOT_GAP * U) return;
  rings.push({ x, y: gY, age: 0 });
  newColony(x, gY + 2 * U);
}

// germination rings: a small circle opening where a spore takes hold
function drawRings(ctx, dt) {
  ctx.save();
  ctx.lineWidth = 0.8 * U;
  for (let i = rings.length - 1; i >= 0; i--) {
    const r = rings[i];
    r.age += dt;
    if (r.age > 1.6) { rings.splice(i, 1); continue; }
    const q = r.age / 1.6;
    ctx.strokeStyle = `rgba(255,255,255,${0.8 * (1 - q)})`;
    ctx.beginPath(); ctx.arc(r.x, r.y, (3 + 18 * ease(q)) * U, 0, TWO_PI); ctx.stroke();
  }
  ctx.restore();
}

// ─────────────────────────────────────────────
// MYCELIUM — hyphae growing through the bands
// ─────────────────────────────────────────────

function newColony(x, y) {
  const c = {
    id: nextId++, rx: x, ry: y, age: 0, fruit: null,
    nx: new Float32Array(COLONY_NODES), ny: new Float32Array(COLONY_NODES),
    par: new Int32Array(COLONY_NODES), ord: new Uint8Array(COLONY_NODES), n: 1,
    tips: [], fuses: [],
  };
  c.nx[0] = x; c.ny[0] = y; c.par[0] = -1;
  const k = floor(random(2, 4));
  for (let i = 0; i < k; i++) addTip(c, x, y, HALF_PI + random(-1, 1), 0, 0);
  colonies.push(c);
}

function addTip(c, x, y, a, node, ord) {
  if (c.tips.length >= COLONY_TIPS) return;
  c.tips.push({ x, y, a, node, ord, steps: 0, cell: -1, max: random(250, 700) });
}

// how each band shapes the growth: speed (steps per frame), wandering, branching
const BAND = [
  { speed: 1, wander: 0.28, branch: 0.016 },   // soil: wanders
  { speed: 2, wander: 0.08, branch: 0.008 },   // wood: fast and straight along the grain
  { speed: 1, wander: 0.45, branch: 0.035 },   // compost: bushy and dense
];

function growColonies(dt) {
  const R = SEEK_R * U, cs = CELL * U;
  for (let ci = colonies.length - 1; ci >= 0; ci--) {
    const c = colonies[ci];
    c.age += dt;
    if (c.age > COLONY_LIFE) { colonies.splice(ci, 1); continue; }
    // a big enough network sends up a fruiting body
    if (!c.fruit && c.n > FRUIT_AT && c.age < COLONY_LIFE * 0.6) tryFruit(c);
    if (c.age > COLONY_LIFE * 0.7 || c.n >= COLONY_NODES) continue;   // done growing

    for (let i = c.tips.length - 1; i >= 0; i--) {
      const tp = c.tips[i];
      const B = BAND[layerAt(tp.y)];
      let dead = false;
      for (let s = 0; s < B.speed && !dead; s++) {
        // wander (smooth), shaped by the band
        tp.a += (noise(tp.x * 0.02 / U, tp.y * 0.02 / U, c.id * 0.7) - 0.5) * B.wander * 2 + (Math.random() - 0.5) * B.wander * 0.3;
        if (B === BAND[1]) {   // follow the grain
          const want = Math.cos(tp.a) >= 0 ? 0 : Math.PI;
          let d = want - tp.a; d = Math.atan2(Math.sin(d), Math.cos(d));
          tp.a += d * 0.08;
        }
        // people are food: grow toward them
        for (const p of people) {
          if (p.y < gY) continue;
          const dx = p.x - tp.x, dy = p.y - tp.y;
          if (dx * dx + dy * dy < R * R) {
            let d = Math.atan2(dy, dx) - tp.a; d = Math.atan2(Math.sin(d), Math.cos(d));
            tp.a += d * 0.05;
          }
        }
        let nx = tp.x + Math.cos(tp.a) * STEP * U, ny = tp.y + Math.sin(tp.a) * STEP * U;
        if (ny < gY + 2 * U) { tp.a = -tp.a; ny = gY + 2 * U; }          // stay under the ground
        if (nx < 0 || nx >= width || ny >= height) { dead = true; break; }
        // meeting another hypha: fuse with a stranger, stop at its own
        const cell = ((ny / cs) | 0) * cols + ((nx / cs) | 0);
        if (cell !== tp.cell && gridT[cell] > t - COLONY_LIFE && tp.steps > 4) {
          if (gridO[cell] !== c.id) c.fuses.push(nx, ny);
          addNode(c, tp, nx, ny);
          dead = true; break;
        }
        gridT[cell] = t; gridO[cell] = c.id; tp.cell = cell;
        tp.x = nx; tp.y = ny; tp.steps++;
        if (tp.steps % 3 === 0) addNode(c, tp, nx, ny);
        if (Math.random() < B.branch && tp.steps > 6) {
          addTip(c, nx, ny, tp.a + (Math.random() < 0.5 ? -1 : 1) * random(0.5, 1.1), tp.node, Math.min(3, tp.ord + 1));
        }
        if (tp.steps > tp.max || c.n >= COLONY_NODES) dead = true;
      }
      if (dead) c.tips.splice(i, 1);
    }
    // keep the network going: a dead end sprouts a new side tip now and then
    if (c.tips.length < 3 && c.n > 4 && Math.random() < 0.05) {
      const j = 1 + floor(Math.random() * (c.n - 1));
      addTip(c, c.nx[j], c.ny[j], random(TWO_PI), j, Math.min(3, c.ord[j] + 1));
    }
  }
}

function addNode(c, tp, x, y) {
  if (c.n >= COLONY_NODES) return;
  c.nx[c.n] = x; c.ny[c.n] = y; c.par[c.n] = tp.node; c.ord[c.n] = tp.ord;
  tp.node = c.n++;
}

function drawColonies(ctx) {
  ctx.save();
  ctx.lineCap = 'round';
  for (const c of colonies) {
    const fade = ease(c.age / 1.5) * (1 - ease((c.age - COLONY_LIFE * 0.75) / (COLONY_LIFE * 0.25)));
    if (fade <= 0.01) continue;
    const main = new Path2D(), fine = new Path2D();
    for (let i = 1; i < c.n; i++) {
      const p = c.par[i], path = c.ord[i] <= 1 ? main : fine;
      path.moveTo(c.nx[p], c.ny[p]); path.lineTo(c.nx[i], c.ny[i]);
    }
    for (const tp of c.tips) {   // the growing ends
      const path = tp.ord <= 1 ? main : fine;
      path.moveTo(c.nx[tp.node], c.ny[tp.node]); path.lineTo(tp.x, tp.y);
    }
    ctx.globalAlpha = fade;
    ctx.strokeStyle = 'rgb(225,225,225)'; ctx.lineWidth = 0.9 * U; ctx.stroke(main);
    ctx.strokeStyle = 'rgb(150,150,150)'; ctx.lineWidth = 0.5 * U; ctx.stroke(fine);
    // fusions, the root and the growing tips as small points
    ctx.fillStyle = '#fff';
    const dots = new Path2D();
    for (let k = 0; k < c.fuses.length; k += 2) { dots.moveTo(c.fuses[k] + 1.6 * U, c.fuses[k + 1]); dots.arc(c.fuses[k], c.fuses[k + 1], 1.6 * U, 0, TWO_PI); }
    for (const tp of c.tips) dots.rect(tp.x - 0.8 * U, tp.y - 0.8 * U, 1.6 * U, 1.6 * U);
    ctx.fill(dots);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 0.8 * U;
    ctx.beginPath(); ctx.arc(c.rx, c.ry, 2.5 * U, 0, TWO_PI); ctx.stroke();
  }
  ctx.restore();
}

// ─────────────────────────────────────────────
// FRUITING BODIES — gills, pores or puffball, kept as signs
// ─────────────────────────────────────────────

function tryFruit(c) {
  if (fruits.length >= MAX_FRUITS) return;
  const x = constrain(c.rx + random(-20, 20) * U, 34 * U, width - 34 * U);
  for (const f of fruits) if (Math.abs(f.x - x) < FRUIT_GAP * U) return;
  const type = random(['gills', 'pores', 'puff']);
  const w = random(30, 58) * U;
  const f = {
    x, type, w, col: c, age: 0, life: random(FRUIT_LIFE[0], FRUIT_LIFE[1]),
    stem: random(70, gY / U - 90) * U, charge: 0, open: 0, ph: random(TWO_PI),
    dots: [], capY: gY, vis: 0,
  };
  // the pattern inside the cap, made once
  if (type === 'pores') {
    const h = w * 0.42, sp = 4.2 * U;
    for (let y = -h; y < -1.5 * U; y += sp * 0.87) {
      const row = Math.round(y / (sp * 0.87));
      for (let xx = -w / 2; xx <= w / 2; xx += sp) {
        const px = xx + (row % 2 ? sp / 2 : 0);
        if ((px / (w / 2)) ** 2 + (y / h) ** 2 < 0.8) f.dots.push(px, y);
      }
    }
  } else if (type === 'puff') {
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * TWO_PI, r = Math.sqrt(Math.random()) * w * 0.42;
      f.dots.push(Math.cos(a) * r, Math.sin(a) * r);
    }
  }
  c.fruit = f;
  fruits.push(f);
}

function updateFruits(dt) {
  const R = OPEN_R * U;
  for (let i = fruits.length - 1; i >= 0; i--) {
    const f = fruits[i];
    f.age += dt;
    if (f.age > f.life) { if (f.col.fruit === f) f.col.fruit = null; fruits.splice(i, 1); continue; }
    const grow = ease(f.age / FRUIT_GROW);
    const wither = ease((f.age - (f.life - 5)) / 5);
    f.vis = grow * (1 - wither);
    f.capY = gY - f.stem * grow * (1 - 0.3 * wither);
    // a person near: it opens up
    let near = 0;
    for (const p of people) near = Math.max(near, 1 - Math.hypot(p.x - f.x, p.y - f.capY) / R);
    f.open += (Math.max(0, near) - f.open) * 0.05;
    if (grow < 1 || wither > 0) continue;
    // release: a steady stream, more when open, and a puff for every pulse that arrived
    let n = SPORE_RATE * (1 + 3 * f.open) * dt + f.charge * PUFF;
    f.charge = 0;
    while (n > 0) {
      if (Math.random() < n) emit(f);
      n -= 1;
    }
  }
}

function emit(f) {
  const w = f.w * (1 + 0.25 * f.open);
  if (f.type === 'gills') {
    // from the gill edges, falling out under the cap
    addSpore(f.x + random(-0.45, 0.45) * w, f.capY + 1 * U, random(-5, 5) * U, random(4, 14) * U, SPORE_LIFE);
  } else if (f.type === 'pores') {
    // out of the pore openings along the underside
    addSpore(f.x + (Math.round(random(-5, 5)) / 5) * w * 0.42, f.capY + 1.5 * U, random(-2, 2) * U, random(8, 16) * U, SPORE_LIFE);
  } else {
    // a puffball: a burst out of the opening at the top
    const r = w * 0.5, a = -HALF_PI + random(-0.7, 0.7), v = random(18, 45) * U;
    addSpore(f.x, f.capY - 2 * r, Math.cos(a) * v, Math.sin(a) * v, SPORE_LIFE);
  }
}

function drawFruits(ctx) {
  ctx.save();
  ctx.lineCap = 'round';
  for (const f of fruits) {
    if (f.vis <= 0.01) continue;
    ctx.globalAlpha = f.vis;
    const w = f.w * (0.3 + 0.7 * f.vis) * (1 + 0.25 * f.open), cy = f.capY, x = f.x;
    const sway = Math.sin(t * 0.6 + f.ph) * 2 * U;
    // stem: one line, with a small foot on the ground line
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.1 * U;
    ctx.beginPath(); ctx.moveTo(x, gY); ctx.quadraticCurveTo(x + sway, (gY + cy) / 2, x + sway * 0.6, cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 5 * U, gY); ctx.lineTo(x + 5 * U, gY); ctx.stroke();
    const cx = x + sway * 0.6;
    if (f.type === 'gills') {
      // a dome outline with a fan of gill lines from the stem top
      const h = w * 0.45;
      ctx.lineWidth = 1 * U;
      ctx.beginPath(); ctx.ellipse(cx, cy, w / 2, h, 0, Math.PI, TWO_PI); ctx.lineTo(cx - w / 2, cy); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 0.5 * U;
      ctx.beginPath();
      const G = 22;
      for (let k = 1; k < G; k++) {
        const th = Math.PI + (k / G) * Math.PI;
        ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(th) * w * 0.48, cy + Math.sin(th) * h * 0.94);
      }
      ctx.stroke();
    } else if (f.type === 'pores') {
      // a dome full of pores, and a row of open pores along the underside
      const h = w * 0.42, k = w / f.w;
      ctx.lineWidth = 1 * U;
      ctx.beginPath(); ctx.ellipse(cx, cy, w / 2, h, 0, Math.PI, TWO_PI); ctx.lineTo(cx - w / 2, cy); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      const dots = new Path2D(), r = 0.9 * U;
      for (let i = 0; i < f.dots.length; i += 2) {
        const px = cx + f.dots[i] * k, py = cy + f.dots[i + 1] * k;
        dots.moveTo(px + r, py); dots.arc(px, py, r, 0, TWO_PI);
      }
      ctx.fill(dots);
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 0.6 * U;
      ctx.beginPath();
      for (let i = -5; i <= 5; i++) { const px = cx + (i / 5) * w * 0.42; ctx.moveTo(px + 1.4 * U, cy + 1.5 * U); ctx.arc(px, cy + 1.5 * U, 1.4 * U, 0, TWO_PI); }
      ctx.stroke();
    } else {
      // a puffball: a breathing circle, stippled, with an opening at the top
      const r = (w / 2) * (1 + 0.05 * Math.sin(t * 1.6 + f.ph)), oy = cy - r, k = r / (f.w / 2);
      ctx.lineWidth = 1 * U;
      ctx.beginPath(); ctx.arc(cx, oy, r, -HALF_PI + 0.22, -HALF_PI - 0.22 + TWO_PI); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      const dots = new Path2D(), s = 1 * U;
      for (let i = 0; i < f.dots.length; i += 2) dots.rect(cx + f.dots[i] * k - s / 2, oy + f.dots[i + 1] * k - s / 2, s, s);
      ctx.fill(dots);
    }
  }
  ctx.restore();
}

// ─────────────────────────────────────────────
// PULSES — food running through the network, up the stem, into the cap
// ─────────────────────────────────────────────

function drawPulses(ctx, dt) {
  // new pulses start somewhere in a network that carries a cap
  for (const c of colonies) {
    const f = c.fruit;
    if (!f || f.vis < 0.9 || c.n < 10) continue;
    if (Math.random() < PULSE_RATE * dt) pulses.push({ c, f, node: 1 + floor(Math.random() * (c.n - 1)), q: 0, up: -1 });
  }
  const path = new Path2D(), glow = new Path2D(), r = 1.3 * U;
  for (let i = pulses.length - 1; i >= 0; i--) {
    const p = pulses[i], c = p.c, f = p.f;
    if (!colonies.includes(c) || !fruits.includes(f)) { pulses.splice(i, 1); continue; }
    let x, y;
    if (p.up < 0) {
      // back along the hyphae, node by node, to the root
      p.q += PULSE_SPEED * dt;
      while (p.q >= 1 && p.node > 0) { p.q -= 1; p.node = c.par[p.node]; }
      if (p.node <= 0) { p.up = 0; x = c.rx; y = c.ry; }
      else {
        const a = p.node, b = c.par[a];
        x = lerp(c.nx[a], c.nx[b], p.q); y = lerp(c.ny[a], c.ny[b], p.q);
      }
    } else {
      // from the root to the stem, and up the stem to the cap
      p.up += dt * 1.1;
      if (p.up >= 1) { f.charge++; pulses.splice(i, 1); continue; }
      const u = p.up;
      if (u < 0.25) { x = lerp(c.rx, f.x, u / 0.25); y = lerp(c.ry, gY, u / 0.25); }
      else { x = f.x; y = lerp(gY, f.capY, (u - 0.25) / 0.75); }
    }
    path.moveTo(x + r, y); path.arc(x, y, r, 0, TWO_PI);
    glow.moveTo(x + r * 3, y); glow.arc(x, y, r * 3, 0, TWO_PI);
  }
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fill(glow);
  ctx.fillStyle = '#fff';
  ctx.fill(path);
  ctx.restore();
}

// ─────────────────────────────────────────────
// COUNTERS — a small technical readout at the bottom
// ─────────────────────────────────────────────

function drawCounters(ctx) {
  let nodes = 0;
  for (const c of colonies) nodes += c.n;
  const len = (nodes * 3 * STEP) / 1000;   // drawn length of all hyphae, in thousands of px
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = `${9 * U + 2}px monospace`;
  ctx.fillText(`SPORES ${String(nSp).padStart(4, '0')}   LANDED ${String(landed).padStart(5, '0')}`, 8 * U, height - 22 * U);
  ctx.fillText(`NETWORKS ${colonies.length}   HYPHAE ${len.toFixed(1)}K   FRUITING ${fruits.length}`, 8 * U, height - 9 * U);
  ctx.restore();
}
