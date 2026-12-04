// INSIDE THE BODY — three layers, after the Team 7 pictures, with the roots of Team 1
//   Back:   the video "depth of field effect.mp4" read as a height map: its light
//           and dark become hills and folds of tissue (like "Flesh.jpg"), lit
//           from the upper left and printed as a halftone of round dots. High
//           places shift more with you than low ones, so the relief has depth.
//           Where the roots grow above, the dots light up beneath them, like
//           nerves shining through skin.
//   Middle: the 3D roots from Team 1, like nerves: thick strands that split into
//           feathery fringes, near ones bright, far ones dim. (Cells and blood
//           vessels from the earlier version can be switched back on.)
//   Front:  (off, SHOW_FAN) a fan of fine fibres streaming from one root and opening into a
//           ruffled, frilly edge, with a small branching lobe (" -23").
// Black and white and abstract. Everything breathes: the layers swell and sink,
// the relief rises and falls, the dots grow and shrink, and a soft light in the
// middle breathes with them while the edges stay dark.
// The fan and the roots are blurred by depth of field; the halftone stays crisp.
// (Earlier versions: "sketch before layers.js", "sketch before halftone.js".)
//
// Made for the RealSense above the room (poster.blobs); without the camera the
// mouse is one person.
//   nobody there      -> the poster rests: the video stops, only the dots dimly there
//   someone enters    -> the animation starts: the video runs, it begins to
//                        breathe, the roots and the fibres grow out
//   left / right      -> the layers and the relief shift against each other
//                        (parallax), the roots turn in 3D, and walking sideways
//                        makes the breath deeper and faster
//   up (closer)       -> the focus moves from the roots to the fibres in front,
//                        and the layers come closer
// Keys:  R = restart   S = save PNG   F = show fps

// ── settings ──
const LAYER_RES = 1.5;        // sharpness of the layers on sharp screens (1 = fastest, 2 = sharpest)
const LOOK = 'bw';            // 'flesh' (dark red, pink, pale pink) or 'bw' (black and white)
// roots (from Team 1), growing through the middle layer
const ROOT_X = 0.5, ROOT_Y = 0.28; // where the roots start (fraction of the poster)
const PRIMARIES = 8;          // main roots
const GROW_BUDGET = 30;       // fine-root growth steps per frame (thick roots always grow)
const MAX_SEGS = 24000;
const MAX_TIPS = 2000;
const ROOT_DEPTH = 230;       // how far roots reach toward / away from you
const ROOT_FOCAL = 900;       // lens for the roots' own 3D: smaller = stronger perspective
const ROOT_YAW = 0.5;         // how far the roots turn when people move left / right (radians)
const ROOT_PITCH = 0.1;       // tilt of the roots (looking slightly down)
const TURN_EPS = 0.0015;      // turn that makes the roots get drawn again
// depth
const PARALLAX_X = 60;        // how far the front and back layers shift against each other (px)
const PARALLAX_Y = 25;
const DOF = 14;               // depth of field: blur (px) per step away from the focus
const HT_BLUR = 0.5;          // softness of the halftone (px; keep small so the dots stay dots)
const FOCUS_FAR = 0.45;       // focus with people far away (0 = back, 0.5 = cells, 1 = front)
const FOCUS_NEAR = 0.95;      // focus with people close to the poster
const BACK_DIM = 0.8;         // brightness of the halftone in the back
// breath
const BREATH_RATE = 0.22;     // breaths per second while walking sideways (slower when calm)
const BREATH_AMT = 0.1;       // how much the layers swell with each breath
const BREATH_CALM = 0.5;      // how deep it breathes while nobody walks sideways (0..1)
const GLOW = 0.12;            // the warm glow in the middle, breathing with it
const VIGNETTE = 0.85;        // how dark the edges are
const BREATH_LAG = 0.8;       // the breath travels from the front to the back with this delay
const WALK_SPEED = 4;         // sideways speed (px per frame) that makes it breathe fully
// someone in the room
const LEAVE_AFTER = 6;        // seconds without anyone before it goes to rest
const RESET_AFTER = 40;       // seconds at rest before it starts fresh for the next visitor
const MOUSE_PRESENT = 8;      // without the camera: seconds a still mouse still counts as someone
const REST_LEVEL = 0.28;      // brightness at rest
// content
// the halftone background from the video
const VIDEO = 'depth of field effect.mp4';
const HT_CELL = 7;            // distance between the dots (px); smaller = finer, slower
const HT_DOT = 0.62;          // the biggest dot, as a part of that distance
const HT_RELIEF = 7;          // how strongly the folds are lit (the height map's slopes)
const HT_HEIGHT = 0.45;       // how much high places are brighter
const HT_DEPTH = 18;          // how far high dots shift against low ones with parallax (px)
const HT_SPEED = 0.6;         // video speed while someone is there
const ROOT_GLOW = 0.7;        // how much the dots light up under the roots
const SHOW_CELLS = false;     // the cells of the earlier version, in the middle layer
const SHOW_TUBES = false;     // the blood vessels of the earlier version
const SHOW_FAN = false;       // the fan of fibres in front (off: the roots are the only form)
const SHOW_HALFTONE = true;   // the video halftone behind the roots (off: only the roots on black)
const CELLS = 7;
const TUBES = 3;
const FIBRES = 150;
const BLOOD_CELLS = 26;       // blood cells flowing through each vessel in the middle
const BLOOD_SPEED = 0.025;    // how fast they flow (a pulse pushes them on every breath)
const GRAIN = 0.15;           // the fine tissue grain over everything (0 = none)

