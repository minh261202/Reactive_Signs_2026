// MUSHROOM GROUND — Team 8
// The video "depth of field effect.mp4" is read as a height map: its light and
// dark become hills and folds of a soft ground, lit from the upper left and
// printed as a halftone of round dots. High dots shift more with you than low
// ones, so the ground has depth.
// Out of this ground grow mushrooms, kept really abstract and made of the same
// dots: a column of dots for the stem, a dome of dotted rings for the cap and
// fine dotted lines for the gills underneath. They sprout where the ground in
// the video rises highest and wither when it sinks again, so they come and go
// with the video. Under the ground a dotted mycelium links each mushroom to its
// neighbours, with a light running along it. Mushrooms near a person open up
// and drop spores, and everything breathes.
//
// Made for the RealSense above the room (poster.blobs); without the camera the
// mouse is one person.
//   nobody there      -> the poster rests: the video stops, everything dims
//   someone enters    -> the video runs, mushrooms sprout on the high places
//   near a mushroom   -> it opens its cap and drops spores
//   moving up         -> the breath gets deeper (it always breathes a little)
//   left / right      -> the ground and the mushrooms shift in depth (parallax)
// Keys:  R = restart   S = save PNG   F = show fps
// Open the poster through a local server: from a file:// page the browser does
// not let the sketch read the video, and a soft noise ground is used instead.

// ── settings ──
const VIDEO = 'depth of field effect.mp4';
// the ground (halftone)
const HT_CELL = 7;            // distance between the dots (px); smaller = finer, slower
const HT_DOT = 0.62;          // the biggest dot, as a part of that distance
const HT_RELIEF = 7;          // how strongly the folds are lit
const HT_HEIGHT = 0.45;       // how much high places are brighter
const HT_DEPTH = 18;          // how far high dots shift against low ones with parallax (px)
const HT_SPEED = 0.6;         // video speed while someone is there
// mushrooms
const MUSHROOMS = 9;          // at most this many at once
const SPAWN_EVERY = 0.7;      // seconds between looking for a new place to sprout
const PEAK = 0.72;            // how high the ground must be for a mushroom (0..1)
const WITHER = 0.45;          // below this height a mushroom withers
const MIN_GAP = 80;           // smallest distance between two mushrooms (px)
const SIZE_MIN = 55, SIZE_MAX = 130; // cap width (px)
const GROW_TIME = 4;          // seconds to grow up
const OPEN_R = 170;           // how near a person must be to make a mushroom open (px)
const SPORES = 700;           // most spores in the air at once
const MYCELIUM = true;        // the dotted lines linking the mushrooms
// breath
const BREATH_RATE = 0.2;      // breaths per second
const BREATH_AMT = 0.12;      // how much the mushrooms swell with each breath
const BREATH_CALM = 0.35;     // how deep it breathes while nobody moves up (0..1)
const UP_SPEED = 3;           // speed upward (px per frame) that makes it breathe fully
const BREATH_HOLD = 8;        // seconds the deep breath takes to fade after the last move up
const VIGNETTE = 0.8;         // how dark the edges are
// presence
const LEAVE_AFTER = 6;        // seconds without anyone before it goes to rest
const RESET_AFTER = 40;       // seconds at rest before it starts fresh for the next visitor
const MOUSE_PRESENT = 8;      // without the camera: seconds a still mouse still counts as someone
const REST_LEVEL = 0.35;      // brightness at rest

// ── state ──
let U = 1, W0 = 0, H0 = 0, CS = 7;
let showFps = false;
let people = [], lastMouse = -1e9, lastSeen = -1e9, lastPX = null, lastPY = null;
let awake = 0, clock = 0, restT = 0, lastT = 0, spawnT = 0;
let energy = 0, breath = 0, px = 0, py = 0;
let vid = null, vidOK = true, htW = 0, htH = 0, vC, vctx, hBuf, hLo = 0.3, hHi = 0.7, frameN = 0;
let mushrooms = [], spores = [];

const ease = (q) => { q = Math.min(1, Math.max(0, q)); return q * q * (3 - 2 * q); };
const grey = (v, a = 1) => { const g = Math.round(Math.min(1, Math.max(0, v)) * 255); return `rgba(${g},${g},${g},${a})`; };

function setup() {
  createPosterCanvas();
  pixelDensity(Math.min(2, displayDensity()));
  frameRate(60);
  startVideo();
  build();
}

