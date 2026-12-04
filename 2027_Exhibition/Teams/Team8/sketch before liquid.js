// MUSHROOM GROUND — Team 8
// The video "depth of field effect.mp4" is read as a height map: its light and
// dark become hills and folds of a soft ground, lit from the upper left and
// drawn as a smooth, softly shaded relief (one small image, scaled up, so it
// runs light).
// Out of this ground grow mushrooms, kept abstract: a smooth tapering stem,
// a softly lit dome for the cap and fine lines for the gills underneath. They
// sprout where the ground in the video rises highest and wither when it sinks
// again, so they come and go with the video. They stand nearer than the ground
// and shift more when you walk sideways. Under the ground a thin mycelium
// links each mushroom to its neighbour, with a light running along it.
// Mushrooms near a person open up and drop spores, and everything breathes.
// (The halftone version is saved as "sketch before smooth.js".)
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
// the ground
const GROUND_CELL = 4;        // size of one ground pixel (px); smaller = finer, slower
const RELIEF = 7;             // how strongly the folds are lit
const HEIGHT_LIGHT = 0.4;     // how much high places are brighter
const GROUND_DEPTH = 14;      // how far the ground shifts with parallax (px)
const MUSH_DEPTH = 30;        // how far the mushroom caps shift (they are nearer)
const VIDEO_SPEED = 0.6;      // video speed while someone is there
const VIDEO_EASE = 0.35;      // how softly the ground follows the video (smaller = smoother)
// mushrooms
const MUSHROOMS = 9;          // at most this many at once
const SPAWN_EVERY = 0.7;      // seconds between looking for a new place to sprout
const PEAK = 0.72;            // how high the ground must be for a mushroom (0..1)
const WITHER = 0.45;          // below this height a mushroom withers
const MIN_GAP = 80;           // smallest distance between two mushrooms (px)
const SIZE_MIN = 55, SIZE_MAX = 130; // cap width (px)
const GROW_TIME = 4;          // seconds to grow up
const OPEN_R = 170;           // how near a person must be to make a mushroom open (px)
const SPORES = 350;           // most spores in the air at once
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
let U = 1, W0 = 0, H0 = 0, CS = 4;
let showFps = false;
let people = [], lastMouse = -1e9, lastSeen = -1e9, lastPX = null, lastPY = null;
let awake = 0, clock = 0, restT = 0, lastT = 0, spawnT = 0;
let energy = 0, breath = 0, px = 0, py = 0;
let vid = null, vidOK = true, htW = 0, htH = 0, vC, vctx, hBuf, tmpBuf, hLo = 0.3, hHi = 0.7, frameN = 0;
let gC, gctx, gImg, lastVidT = -1;
let mushrooms = [], spores = [];

const ease = (q) => { q = Math.min(1, Math.max(0, q)); return q * q * (3 - 2 * q); };
const grey = (v, a = 1) => { const g = Math.round(Math.min(1, Math.max(0, v)) * 255); return `rgba(${g},${g},${g},${a})`; };