// ── state ──
let U = 1, W0 = 0, H0 = 0;
let showFps = false;
let people = [], lastMouse = -1e9, lastSeen = -1e9;
let awake = 0, clock = 0, wakeT = 0, restT = 0, lastT = 0;
let energy = 0, breath = 0, px = 0, py = 0, near = 0;
let LW = 0, LH = 0, K = 1;
let layers = [];
let vessels = [], fat = [], cells = [], tubes = [], fibres = [], lobe = null;
let bNow = 0;                 // the current breath, -1 .. 1, for the things that pulse
let fan = null;
let grainC = null;
// halftone: the video and the roots read into small grids, one value per dot
let vid = null, htW = 0, htH = 0, vC, vctx, rS, rsctx, hBuf, rootBuf, hLo = 0.3, hHi = 0.7, htFrame = 0;

// roots: segments in 3D and their projection, painted into their own canvas
const s_x0 = new Float32Array(MAX_SEGS), s_y0 = new Float32Array(MAX_SEGS), s_z0 = new Float32Array(MAX_SEGS);
const s_x1 = new Float32Array(MAX_SEGS), s_y1 = new Float32Array(MAX_SEGS), s_z1 = new Float32Array(MAX_SEGS);
const s_w = new Float32Array(MAX_SEGS);
const s_br = new Uint8Array(MAX_SEGS);
const p_x0 = new Float32Array(MAX_SEGS), p_y0 = new Float32Array(MAX_SEGS);
const p_x1 = new Float32Array(MAX_SEGS), p_y1 = new Float32Array(MAX_SEGS);
const p_w = new Float32Array(MAX_SEGS);
let segCount = 0, newFrom = 0, fullRedraw = true;
let tips = [], nextTipId = 1, occ, gcols = 0, grows = 0, OC = 3;
let rootsC, rctx, hx = 0, hy = 0;
let rYaw = 0, lastYaw = 99, rcY = 1, rsY = 0, rcP = 1, rsP = 0;
const RP = { x: 0, y: 0, s: 1, d: 0.5 };
const ROOT_LEVELS = 14, ROOT_COLS = [];