function startVideo() {
  vid = document.createElement('video');
  vid.src = encodeURI(VIDEO);
  vid.muted = true; vid.loop = true; vid.playsInline = true;
  vid.setAttribute('playsinline', '');
  vid.play().catch(() => {});
}

function build() {
  W0 = width; H0 = height;
  U = height / 1200;
  CS = HT_CELL * U;
  htW = Math.ceil(width / CS) + 1;
  htH = Math.ceil(height / CS) + 1;
  vC = document.createElement('canvas'); vC.width = htW; vC.height = htH;
  vctx = vC.getContext('2d', { willReadFrequently: true });
  hBuf = new Float32Array(htW * htH);
  noiseGround();
  restart();
}

function restart() {
  restT = 0;
  mushrooms = []; spores = [];
}

function keyPressed() {
  if (key === 'r' || key === 'R') restart();
  if (key === 's' || key === 'S') saveCanvas('mushroom-ground', 'png');
  if (key === 'f' || key === 'F') showFps = !showFps;
}

function mouseMoved() {
  lastMouse = millis() * 0.001;
  if (vid && vid.paused) vid.play().catch(() => {});   // some browsers only play after a gesture
}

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
  return tracked || millis() * 0.001 - lastMouse < MOUSE_PRESENT;
}

// ─────────────────────────────────────────────
// GROUND — the video as a height map
// ─────────────────────────────────────────────

// without the video: a soft, slowly moving noise ground
function noiseGround() {
  for (let y = 0; y < htH; y++) {
    for (let x = 0; x < htW; x++) hBuf[y * htW + x] = noise(x * 0.04, y * 0.04, clock * 0.05);
  }
  stretch(hBuf);
}

function readVideo() {
  if (!vid || !vidOK || vid.readyState < 2 || !vid.videoWidth) {
    if (frameN % 3 === 0) noiseGround();
    return;
  }
  const vw = vid.videoWidth, vh = vid.videoHeight, k = Math.max(htW / vw, htH / vh);
  vctx.drawImage(vid, (htW - vw * k) / 2, (htH - vh * k) / 2, vw * k, vh * k);
  let d;
  try { d = vctx.getImageData(0, 0, htW, htH).data; }
  catch (e) { vidOK = false; console.warn('Team 8: the video cannot be read here (open the poster through a local server)'); return; }
  for (let i = 0, o = 0; i < hBuf.length; i++, o += 4) hBuf[i] = (d[o] + d[o + 1] + d[o + 2]) / 765;
  stretch(hBuf);
}

// stretch the heights to 0..1 (the range follows slowly, so it does not flicker)
function stretch(buf) {
  let lo = 1, hi = 0;
  for (let i = 0; i < buf.length; i++) { const v = buf[i]; if (v < lo) lo = v; if (v > hi) hi = v; }
  hLo += (lo - hLo) * 0.05; hHi += (hi - hHi) * 0.05;
  const span = Math.max(0.05, hHi - hLo);
  for (let i = 0; i < buf.length; i++) buf[i] = Math.min(1, Math.max(0, (buf[i] - hLo) / span));
}

const hAt = (gx, gy) => hBuf[Math.min(htH - 1, Math.max(0, gy)) * htW + Math.min(htW - 1, Math.max(0, gx))];

// where a ground point is on screen: high places shift more with you
function groundX(gx, h) { return gx * CS + (h - 0.5) * px * HT_DEPTH * U; }
function groundY(gy, h) { return gy * CS + (h - 0.5) * py * HT_DEPTH * U * 0.5; }

function drawGround(ctx, b) {
  const relief = HT_RELIEF * (1 + 0.35 * b);            // the folds deepen on the in-breath
  const dot = CS * HT_DOT * (1 + 0.08 * b);
  const LX = -0.6, LY = -0.8;                            // light from the upper left
  const paths = [new Path2D(), new Path2D(), new Path2D()];
  for (let y = 0; y < htH; y++) {
    const ym = y > 0 ? y - 1 : y, yp = y < htH - 1 ? y + 1 : y;
    for (let x = 0; x < htW; x++) {
      const i = y * htW + x, h = hBuf[i];
      const gx = hBuf[i + (x < htW - 1 ? 1 : 0)] - hBuf[i - (x > 0 ? 1 : 0)];
      const gy = hBuf[yp * htW + x] - hBuf[ym * htW + x];
      let v = 0.2 + HT_HEIGHT * h + relief * -(gx * LX + gy * LY) * 0.5;
      if (v <= 0.02) continue;
      if (v > 1) v = 1;
      const r = dot * Math.sqrt(v);
      if (r < 0.3 * U) continue;
      const X = groundX(x, h), Y = groundY(y, h);
      const P = paths[v < 0.4 ? 0 : v < 0.75 ? 1 : 2];
      P.moveTo(X + r, Y);
      P.arc(X, Y, r, 0, TWO_PI);
    }
  }
  ctx.fillStyle = grey(0.42); ctx.fill(paths[0]);
  ctx.fillStyle = grey(0.68); ctx.fill(paths[1]);
  ctx.fillStyle = grey(0.92); ctx.fill(paths[2]);
}