function setup() {
  createPosterCanvas();
  pixelDensity(Math.min(1.5, displayDensity()));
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
  CS = GROUND_CELL * U;
  htW = Math.ceil(width / CS) + 1;
  htH = Math.ceil(height / CS) + 1;
  vC = document.createElement('canvas'); vC.width = htW; vC.height = htH;
  vctx = vC.getContext('2d', { willReadFrequently: true });
  hBuf = new Float32Array(htW * htH);
  tmpBuf = new Float32Array(htW * htH);
  gC = document.createElement('canvas'); gC.width = htW; gC.height = htH;
  gctx = gC.getContext('2d');
  gImg = gctx.createImageData(htW, htH);
  noiseGround(hBuf);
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
function noiseGround(buf) {
  for (let y = 0; y < htH; y++) {
    for (let x = 0; x < htW; x++) buf[y * htW + x] = noise(x * 0.025, y * 0.025, clock * 0.05);
  }
  stretch(buf);
}

// read a new video frame (only when there is one), and let the ground ease toward it
function readVideo() {
  let fresh = false;
  if (!vid || !vidOK || vid.readyState < 2 || !vid.videoWidth) {
    if (frameN % 6 === 0) { noiseGround(tmpBuf); fresh = true; }
  } else if (vid.currentTime !== lastVidT && frameN % 2 === 0) {
    lastVidT = vid.currentTime;
    const vw = vid.videoWidth, vh = vid.videoHeight, k = Math.max(htW / vw, htH / vh);
    vctx.drawImage(vid, (htW - vw * k) / 2, (htH - vh * k) / 2, vw * k, vh * k);
    let d;
    try { d = vctx.getImageData(0, 0, htW, htH).data; }
    catch (e) { vidOK = false; console.warn('Team 8: the video cannot be read here (open the poster through a local server)'); return; }
    for (let i = 0, o = 0; i < tmpBuf.length; i++, o += 4) tmpBuf[i] = (d[o] + d[o + 1] + d[o + 2]) / 765;
    stretch(tmpBuf);
    fresh = true;
  }
  const e = fresh ? VIDEO_EASE : VIDEO_EASE * 0.5;
  for (let i = 0; i < hBuf.length; i++) hBuf[i] += (tmpBuf[i] - hBuf[i]) * e;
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
const groundX = (gx) => gx * CS;
const groundY = (gy) => gy * CS;

// the ground: every pixel lit by its slope, written into a small image
function shadeGround(b) {
  const relief = RELIEF * (7 / GROUND_CELL) * (1 + 0.35 * b);   // the folds deepen on the in-breath
  const LX = -0.6, LY = -0.8;                                    // light from the upper left
  const d = gImg.data;
  for (let y = 0; y < htH; y++) {
    const ym = y > 0 ? y - 1 : y, yp = y < htH - 1 ? y + 1 : y;
    for (let x = 0; x < htW; x++) {
      const i = y * htW + x, h = hBuf[i];
      const gx = hBuf[i + (x < htW - 1 ? 1 : 0)] - hBuf[i - (x > 0 ? 1 : 0)];
      const gy = hBuf[yp * htW + x] - hBuf[ym * htW + x];
      let v = 0.1 + HEIGHT_LIGHT * h + relief * -(gx * LX + gy * LY) * 0.5;
      v = v < 0 ? 0 : v > 1 ? 1 : v;
      const g = 235 * v * v * (1.4 - 0.4 * v);            // soft toe in the shadows
      const o = i * 4;
      d[o] = d[o + 1] = d[o + 2] = g; d[o + 3] = 255;
    }
  }
  gctx.putImageData(gImg, 0, 0);
}

// ─────────────────────────────────────────────
// MUSHROOMS — sprouting on the high places of the ground
// ─────────────────────────────────────────────

// look for the highest peak of the ground that has no mushroom yet
function sprout() {
  const live = mushrooms.filter((m) => !m.dying).length;
  if (live >= MUSHROOMS) return;
  let best = null, bh = PEAK;
  const R = Math.max(2, Math.round((20 * U) / CS)), edge = Math.round((40 * U) / CS);
  for (let y = edge; y < htH - edge; y += 3) {
    for (let x = edge; x < htW - edge; x += 3) {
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
    const mx = groundX(m.gx), my = groundY(m.gy);
    let near = 0;
    for (const p of people) near = Math.max(near, 1 - Math.hypot(p.x - mx, p.y - my) / (OPEN_R * U));
    m.open += (Math.max(0, near) * awake - m.open) * 0.04;
  }
}

// thin threads under the ground, linking each mushroom to its nearest neighbour
function drawMycelium(ctx) {
  if (!MYCELIUM || mushrooms.length < 2) return;
  const done = new Set();
  ctx.lineCap = 'round';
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
    const g = ease(Math.min(m.g, best.g));
    if (g <= 0.05) continue;
    const ax = groundX(m.gx), ay = groundY(m.gy), bx = groundX(best.gx), by = groundY(best.gy);
    const len = Math.hypot(bx - ax, by - ay);
    const cx = (ax + bx) / 2, cy = (ay + by) / 2 + len * 0.18;    // sags into the ground
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo(cx, cy, bx, by);
    ctx.setLineDash([]);
    ctx.strokeStyle = grey(0.6, 0.35 * g); ctx.lineWidth = 1 * U; ctx.stroke();
    // a light running along it
    const L = len * 1.1;
    ctx.setLineDash([14 * U, L]);
    ctx.lineDashOffset = -((clock * 0.25 + m.ph) % 1) * (L + 14 * U);
    ctx.strokeStyle = grey(1, 0.8 * g); ctx.lineWidth = 2 * U; ctx.stroke();
  }
  ctx.setLineDash([]);
}

function drawMushroom(ctx, m, b, dt) {
  const X = groundX(m.gx), Y = groundY(m.gy);
  const g = ease(m.g);
  const S = m.size * U * g * (1 + BREATH_AMT * b);       // swells with the breath
  if (S < 2 * U) return;
  const stemH = S * (1.05 - 0.25 * m.open);
  const capW = S * (0.5 + 0.18 * m.open);                // half width; opens toward a person
  const capH = S * (0.42 - 0.2 * m.open);                // and flattens
  // the cap is nearer than the foot: it shifts more when you walk sideways
  const tx = X + m.tilt * stemH + px * MUSH_DEPTH * U * g, ty = Y - stemH + py * MUSH_DEPTH * U * 0.3 * g;

  // a soft shadow at its foot
  const sh = ctx.createRadialGradient(X, Y, 0, X, Y, S * 0.5);
  sh.addColorStop(0, 'rgba(0,0,0,0.55)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sh;
  ctx.beginPath(); ctx.ellipse(X, Y, S * 0.5, S * 0.16, 0, 0, TWO_PI); ctx.fill();

  // stem: a smooth tapering shape, lit on the left
  const w0 = S * 0.09, w1 = S * 0.065, mx = (X + tx) / 2 + m.tilt * S * 0.15, my = (Y + ty) / 2;
  const sg = ctx.createLinearGradient(mx - w0, 0, mx + w0, 0);
  sg.addColorStop(0, grey(0.85)); sg.addColorStop(0.6, grey(0.45)); sg.addColorStop(1, grey(0.18));
  ctx.beginPath();
  ctx.moveTo(X - w0, Y);
  ctx.quadraticCurveTo(mx - w0 * 0.8, my, tx - w1, ty);
  ctx.lineTo(tx + w1, ty);
  ctx.quadraticCurveTo(mx + w0 * 0.8, my, X + w0, Y);
  ctx.closePath();
  ctx.fillStyle = sg; ctx.fill();

  // underside with gills: a dark disc and fine lines from the stem to the rim
  ctx.beginPath(); ctx.ellipse(tx, ty, capW, capH * 0.28, 0, 0, TWO_PI);
  ctx.fillStyle = grey(0.1); ctx.fill();
  ctx.beginPath();
  for (let k = 0; k < m.gills * 2; k++) {
    const a = (k + 0.5) / (m.gills * 2);
    ctx.moveTo(tx, ty + capH * 0.04);
    ctx.lineTo(tx + (a * 2 - 1) * capW * 0.97, ty + capH * 0.24 * Math.sin(a * Math.PI));
  }
  ctx.strokeStyle = grey(0.55, 0.6); ctx.lineWidth = 0.6 * U; ctx.stroke();

  // cap: a softly lit dome, light from the upper left, a thin bright rim
  const cg = ctx.createRadialGradient(tx - capW * 0.35, ty - capH * 0.65, capW * 0.05, tx, ty, capW * 1.05);
  cg.addColorStop(0, grey(0.97)); cg.addColorStop(0.45, grey(0.6)); cg.addColorStop(0.85, grey(0.22)); cg.addColorStop(1, grey(0.12));
  ctx.beginPath();
  ctx.ellipse(tx, ty, capW, capH, 0, Math.PI, TWO_PI);
  ctx.ellipse(tx, ty, capW, capH * 0.12, 0, 0, Math.PI);
  ctx.fillStyle = cg; ctx.fill();
  ctx.beginPath(); ctx.ellipse(tx, ty, capW * 0.97, capH * 0.94, 0, Math.PI * 1.08, Math.PI * 1.55);
  ctx.strokeStyle = grey(1, 0.35); ctx.lineWidth = 1.2 * U; ctx.stroke();

  // spores: open mushrooms drop them, more on the in-breath
  const rate = (m.open * 30 + Math.max(0, b) * 6) * g * dt * awake;
  let k = Math.floor(rate) + (Math.random() < rate % 1 ? 1 : 0);
  while (k-- > 0 && spores.length < SPORES) {
    const a = Math.random();
    spores.push({
      x: tx + (a * 2 - 1) * capW, y: ty + capH * 0.2 * Math.sin(a * Math.PI),
      vx: random(-6, 6) * U, vy: random(8, 22) * U, life: 1, ph: random(TWO_PI),
    });
  }
}

function drawSpores(ctx, dt) {
  ctx.fillStyle = grey(0.95, 0.8);
  for (let i = spores.length - 1; i >= 0; i--) {
    const s = spores[i];
    s.life -= dt * 0.22;
    if (s.life <= 0) { spores[i] = spores[spores.length - 1]; spores.pop(); continue; }
    s.x += (s.vx + Math.sin(clock * 1.5 + s.ph) * 8 * U) * dt;
    s.y += s.vy * dt;
    const r = 1.8 * U * Math.sqrt(s.life);
    ctx.fillRect(s.x - r / 2, s.y - r / 2, r, r);
  }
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
      vid.playbackRate = Math.max(0.1, VIDEO_SPEED * awake * (0.8 + 0.4 * energy));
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
  // the ground and what grows on it shift together with you and swell with the breath
  shadeGround(b);
  const sc = 1.05 * (1 + 0.015 * b);                     // a little bigger, so the shifting never shows an edge
  ctx.translate(width / 2 + px * GROUND_DEPTH * U, height / 2 + py * GROUND_DEPTH * U * 0.5);
  ctx.scale(sc, sc);
  ctx.translate(-width / 2, -height / 2);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(gC, -CS / 2, -CS / 2, htW * CS, htH * CS);   // each ground pixel centred on its spot
  drawMycelium(ctx);
  mushrooms.sort((a, c) => a.gy - c.gy);                 // the ones further down stand in front
  for (const m of mushrooms) drawMushroom(ctx, m, b, run);
  drawSpores(ctx, run);
  ctx.setTransform(pixelDensity(), 0, 0, pixelDensity(), 0, 0);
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