// colours: brightness 0..1 -> a colour of the chosen look
const LOOKS = {
  flesh: { paper: [14, 2, 5], stops: [[0, [26, 4, 8]], [0.35, [120, 28, 42]], [0.65, [205, 95, 110]], [1, [255, 215, 210]]] },
  bw: { paper: [3, 3, 4], stops: [[0, [4, 4, 5]], [0.45, [92, 92, 94]], [0.8, [190, 190, 192]], [1, [246, 246, 246]]] },
};
const PAL = LOOKS[LOOK] || LOOKS.flesh;
const PAPER = PAL.paper;
function toneRGB(v) {
  v = Math.min(1, Math.max(0, v));
  const st = PAL.stops;
  for (let i = 1; i < st.length; i++) {
    if (v <= st[i][0]) {
      const f = (v - st[i - 1][0]) / (st[i][0] - st[i - 1][0]);
      return st[i - 1][1].map((c, k) => Math.round(c + (st[i][1][k] - c) * f));
    }
  }
  return st[st.length - 1][1];
}
function tone(v, a = 1) {
  const c = toneRGB(v);
  return a >= 1 ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${a})`;
}

function setup() {
  createPosterCanvas();
  pixelDensity(Math.min(2, displayDensity()));
  frameRate(60);
  for (let i = 0; i < ROOT_LEVELS; i++) ROOT_COLS.push(tone(0.08 + (i / (ROOT_LEVELS - 1)) * 0.92));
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
  const res = Math.min(LAYER_RES, pixelDensity());
  LW = Math.round(width * res); LH = Math.round(height * res); K = LW / width;
  const canvas = () => {
    const c = document.createElement('canvas');
    c.width = LW; c.height = LH;
    return c;
  };
  layers = [0, 0.5, 1].map((z) => {
    const c = canvas();
    return { z, c, ctx: c.getContext('2d') };
  });
  rootsC = canvas();
  rctx = rootsC.getContext('2d');
  hx = width * ROOT_X; hy = height * ROOT_Y;
  OC = 3 * U;
  makeGrain();
  htW = Math.ceil(width / (HT_CELL * U)) + 1;
  htH = Math.ceil(height / (HT_CELL * U)) + 1;
  vC = document.createElement('canvas'); vC.width = htW; vC.height = htH;
  vctx = vC.getContext('2d', { willReadFrequently: true });
  rS = document.createElement('canvas'); rS.width = htW; rS.height = htH;
  rsctx = rS.getContext('2d', { willReadFrequently: true });
  hBuf = new Float32Array(htW * htH);
  rootBuf = new Float32Array(htW * htH);
  for (let y = 0; y < htH; y++) for (let x = 0; x < htW; x++) hBuf[y * htW + x] = noise(x * 0.05, y * 0.05);  // until the video runs
  restart();
}

// a fine, blotchy grain like tissue under a microscope, made once
function makeGrain() {
  const gw = Math.round(width / 2), gh = Math.round(height / 2);
  grainC = document.createElement('canvas');
  grainC.width = gw; grainC.height = gh;
  const g = grainC.getContext('2d'), img = g.createImageData(gw, gh), d = img.data;
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      const v = 128 + 70 * (noise(x * 0.03, y * 0.03) - 0.5) + 40 * (noise(x * 0.15, y * 0.15, 5) - 0.5) + (Math.random() - 0.5) * 50;
      const o = (y * gw + x) * 4;
      d[o] = d[o + 1] = d[o + 2] = v; d[o + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
}

// a tube shaded round: dark edges, light along the middle
function tubeShade(ctx, path, w, lo, hi, steps = 5) {
  for (let k = 0; k < steps; k++) {
    const f = k / (steps - 1);
    ctx.strokeStyle = tone(lerp(lo, hi, f * f));
    ctx.lineWidth = w * (1 - 0.85 * f);
    ctx.stroke(path);
  }
}

function restart() {
  noiseSeed(floor(random(1e5)));
  wakeT = 0; restT = 0;
  cells = []; for (let i = 0; i < CELLS; i++) cells.push(makeCell(i));
  tubes = []; for (let i = 0; i < TUBES; i++) tubes.push(makeTube());
  makeFan();
  startRoots();
}

function keyPressed() {
  if (key === 'r' || key === 'R') restart();
  if (key === 's' || key === 'S') saveCanvas('inside-the-flesh', 'png');
  if (key === 'f' || key === 'F') showFps = !showFps;
}

function mouseMoved() {
  lastMouse = millis() * 0.001;
  if (vid && vid.paused) vid.play().catch(() => {});   // some browsers only play after a gesture
}

const ease = (q) => { q = constrain(q, 0, 1); return q * q * (3 - 2 * q); };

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
  // someone is in the room: the camera sees a person, or (without camera) the mouse moved lately
  return tracked || millis() * 0.001 - lastMouse < MOUSE_PRESENT;
}

// ─────────────────────────────────────────────
// BACK — the video as a height map, printed as a halftone
// ─────────────────────────────────────────────

// the current video frame -> heights 0..1, one per dot (stretched to its own range)
function readVideo() {
  if (!vid || vid.readyState < 2 || !vid.videoWidth) return;
  const vw = vid.videoWidth, vh = vid.videoHeight, k = Math.max(htW / vw, htH / vh);
  vctx.drawImage(vid, (htW - vw * k) / 2, (htH - vh * k) / 2, vw * k, vh * k);
  let d;
  try { d = vctx.getImageData(0, 0, htW, htH).data; }
  catch (e) { vid = null; console.warn('Team 7: the video cannot be read here (open the poster through a local server)'); return; }
  let lo = 1, hi = 0;
  for (let i = 0, o = 0; i < hBuf.length; i++, o += 4) {
    const v = (d[o] + d[o + 1] + d[o + 2]) / 765;
    hBuf[i] = v;
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  hLo += (lo - hLo) * 0.05; hHi += (hi - hHi) * 0.05;     // slowly, so it does not flicker
  const span = Math.max(0.05, hHi - hLo);
  for (let i = 0; i < hBuf.length; i++) hBuf[i] = Math.min(1, Math.max(0, (hBuf[i] - hLo) / span));
}

// where the roots are, one value per dot (read every few frames)
function readRoots() {
  rsctx.clearRect(0, 0, htW, htH);
  rsctx.drawImage(rootsC, 0, 0, htW, htH);
  const d = rsctx.getImageData(0, 0, htW, htH).data;
  for (let i = 0, o = 0; i < rootBuf.length; i++, o += 4) {
    const v = Math.min(1, (d[o] / 255) * (d[o + 3] / 255) * 2.5);
    rootBuf[i] += (v - rootBuf[i]) * 0.5;
  }
}

function drawHalftone(ctx) {
  const cs = HT_CELL * U;
  const relief = HT_RELIEF * (1 + 0.35 * bNow);          // the folds deepen on the in-breath
  const dot = cs * HT_DOT * (1 + 0.1 * bNow);
  const sx = px * HT_DEPTH * U, sy = py * HT_DEPTH * U * 0.5;
  const LX = -0.6, LY = -0.8;                             // light from the upper left
  const paths = [new Path2D(), new Path2D(), new Path2D()];
  for (let y = 0; y < htH; y++) {
    const ym = y > 0 ? y - 1 : y, yp = y < htH - 1 ? y + 1 : y;
    for (let x = 0; x < htW; x++) {
      const i = y * htW + x, h = hBuf[i];
      const gx = hBuf[i + (x < htW - 1 ? 1 : 0)] - hBuf[i - (x > 0 ? 1 : 0)];
      const gy = hBuf[yp * htW + x] - hBuf[ym * htW + x];
      // a slope facing the light is bright, one turned away is dark
      let v = 0.22 + HT_HEIGHT * h + relief * -(gx * LX + gy * LY) * 0.5;
      v += ROOT_GLOW * rootBuf[i];
      if (v <= 0.02) continue;
      if (v > 1) v = 1;
      const r = dot * Math.sqrt(v);
      if (r < 0.3 * U) continue;
      const lift = h - 0.5;                               // high dots shift more
      const X = x * cs + lift * sx, Y = y * cs + lift * sy;
      const P = paths[v < 0.4 ? 0 : v < 0.75 ? 1 : 2];
      P.moveTo(X + r, Y);
      P.arc(X, Y, r, 0, TWO_PI);
    }
  }
  ctx.fillStyle = tone(0.5); ctx.fill(paths[0]);
  ctx.fillStyle = tone(0.75); ctx.fill(paths[1]);
  ctx.fillStyle = tone(0.97); ctx.fill(paths[2]);
}

// ─────────────────────────────────────────────
// MIDDLE — big cells packed with chloroplasts, tubes curving between them
// ─────────────────────────────────────────────

function makeCell(i) {
  const R = random(70, 140) * U;
  const plast = [];
  const na = random(TWO_PI), nd = random(0, 0.3) * R;
  const nuc = { x: Math.cos(na) * nd, y: Math.sin(na) * nd, r: random(0.24, 0.32) * R };
  for (let k = 0; k < 300 && plast.length < 40; k++) {
    const r = random(0.07, 0.14) * R, d = Math.sqrt(Math.random()) * (0.8 * R - r), a = random(TWO_PI);
    const x = Math.cos(a) * d, y = Math.sin(a) * d;
    if (Math.hypot(nuc.x - x, nuc.y - y) < nuc.r + r + 3 * U) continue;
    if (plast.every((q) => Math.hypot(q.x - x, q.y - y) > q.r + r + 1.5 * U)) plast.push({ x, y, r, ph: random(TWO_PI) });
  }
  return {
    x: width * 0.5 + random(-0.32, 0.32) * width,
    y: lerp(0.1, 0.92, i / (CELLS - 1)) * height + random(-40, 40) * U,
    R, plast, nuc, seed: random(100), ph: random(TWO_PI),
  };
}

function makeTube() {
  const y0 = random(0, height), y1 = random(0, height);
  return {
    p: [random(-0.2, 0.2) * width, y0, random(0.2, 0.8) * width, random(0, height),
      random(0.2, 0.8) * width, random(0, height), random(0.8, 1.2) * width, y1],
    ph: random(TWO_PI),
    blood: Array.from({ length: BLOOD_CELLS }, () => ({ t: Math.random(), lane: random(-0.6, 0.6), r: random(5, 7), tilt: random(0.45, 1) })),
  };
}

// a point on a cubic bezier
function bez(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
}

function drawCells(ctx, time, dt) {
  // blood vessels behind the cells: a round wall, a dark inside, blood cells
  // pushed through in pulses with every breath
  ctx.lineCap = 'round';
  const push = BLOOD_SPEED * (0.4 + 1.2 * Math.max(0, bNow)) * dt;
  for (const tb of SHOW_TUBES ? tubes : []) {
    const p = tb.p, s = 20 * U * Math.sin(time * 0.2 + tb.ph), pw = 1 + 0.12 * bNow;
    const x1 = p[2] + s, x2 = p[4] - s;
    const path = new Path2D();
    path.moveTo(p[0], p[1]);
    path.bezierCurveTo(x1, p[3], x2, p[5], p[6], p[7]);
    const w = 46 * U * pw;
    tubeShade(ctx, path, w, 0.25, 0.8, 4);
    ctx.strokeStyle = tone(0.1); ctx.lineWidth = w * 0.78; ctx.stroke(path);
    // blood cells: small discs with a dimple, tilted as they tumble
    const rim = new Path2D(), dimple = new Path2D();
    for (const c of tb.blood) {
      c.t = (c.t + push * (0.8 + 0.4 * Math.abs(c.lane))) % 1;
      const t = c.t, e = 0.001;
      const x = bez(p[0], x1, x2, p[6], t), y = bez(p[1], p[3], p[5], p[7], t);
      let tx = bez(p[0], x1, x2, p[6], t + e) - x, ty = bez(p[1], p[3], p[5], p[7], t + e) - y;
      const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
      const cx = x - ty * c.lane * w * 0.32, cy = y + tx * c.lane * w * 0.32;
      const r = c.r * U, tilt = c.tilt * (0.8 + 0.2 * Math.sin(time * 2 + c.lane * 9));
      const ang = Math.atan2(ty, tx) + HALF_PI;
      rim.moveTo(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r);
      rim.ellipse(cx, cy, r, r * tilt, ang, 0, TWO_PI);
      dimple.moveTo(cx + Math.cos(ang) * r * 0.45, cy + Math.sin(ang) * r * 0.45);
      dimple.ellipse(cx, cy, r * 0.45, r * 0.45 * tilt, ang, 0, TWO_PI);
    }
    ctx.fillStyle = tone(0.55); ctx.fill(rim);
    ctx.strokeStyle = tone(0.8); ctx.lineWidth = 0.8 * U; ctx.stroke(rim);
    ctx.fillStyle = tone(0.3); ctx.fill(dimple);
    // the glassy wall over them
    ctx.strokeStyle = tone(1, 0.1); ctx.lineWidth = w * 0.18; ctx.stroke(path);
  }

  for (const c of SHOW_CELLS ? cells : []) {
    const cx = c.x + 10 * U * Math.sin(time * 0.17 + c.ph), cy = c.y + 8 * U * Math.cos(time * 0.13 + c.ph);
    const swell = 1 + 0.06 * bNow, R = c.R * swell;
    // the membrane: a soft, slowly changing round shape
    const wall = new Path2D(), inner = new Path2D();
    for (let j = 0; j < 36; j++) {
      const a = (j / 36) * TWO_PI;
      const r = R * (0.92 + 0.16 * noise(Math.cos(a) + c.seed, Math.sin(a) + c.seed, time * 0.15));
      const ca = Math.cos(a), sa = Math.sin(a);
      wall.lineTo(cx + ca * r, cy + sa * r);
      inner.lineTo(cx + ca * (r - 6 * U), cy + sa * (r - 6 * U));
    }
    wall.closePath(); inner.closePath();
    // shaded like a soft, round body: light from the upper left, a lighter rim
    const gr = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.05, cx, cy, R * 1.08);
    gr.addColorStop(0, tone(0.5)); gr.addColorStop(0.55, tone(0.24)); gr.addColorStop(0.85, tone(0.12)); gr.addColorStop(1, tone(0.38));
    ctx.fillStyle = gr; ctx.fill(wall);
    ctx.strokeStyle = tone(0.8); ctx.lineWidth = 2.5 * U; ctx.stroke(wall);
    ctx.strokeStyle = tone(0.45, 0.6); ctx.lineWidth = 1 * U; ctx.stroke(inner);   // double membrane
    // a wet shine on the upper left
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.82, -2.6, -1.5);
    ctx.strokeStyle = tone(1, 0.5); ctx.lineWidth = 2.5 * U; ctx.stroke();

    const rot = time * 0.05 + c.ph, cr = Math.cos(rot), sr = Math.sin(rot);
    // the nucleus: dark, round, with a small bright nucleolus
    const nx = cx + (c.nuc.x * cr - c.nuc.y * sr) * swell, ny = cy + (c.nuc.x * sr + c.nuc.y * cr) * swell;
    const nr = c.nuc.r * swell * (1 + 0.04 * Math.sin(time * 0.6 + c.ph));
    const ng = ctx.createRadialGradient(nx - nr * 0.3, ny - nr * 0.35, nr * 0.1, nx, ny, nr);
    ng.addColorStop(0, tone(0.3)); ng.addColorStop(0.8, tone(0.08)); ng.addColorStop(1, tone(0.35));
    ctx.beginPath(); ctx.arc(nx, ny, nr, 0, TWO_PI);
    ctx.fillStyle = ng; ctx.fill();
    ctx.strokeStyle = tone(0.65); ctx.lineWidth = 1.5 * U; ctx.stroke();
    ctx.beginPath(); ctx.arc(nx + nr * 0.2, ny + nr * 0.1, nr * 0.22, 0, TWO_PI);
    ctx.fillStyle = tone(0.6); ctx.fill();

    // the organelles, slowly turning and pulsing, each with a small light on top
    const body = new Path2D(), shine = new Path2D();
    for (const q of c.plast) {
      const x = cx + (q.x * cr - q.y * sr) * swell, y = cy + (q.x * sr + q.y * cr) * swell;
      const r = q.r * (1 + 0.08 * Math.sin(time * 0.8 + q.ph)) * (1 + 0.08 * bNow);
      body.moveTo(x + r, y);
      body.arc(x, y, r, 0, TWO_PI);
      shine.moveTo(x - r * 0.3 + r * 0.28, y - r * 0.35);
      shine.arc(x - r * 0.3, y - r * 0.35, r * 0.28, 0, TWO_PI);
    }
    ctx.fillStyle = tone(0.3); ctx.fill(body);
    ctx.strokeStyle = tone(0.62); ctx.lineWidth = 1 * U; ctx.stroke(body);
    ctx.fillStyle = tone(0.9, 0.55); ctx.fill(shine);
  }
}

// ─────────────────────────────────────────────
// FRONT — a fan of fine fibres from one root to a ruffled, frilly edge
// ─────────────────────────────────────────────

function makeFan() {
  fan = {
    root: [-0.06 * width, 0.8 * height],
    centre: [0.58 * width, 0.42 * height],
    R: 0.33 * height,
    a0: -Math.PI * 0.95, a1: Math.PI * 0.15,     // from the left, over the top, to the right
    ph: random(TWO_PI),
  };
  fibres = [];
  for (let i = 0; i < FIBRES; i++) {
    fibres.push({
      u: (i + random(-0.4, 0.4)) / FIBRES,        // where along the edge it ends
      dy: random(-16, 16) * U,                    // spread at the root
      sw: random(TWO_PI), delay: Math.random(),   // its own sway and growing delay
    });
  }
  // a small round lobe with a branching tree inside, near the root
  const segs = [];
  const branch = (x, y, a, len, d) => {
    if (d === 0) return;
    const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
    segs.push(x, y, x2, y2);
    branch(x2, y2, a - random(0.3, 0.6), len * 0.72, d - 1);
    branch(x2, y2, a + random(0.3, 0.6), len * 0.72, d - 1);
  };
  const lx = 0.22 * width, ly = 0.92 * height, lr = 62 * U;
  branch(lx, ly + lr * 0.9, -HALF_PI, lr * 0.45, 6);
  lobe = { x: lx, y: ly, r: lr, segs };
}

// the ruffled edge: big lobes and fine frills, moving slowly
function edgeR(a, time) {
  return fan.R * (1 + 0.14 * Math.sin(7 * a + fan.ph + time * 0.25) + 0.05 * Math.sin(19 * a - time * 0.4));
}

function drawFan(ctx, time, grow) {
  if (grow <= 0) return;
  const [rx, ry] = fan.root, [fx, fy] = fan.centre;
  ctx.lineCap = 'round';
  // fibres: each a long curve through the narrow waist and out to the edge
  ctx.beginPath();
  for (const f of fibres) {
    const g = ease(grow * 1.4 - f.delay * 0.4);
    if (g <= 0) continue;
    const a = lerp(fan.a0, fan.a1, f.u), r = edgeR(a, time);
    const ex = fx + Math.cos(a) * r, ey = fy + Math.sin(a) * r;
    const sway = 18 * U * Math.sin(time * 0.5 + f.sw) + 10 * U * bNow;
    const x0 = rx, y0 = ry + f.dy;
    const x1 = lerp(rx, fx, 0.55) + sway, y1 = lerp(ry, fy, 0.55) + f.dy * 0.3;
    const x2 = fx + (ex - fx) * 0.45 - Math.sin(a) * sway, y2 = fy + (ey - fy) * 0.45 + Math.cos(a) * sway;
    const n = 18, end = Math.max(1, Math.round(n * g));
    ctx.moveTo(x0, y0);
    for (let k = 1; k <= end; k++) {
      const s = k / n, m = 1 - s;
      ctx.lineTo(m * m * m * x0 + 3 * m * m * s * x1 + 3 * m * s * s * x2 + s * s * s * ex,
        m * m * m * y0 + 3 * m * m * s * y1 + 3 * m * s * s * y2 + s * s * s * ey);
    }
  }
  ctx.strokeStyle = tone(0.85, 0.4);
  ctx.lineWidth = 0.9 * U;
  ctx.stroke();

  // the frilly edge, drawn out as the fibres arrive
  const edge = ease((grow - 0.55) / 0.45);
  if (edge > 0) {
    for (const [k, w, v] of [[1, 2.5, 1], [0.94, 1.4, 0.6]]) {
      ctx.beginPath();
      const steps = 220;
      for (let j = 0; j <= steps * edge; j++) {
        const a = lerp(fan.a0, fan.a1, j / steps);
        const r = edgeR(a, time) * k * (1 + 0.025 * Math.sin(80 * a + time)) * (1 + 0.03 * bNow);
        ctx.lineTo(fx + Math.cos(a) * r, fy + Math.sin(a) * r);
      }
      ctx.strokeStyle = tone(v); ctx.lineWidth = w * U; ctx.stroke();
    }
  }

  // the small branching lobe
  const lg = ease((grow - 0.2) / 0.6);
  if (lg > 0) {
    ctx.beginPath();
    ctx.arc(lobe.x, lobe.y, lobe.r * lg, 0, TWO_PI);
    ctx.fillStyle = tone(0.25); ctx.fill();
    ctx.strokeStyle = tone(0.85); ctx.lineWidth = 2 * U; ctx.stroke();
    ctx.beginPath();
    const n = Math.floor((lobe.segs.length / 4) * lg) * 4;
    for (let j = 0; j < n; j += 4) { ctx.moveTo(lobe.segs[j], lobe.segs[j + 1]); ctx.lineTo(lobe.segs[j + 2], lobe.segs[j + 3]); }
    ctx.strokeStyle = tone(0.7); ctx.lineWidth = 1.2 * U; ctx.stroke();
  }
}

// ─────────────────────────────────────────────
// ROOTS — the 3D roots from Team 1: thick ropes that split into ever finer,
// feathery fringes, growing out in all directions, also toward and away from
// you. Near roots are brighter and thicker, far ones dim and thin.
// They grow in the middle layer, between the cells.
// ─────────────────────────────────────────────

function startRoots() {
  segCount = 0; newFrom = 0; fullRedraw = true;
  tips = [];
  gcols = Math.ceil(width / OC); grows = Math.ceil(height / OC);
  occ = new Int32Array(gcols * grows * 3);   // three depth layers
  // main roots fan out downward and into depth, a few reach out sideways
  for (let k = 0; k < PRIMARIES; k++) {
    const a = lerp(0.12, 0.88, (k + random(0.2, 0.8)) / PRIMARIES) * PI;
    const el = random(-0.7, 0.7);
    tips.push(makeTip(hx + Math.cos(a) * 16 * U, hy + Math.sin(a) * 16 * U, Math.sin(el) * 16 * U, a, el, random(5.5, 8.5) * U, 0));
  }
  for (let k = 0; k < 4; k++) {
    const a = (k % 2 ? PI + 0.15 : -0.15) + random(-0.25, 0.25);
    const el = random(-0.9, 0.9);
    tips.push(makeTip(hx + Math.cos(a) * 16 * U, hy + Math.sin(a) * 16 * U, Math.sin(el) * 16 * U, a, el, random(2.2, 3.4) * U, 0));
  }
}

// a: heading in the poster plane, el: elevation toward (+) / away from (-) the viewer
function makeTip(x, y, z, a, el, w, parentId) {
  return {
    x, y, z, a, home: a, el, w, parentId,
    id: nextTipId++, steps: 0,
    life: w < 0.9 * U ? floor(random(6, 30)) : Infinity,
  };
}

function addSeg(x0, y0, z0, x1, y1, z1, w) {
  if (segCount >= MAX_SEGS) return -1;
  const s = segCount++;
  s_x0[s] = x0; s_y0[s] = y0; s_z0[s] = z0;
  s_x1[s] = x1; s_y1[s] = y1; s_z1[s] = z1;
  s_w[s] = w;
  s_br[s] = constrain(115 + 140 * Math.min(1, w / (3.5 * U)) + random(-14, 14), 0, 255);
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

// returns false when the tip stops
function growTip(tp) {
  const thick = tp.w > 2 * U;
  tp.a += (Math.random() - 0.5) * (thick ? 0.22 : 0.45);
  let d = tp.home - tp.a;
  tp.a += Math.atan2(Math.sin(d), Math.cos(d)) * 0.05;
  if (thick) {                       // thick roots slowly give in to gravity
    d = HALF_PI - tp.home;
    tp.home += Math.atan2(Math.sin(d), Math.cos(d)) * 0.003;
  }
  // depth: wander in and out, but stay inside the root ball
  const depth = ROOT_DEPTH * U;
  tp.el += (Math.random() - 0.5) * 0.25 - (tp.z / depth) * 0.06;
  tp.el = constrain(tp.el, -1.1, 1.1);

  const step = (thick ? 3 : 2.2) * U;
  const ce = Math.cos(tp.el);
  const nx = tp.x + Math.cos(tp.a) * step * ce;
  const ny = tp.y + Math.sin(tp.a) * step * ce;
  const nz = tp.z + Math.sin(tp.el) * step;
  if (nx < 1 || ny < 1 || nx >= width - 1 || ny >= height - 1 || Math.abs(nz) > depth * 1.3) return false;

  // fine roots never cross: they stop where another root already is (per depth layer)
  const layer = nz < -depth / 3 ? 0 : nz > depth / 3 ? 2 : 1;
  const gi = (layer * grows + ((ny / OC) | 0)) * gcols + ((nx / OC) | 0);
  const o = occ[gi];
  if (o && o !== tp.id && o !== tp.parentId && tp.w < 4.5 * U && tp.steps > 2) return false;

  const s = addSeg(tp.x, tp.y, tp.z, nx, ny, nz, tp.w);
  if (s < 0) return false;
  occ[gi] = tp.id;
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
    tips.push(makeTip(tp.x, tp.y, tp.z, ca, cel, cw, tp.id));
    if (tp.w > 2.5 * U) tp.w *= 0.95;
  }
  return true;
}

// the roots' own 3D view: turns with the people, around the root start
function rootCamera(yawT) {
  rYaw += (yawT - rYaw) * 0.05;
  rcY = Math.cos(rYaw); rsY = Math.sin(rYaw);
  rcP = Math.cos(ROOT_PITCH); rsP = Math.sin(ROOT_PITCH);
  if (Math.abs(rYaw - lastYaw) > TURN_EPS) { lastYaw = rYaw; fullRedraw = true; }
}

function rootProject(x, y, z) {
  x -= hx; y -= hy;
  const x1 = x * rcY + z * rsY;
  const z1 = -x * rsY + z * rcY;
  const y1 = y * rcP - z1 * rsP;
  const z2 = y * rsP + z1 * rcP;
  const f = ROOT_FOCAL * U;
  const s = f / Math.max(f - z2, f * 0.2);
  RP.x = hx + x1 * s; RP.y = hy + y1 * s; RP.s = s;
  RP.d = constrain(0.5 + z2 / (2 * ROOT_DEPTH * U), 0, 1);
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
  const run = dt * awake;               // time only moves while someone is there
  clock += run;
  wakeT += run;

  // it breathes while someone is there; walking sideways makes the breath deeper and faster
  let side = 0, sumX = 0, top = 1;
  for (const p of people) { side = Math.max(side, Math.abs(p.vx)); sumX += p.sx; top = Math.min(top, p.sy / height); }
  const target = constrain(side / (WALK_SPEED * U), 0, 1) * awake;
  energy += (target - energy) * (target > energy ? 0.05 : 0.01);
  breath += run * BREATH_RATE * TWO_PI * (0.55 + 0.45 * energy);
  const amp = (BREATH_CALM + (1 - BREATH_CALM) * energy) * awake;
  bNow = Math.sin(breath - 0.4) * amp;      // the middle layer's breath, for vessels and cells

  // where people are: parallax and focus
  const vx = constrain((sumX / Math.max(1, people.length) / width) * 2 - 1, -1, 1);
  px += (vx * awake - px) * 0.04;
  near += (constrain(1 - top, 0, 1) * awake - near) * 0.03;
  py = near * 2 - 1;
  const focus = SHOW_FAN ? lerp(FOCUS_FAR, FOCUS_NEAR, near) : 0.5;   // without the fan: the roots stay sharp

  // the three layers: what each shows, how bright, how far it has appeared
  const reveal = [1, ease((wakeT - 0.3) / 1.5), ease((wakeT - 1) / 2.5)];
  const bright = [BACK_DIM, 1, 1];
  const master = lerp(REST_LEVEL, 1, awake);

  // roots: turn with the people, grow while someone is there (they start a little
  // after the cells appear), and get painted into their own canvas
  rootCamera(-px * ROOT_YAW + 0.08 * Math.sin(clock * 0.06));
  if (awake > 0.05 && wakeT > 0.6) growRoots(awake);
  paintRoots();

  // the video runs while someone is there and stops at rest; read it and the roots
  if (vid) {
    if (awake > 0.05) {
      if (vid.paused) vid.play().catch(() => {});
      vid.playbackRate = Math.max(0.1, HT_SPEED * awake * (0.8 + 0.4 * energy));
    } else if (!vid.paused) vid.pause();
  }
  readVideo();
  if (htFrame++ % 3 === 0) readRoots();

  const out = drawingContext;
  out.save();
  out.setTransform(pixelDensity(), 0, 0, pixelDensity(), 0, 0);
  out.filter = 'none';
  out.globalAlpha = 1;
  out.fillStyle = `rgb(${PAPER.join(',')})`;
  out.fillRect(0, 0, width, height);
  for (let i = 0; i < 3; i++) {
    const L = layers[i], z = L.z, ctx = L.ctx;
    if (reveal[i] <= 0) continue;
    if ((i === 2 && !SHOW_FAN) || (i === 0 && !SHOW_HALFTONE)) continue;
    // depth: the back shifts with you, the front against you, and is a little bigger
    const ox = px * PARALLAX_X * U * (z - 0.5) * -2;
    const oy = py * PARALLAX_Y * U * (z - 0.5) * -2;
    const b = Math.sin(breath - (1 - z) * BREATH_LAG) * amp;   // the front breathes first
    const sc = (1 + (z - 0.5) * 0.12 + near * 0.1 * z) * (1 + BREATH_AMT * b * (0.4 + z));
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, LW, LH);
    ctx.setTransform(K, 0, 0, K, 0, 0);
    ctx.translate(width / 2 + ox, height / 2 + oy);
    ctx.scale(sc, sc);
    ctx.translate(-width / 2, -height / 2);
    if (i === 0) { if (SHOW_HALFTONE) drawHalftone(ctx); }
    else if (i === 1) {
      drawCells(ctx, clock, run);
      ctx.drawImage(rootsC, 0, 0, width, height);   // the roots, between the cells
    }
    else drawFan(ctx, clock, reveal[2]);

    // depth of field: the further from the focus, the softer
    const blur = (i === 0 ? HT_BLUR : DOF * Math.abs(z - focus)) * U;
    out.filter = blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : 'none';
    out.globalAlpha = bright[i] * master * (i === 2 ? 1 : reveal[i]);
    out.drawImage(L.c, 0, 0, width, height);
  }
  out.filter = 'none';

  // light through flesh: a warm glow in the middle and dark edges, both breathing
  const b = Math.sin(breath) * amp;
  const gc = toneRGB(0.7);
  const glow = out.createRadialGradient(width / 2, height * 0.45, 0, width / 2, height * 0.45, height * 0.55);
  glow.addColorStop(0, `rgba(${gc[0]},${gc[1]},${gc[2]},${GLOW * master * (0.7 + 0.3 * b)})`);
  glow.addColorStop(1, `rgba(${gc[0]},${gc[1]},${gc[2]},0)`);
  out.globalAlpha = 1;
  out.globalCompositeOperation = 'lighter';
  out.fillStyle = glow;
  out.fillRect(0, 0, width, height);
  out.globalCompositeOperation = 'source-over';
  const vr = height * (0.62 + 0.05 * b);     // the dark closes in on the out-breath
  const vig = out.createRadialGradient(width / 2, height / 2, vr * 0.35, width / 2, height / 2, vr);
  vig.addColorStop(0, `rgba(${PAPER.join(',')},0)`);
  vig.addColorStop(1, `rgba(${PAPER.join(',')},${VIGNETTE})`);
  out.fillStyle = vig;
  out.fillRect(0, 0, width, height);
  // the tissue grain, slightly breathing with the rest
  if (GRAIN > 0 && grainC) {
    const gs = 1 + 0.02 * b;
    out.globalCompositeOperation = 'soft-light';
    out.globalAlpha = GRAIN;
    out.drawImage(grainC, width / 2 * (1 - gs), height / 2 * (1 - gs), width * gs, height * gs);
    out.globalCompositeOperation = 'source-over';
    out.globalAlpha = 1;
  }
  out.restore();

  if (showFps) {
    const ctx = drawingContext;
    ctx.fillStyle = '#f00';
    ctx.font = `${12 * U + 4}px monospace`;
    ctx.fillText(`${frameRate().toFixed(0)} fps  awake ${awake.toFixed(2)}  breath ${energy.toFixed(2)}  focus ${focus.toFixed(2)}  roots ${segCount}`, 10, height - 10);
  }
}