// ─────────────────────────────────────────────
// MUSHROOMS — sprouting on the high places of the ground
// ─────────────────────────────────────────────

// look for the highest peak of the ground that has no mushroom yet
function sprout() {
  const live = mushrooms.filter((m) => !m.dying).length;
  if (live >= MUSHROOMS) return;
  let best = null, bh = PEAK;
  const R = 3, edge = 6;
  for (let y = edge; y < htH - edge; y += 2) {
    for (let x = edge; x < htW - edge; x += 2) {
      const h = hAt(x, y);
      if (h <= bh) continue;
      if (h < hAt(x - R, y) || h < hAt(x + R, y) || h < hAt(x, y - R) || h < hAt(x, y + R)) continue;
      const sx = x * CS, sy = y * CS;
      if (mushrooms.some((m) => Math.hypot(m.gx * CS - sx, m.gy * CS - sy) < MIN_GAP * U)) continue;
      bh = h; best = { x, y };
    }
  }
  if (!best) return;
  mushrooms.push({
    gx: best.x, gy: best.y, born: clock, g: 0, dying: false,
    size: random(SIZE_MIN, SIZE_MAX), tilt: random(-0.25, 0.25), ph: random(TWO_PI),
    open: 0, gills: floor(random(7, 12)),
  });
}

function updateMushrooms(dt) {
  for (let i = mushrooms.length - 1; i >= 0; i--) {
    const m = mushrooms[i];
    if (!m.dying && hAt(m.gx, m.gy) < WITHER) m.dying = true;   // the ground sank away
    m.g = Math.min(1, Math.max(0, m.g + (m.dying ? -dt / (GROW_TIME * 0.6) : dt / GROW_TIME)));
    if (m.dying && m.g <= 0) { mushrooms.splice(i, 1); continue; }
    // a person near it: it opens up
    const h = hAt(m.gx, m.gy), mx = groundX(m.gx, h), my = groundY(m.gy, h);
    let near = 0;
    for (const p of people) near = Math.max(near, 1 - Math.hypot(p.x - mx, p.y - my) / (OPEN_R * U));
    m.open += (Math.max(0, near) * awake - m.open) * 0.04;
  }
}

// the dotted threads under the ground, linking each mushroom to its nearest neighbour
function drawMycelium(ctx, level) {
  if (!MYCELIUM || mushrooms.length < 2) return;
  const P = new Path2D(), L = new Path2D();
  const done = new Set();
  for (const m of mushrooms) {
    let best = null, bd = 1e9;
    for (const o of mushrooms) {
      if (o === m) continue;
      const d = (o.gx - m.gx) ** 2 + (o.gy - m.gy) ** 2;
      if (d < bd) { bd = d; best = o; }
    }
    const key = m.born < best.born ? m.born + '-' + best.born : best.born + '-' + m.born;
    if (done.has(key)) continue;
    done.add(key);
    const g = Math.min(m.g, best.g);
    if (g <= 0.05) continue;
    const ha = hAt(m.gx, m.gy), hb = hAt(best.gx, best.gy);
    const ax = groundX(m.gx, ha), ay = groundY(m.gy, ha), bx = groundX(best.gx, hb), by = groundY(best.gy, hb);
    const cx = (ax + bx) / 2, cy = (ay + by) / 2 + Math.hypot(bx - ax, by - ay) * 0.18;   // sags into the ground
    const n = Math.max(4, Math.floor(Math.hypot(bx - ax, by - ay) / (CS * 0.9)));
    const run = (clock * 0.25 + m.ph) % 1;                // a light running along it
    for (let k = 0; k <= n * g; k++) {
      const t = k / n, u = 1 - t;
      const x = u * u * ax + 2 * u * t * cx + t * t * bx, y = u * u * ay + 2 * u * t * cy + t * t * by;
      const lit = Math.max(0, 1 - Math.abs(t - run) * 12);
      const r = (0.8 + 1.6 * lit) * U;
      const Q = lit > 0.3 ? L : P;
      Q.moveTo(x + r, y);
      Q.arc(x, y, r, 0, TWO_PI);
    }
  }
  ctx.fillStyle = grey(0.55, level); ctx.fill(P);
  ctx.fillStyle = grey(1, level); ctx.fill(L);
}

function drawMushroom(ctx, m, b, dt) {
  const h = hAt(m.gx, m.gy);
  const X = groundX(m.gx, h), Y = groundY(m.gy, h);
  const g = ease(m.g);
  const S = m.size * U * g * (1 + BREATH_AMT * b);      // swells with the breath
  if (S < 2 * U) return;
  const stemH = S * (1.05 - 0.25 * m.open);
  const capW = S * (0.5 + 0.18 * m.open);                // half width; opens toward a person
  const capH = S * (0.42 - 0.2 * m.open);                // and flattens
  const tx = X + m.tilt * stemH, ty = Y - stemH;
  const step = CS * 0.85;

  // cut out its shape from the ground, so it stands in front
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.ellipse(tx, ty, capW * 1.05, capH * 1.08, 0, Math.PI, TWO_PI);
  ctx.ellipse(tx, ty, capW * 1.05, capH * 0.28, 0, 0, Math.PI);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(X - S * 0.1, Y); ctx.lineTo(tx - S * 0.08, ty); ctx.lineTo(tx + S * 0.08, ty); ctx.lineTo(X + S * 0.1, Y);
  ctx.fill();

  const lit = new Path2D(), mid = new Path2D(), dim = new Path2D();
  const put = (x, y, r, v) => {
    const P = v > 0.7 ? lit : v > 0.4 ? mid : dim;
    P.moveTo(x + r, y);
    P.arc(x, y, r, 0, TWO_PI);
  };
  // stem: a column of dots, two wide, lit on the left
  const n = Math.max(2, Math.floor(stemH / step));
  for (let k = 0; k <= n; k++) {
    const t = k / n, x = lerp(X, tx, t), y = lerp(Y, ty, t);
    const w = S * (0.07 - 0.02 * t);
    put(x - w * 0.5, y, (1.6 - 0.4 * t) * U, 0.8);
    put(x + w * 0.5, y, (1.3 - 0.4 * t) * U, 0.45);
  }
  // gills: fine dotted lines from the top of the stem to the rim, under the cap
  for (let k = 0; k < m.gills; k++) {
    const a = (k + 0.5) / m.gills;
    const ex = tx + (a * 2 - 1) * capW, ey = ty + capH * 0.22 * Math.sin(a * Math.PI);
    const gn = Math.max(2, Math.floor(Math.hypot(ex - tx, ey - ty) / (step * 0.7)));
    for (let q = 1; q <= gn; q++) {
      const t = q / gn;
      put(lerp(tx, ex, t), lerp(ty + capH * 0.05, ey, t), 0.7 * U, 0.35);
    }
  }
  // cap: a dome of dotted rings, lit from the upper left
  const rings = Math.max(2, Math.floor(capH / step) + 1);
  for (let k = 1; k <= rings; k++) {
    const f = k / rings, ax = capW * f, ay = capH * f;
    const arcLen = Math.PI * Math.sqrt((ax * ax + ay * ay) / 2);
    const cnt = Math.max(3, Math.floor(arcLen / step));
    for (let q = 0; q <= cnt; q++) {
      const th = Math.PI + (q / cnt) * Math.PI;
      const x = tx + Math.cos(th) * ax, y = ty + Math.sin(th) * ay;
      const v = 0.3 + 0.6 * (0.5 + 0.5 * Math.cos(th - 3.93)) + 0.15 * (1 - f);
      put(x, y, CS * HT_DOT * Math.sqrt(Math.min(1, v)) * (0.75 + 0.25 * f), v);
    }
  }
  ctx.fillStyle = grey(0.4); ctx.fill(dim);
  ctx.fillStyle = grey(0.7); ctx.fill(mid);
  ctx.fillStyle = grey(0.97); ctx.fill(lit);

  // spores: open mushrooms drop them, more on the in-breath
  const rate = (m.open * 40 + Math.max(0, b) * 8) * g * dt * awake;
  for (let k = 0; k < rate || Math.random() < rate - k; k++) {
    if (spores.length >= SPORES) break;
    const a = Math.random();
    spores.push({
      x: tx + (a * 2 - 1) * capW, y: ty + capH * 0.2 * Math.sin(a * Math.PI),
      vx: random(-6, 6) * U, vy: random(8, 22) * U, life: 1, ph: random(TWO_PI),
    });
  }
}

function drawSpores(ctx, dt, level) {
  const P = new Path2D();
  for (let i = spores.length - 1; i >= 0; i--) {
    const s = spores[i];
    s.life -= dt * 0.22;
    if (s.life <= 0) { spores[i] = spores[spores.length - 1]; spores.pop(); continue; }
    s.x += (s.vx + Math.sin(clock * 1.5 + s.ph) * 8 * U) * dt;
    s.y += s.vy * dt;
    const r = 0.9 * U * Math.sqrt(s.life);
    P.moveTo(s.x + r, s.y);
    P.arc(s.x, s.y, r, 0, TWO_PI);
  }
  ctx.fillStyle = grey(0.95, 0.85 * level); ctx.fill(P);
}

// ─────────────────────────────────────────────

function draw() {
  if (width !== W0 || height !== H0) build();
  const now = millis() * 0.001;
  const dt = Math.min(0.05, Math.max(0, now - lastT));
  lastT = now;
  frameN++;

  // someone in the room? wake up; nobody for a while: slow down to a still rest
  if (updatePeople()) lastSeen = now;
  const there = now - lastSeen < LEAVE_AFTER;
  if (there && awake < 0.05 && restT > RESET_AFTER) restart();
  awake += ((there ? 1 : 0) - awake) * (there ? 0.03 : 0.012);
  restT = there ? 0 : restT + dt;
  const run = dt * awake;
  clock += run;

  // breath: always a little while someone is there, deeper when moving up
  let up = 0, sumX = 0, sumY = 0;
  for (const p of people) { up = Math.max(up, -p.vy); sumX += p.x; sumY += p.y; }
  const push = constrain(up / (UP_SPEED * U), 0, 1) * awake;
  if (push > energy) energy += (push - energy) * 0.08;
  else energy *= Math.exp(-dt / BREATH_HOLD);
  breath += run * BREATH_RATE * TWO_PI * (0.6 + 0.4 * energy);
  const b = Math.sin(breath) * (BREATH_CALM + (1 - BREATH_CALM) * energy) * awake;

  // parallax from where people are
  const n = Math.max(1, people.length);
  px += ((constrain((sumX / n / width) * 2 - 1, -1, 1)) * awake - px) * 0.04;
  py += ((constrain((sumY / n / height) * 2 - 1, -1, 1)) * awake - py) * 0.04;

  // the video runs while someone is there
  if (vid && vidOK) {
    if (awake > 0.05) {
      if (vid.paused) vid.play().catch(() => {});
      vid.playbackRate = Math.max(0.1, HT_SPEED * awake * (0.8 + 0.4 * energy));
    } else if (!vid.paused) vid.pause();
  }
  readVideo();

  // mushrooms sprout on the peaks while someone is there
  spawnT += run;
  if (spawnT > SPAWN_EVERY && awake > 0.3) { spawnT = 0; sprout(); }
  updateMushrooms(run);

  const ctx = drawingContext;
  const level = lerp(REST_LEVEL, 1, awake);
  ctx.save();
  ctx.setTransform(pixelDensity(), 0, 0, pixelDensity(), 0, 0);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, width, height);
  ctx.globalAlpha = level;
  drawGround(ctx, b);
  drawMycelium(ctx, 1);
  mushrooms.sort((a, c) => a.gy - c.gy);                 // the ones further down stand in front
  for (const m of mushrooms) drawMushroom(ctx, m, b, run);
  drawSpores(ctx, run, 1);
  ctx.globalAlpha = 1;
  const vr = height * (0.62 + 0.04 * b);
  const vig = ctx.createRadialGradient(width / 2, height / 2, vr * 0.35, width / 2, height / 2, vr);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, `rgba(0,0,0,${VIGNETTE})`);
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();

  if (showFps) {
    ctx.fillStyle = '#f00';
    ctx.font = `${12 * U + 4}px monospace`;
    ctx.fillText(`${frameRate().toFixed(0)} fps  awake ${awake.toFixed(2)}  breath ${energy.toFixed(2)}  mushrooms ${mushrooms.length}  spores ${spores.length}`, 10, height - 10);
  }
}
