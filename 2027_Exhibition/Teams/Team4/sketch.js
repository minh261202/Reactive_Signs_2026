// LEARNING — black and white, in 3D
// A small neural network that really learns, drawn as living neurons
// (after images/ref-neurons.jpg: cell bodies with a fibrous halo, joined by
// long fibres, dust floating around them).
//
// What it learns: where a visitor will be in about half a second, from where
// they are now and how they move. Every frame it trains on what it just saw
// (backpropagation), so the longer people walk in front of it, the better it
// guesses. Its guess is shown as a small crosshair on the poster.
//
// What you see:
//   layers of neurons stacked from bottom (input) to top (output), in 3D
//   fibres between them: bright and thick = strong weight, beaded = negative
//   forward pass:  points of light run up the fibres, the neurons light up
//   backward pass: rings run back down (the error, propagated back), and the
//                  fibres thicken or thin as the weights change
//   bottom left:   the error, falling as it learns
// Evolving, left to right: the visitor's position across the poster is a front.
// Everything left of it turns into roots: the output neurons become the crown,
// every neuron hangs from one above it, and Team 2's mycelium roots grow from
// each neuron down to the next and further down (steered by the same hidden
// photo, images/mycelium-map.jpg: wandering, forking, fusing into loops, with
// feathery frost-like shoots at their thin ends). The network fibres fade. Everything right of it stays
// a network. Walk to the right and it evolves into roots, walk back to the left
// and it turns back into a network. (It keeps learning the whole time; light
// still runs up the roots.)
//
// Made for the RealSense looking down from above (every person is tracked):
//   walking around        -> what it learns from; moving makes it think faster
//   forward (up)          -> it comes closer
//   left -> right         -> it evolves from network into roots (and back when you return)
// Keys:  R = forget everything (new network)   S = save PNG   F = show fps

// ── settings ──
const LAYERS = [4, 7, 7, 2];  // neurons per layer: input (x, y, speed x, speed y) … output (guess x, y)
const LR = 0.03;              // learning rate
const STEPS = 4;              // training steps per frame
const AHEAD = 30;             // how far ahead it guesses (frames)
const CYCLE = 1.8;            // seconds for one forward + backward pass to be shown
const FIBERS = 3;             // fibres per connection
const FIB_SEG = 12;           // points along a fibre
const HALO = 100;             // fine fibres in each neuron's halo
const DENDRITES = 6;          // loose fibres running off from each neuron
const DUST = 500;             // floating dust
const LAYER_H = 400;          // half the height of the stack (px at 1200 px)
const RING_X = 165;           // how wide each layer spreads
const RING_Z = 120;           // how deep each layer spreads
const SPIN = 0.06;            // slow turning on its own (radians per second)
const YAW_MAX = 0.6;          // how far left/right turns it
const ZOOM_FAR = 0.85;        // size with people far (bottom)
const ZOOM_NEAR = 1.3;        // size with people close (top)
const FOCAL = 900;            // camera lens: smaller = stronger perspective
// evolving into roots and back
const FRONT_SOFT = 90;        // how soft the front between roots and network is (px)
const EVOLVE_EASE = 0.03;     // how slowly a neuron follows the front (lower = slower)
// Team 2 roots
const MYC_SEGS = 9000;        // root pieces in all: more = denser roots, slower
const MAP_STEER = 0.9;        // how strongly the roots follow the hidden photo
const FEATHER = 0.18;         // chance per step that a thin end grows a feather shoot

// ── state ──
let U = 1, W0 = 0, H0 = 0, t = 0, cyc = 0;
let showFps = false;
let people = [], activity = 0;
let near = 0, zoom = 1, yaw = 0, spin = 0, cY = 1, sY = 0, cP = 1, sP = 0;
const P = { x: 0, y: 0, s: 1, d: 0.5 };

// the network: weights (with bias) per layer, what is shown, and what it learned from
let Wt = [], Wshow = [];
let visA = [], visD = [];     // activations and errors of the shown pass
let K = 0, front = 0;          // how much is roots (0..1), and where the front is (px)
let hist = [], replay = [], err = 0.3, lossLog = [], guess = [0, 0];

// drawing: neurons, fibres, dendrites, halos, dust
let neurons = [];             // {l, i, x, y, z, halo: Float32Array, dend: [...], glow, flash}
let fibres = [];              // {l, i, j, j1, j2, ph}
let dust = [];

let mapImg, gmap, gcols = 0, grows = 0, GCELL = 5;
async function setup() {
  mapImg = await loadImage('images/mycelium-map.jpg');
  createPosterCanvas();
  pixelDensity(Math.min(2, displayDensity()));
  frameRate(60);
  build();
}

function build() {
  W0 = width; H0 = height;
  U = height / 1200;
  buildMap();
  makeNetwork();
  makeBodies();
}

function keyPressed() {
  if (key === 'r' || key === 'R') { makeNetwork(); makeBodies(); }
  if (key === 's' || key === 'S') saveCanvas('learning', 'png');
  if (key === 'f' || key === 'F') showFps = !showFps;
}

function randomDir() {
  const z = random(-1, 1), a = random(TWO_PI), q = Math.sqrt(1 - z * z);
  return [Math.cos(a) * q, Math.sin(a) * q, z];
}
const ease = (q) => { q = constrain(q, 0, 1); return q * q * (3 - 2 * q); };

// ─────────────────────────────────────────────
// THE NETWORK — plain backpropagation, tanh neurons
// ─────────────────────────────────────────────

function makeNetwork() {
  Wt = []; Wshow = [];
  for (let l = 0; l < LAYERS.length - 1; l++) {
    const nIn = LAYERS[l], nOut = LAYERS[l + 1], w = new Float32Array(nOut * (nIn + 1));
    const k = Math.sqrt(1 / nIn);
    for (let q = 0; q < w.length; q++) w[q] = random(-k, k) * 1.5;
    Wt.push(w); Wshow.push(Float32Array.from(w));
  }
  visA = LAYERS.map((n) => new Float32Array(n));
  visD = LAYERS.map((n) => new Float32Array(n));
  hist = []; replay = []; err = 0.3; lossLog = [];
}

// forward pass: activations of every layer
function forward(x, A) {
  A[0].set(x);
  for (let l = 0; l < Wt.length; l++) {
    const nIn = LAYERS[l], nOut = LAYERS[l + 1], w = Wt[l];
    for (let j = 0; j < nOut; j++) {
      let z = w[j * (nIn + 1) + nIn];   // bias
      for (let i = 0; i < nIn; i++) z += w[j * (nIn + 1) + i] * A[l][i];
      A[l + 1][j] = Math.tanh(z);
    }
  }
}

// backward pass: how much each neuron is to blame for the error
function backward(target, A, D) {
  const L = LAYERS.length - 1;
  let e = 0;
  for (let j = 0; j < LAYERS[L]; j++) {
    const d = A[L][j] - target[j];
    e += d * d;
    D[L][j] = d * (1 - A[L][j] * A[L][j]);
  }
  for (let l = L - 1; l > 0; l--) {
    const nIn = LAYERS[l], nOut = LAYERS[l + 1], w = Wt[l];
    for (let i = 0; i < nIn; i++) {
      let s = 0;
      for (let j = 0; j < nOut; j++) s += w[j * (nIn + 1) + i] * D[l + 1][j];
      D[l][i] = s * (1 - A[l][i] * A[l][i]);
    }
  }
  return e / LAYERS[L];
}

// one learning step: nudge every weight against its share of the error
const tA = LAYERS.map((n) => new Float32Array(n)), tD = LAYERS.map((n) => new Float32Array(n));
function trainStep(x, target) {
  forward(x, tA);
  const e = backward(target, tA, tD);
  for (let l = 0; l < Wt.length; l++) {
    const nIn = LAYERS[l], nOut = LAYERS[l + 1], w = Wt[l];
    for (let j = 0; j < nOut; j++) {
      const d = tD[l + 1][j] * LR;
      for (let i = 0; i < nIn; i++) w[j * (nIn + 1) + i] -= d * tA[l][i];
      w[j * (nIn + 1) + nIn] -= d;
    }
  }
  return e;
}

function encode(p) {
  return [
    (p.x / width) * 2 - 1, (p.y / height) * 2 - 1,
    constrain(p.vx / (6 * U), -1, 1), constrain(p.vy / (6 * U), -1, 1),
  ];
}

// learn from what just happened: where the visitor was AHEAD frames ago, and where they are now
function learn() {
  const p = people[0];
  if (!p) return;
  hist.push(encode(p));
  if (hist.length > AHEAD) {
    const x = hist.shift(), now = hist[hist.length - 1];
    replay.push([x, [now[0], now[1]]]);
    if (replay.length > 300) replay.splice((Math.random() * replay.length) | 0, 1);
  }
  if (!replay.length) return;
  let e = 0;
  for (let k = 0; k < STEPS; k++) e += trainStep(...replay[(Math.random() * replay.length) | 0]);
  err += (e / STEPS - err) * 0.02;
  if (frameCount % 15 === 0) { lossLog.push(err); if (lossLog.length > 120) lossLog.shift(); }
  // its guess for the visitor right now
  forward(hist[hist.length - 1], tA);
  guess[0] += (tA[LAYERS.length - 1][0] - guess[0]) * 0.2;
  guess[1] += (tA[LAYERS.length - 1][1] - guess[1]) * 0.2;
}

// the pass that is shown: forward with the newest moment, backward against what really happened
function showPass() {
  const s = replay.length ? replay[replay.length - 1] : [[0, 0, 0, 0], [0, 0]];
  forward(s[0], visA);
  backward(s[1], visA, visD);
}

// ─────────────────────────────────────────────
// BODIES — where the neurons sit, their halos, fibres and loose dendrites
// ─────────────────────────────────────────────

function makeBodies() {
  neurons = []; fibres = []; dust = [];
  const L = LAYERS.length;
  for (let l = 0; l < L; l++) {
    const n = LAYERS[l], y = lerp(LAYER_H, -LAYER_H, l / (L - 1)) * U, off = random(TWO_PI);
    for (let i = 0; i < n; i++) {
      const a = off + (i / n) * TWO_PI, r = n === 1 ? 0 : random(0.75, 1);
      const nx = Math.cos(a) * RING_X * U * r, nz = Math.sin(a) * RING_Z * U * r, ny = y + random(-25, 25) * U;
      // halo: many short curly fibres around the cell body
      const halo = new Float32Array(HALO * 5 * 3);
      for (let h = 0; h < HALO; h++) {
        let d = randomDir(), x = d[0] * 12 * U, yy = d[1] * 12 * U, z = d[2] * 12 * U;
        const len = random(8, 34) * U, side = randomDir();
        for (let k = 0; k < 5; k++) {
          halo[(h * 5 + k) * 3] = x; halo[(h * 5 + k) * 3 + 1] = yy; halo[(h * 5 + k) * 3 + 2] = z;
          d = [d[0] + side[0] * 0.35, d[1] + side[1] * 0.35, d[2] + side[2] * 0.35];
          const dl = Math.hypot(...d);
          x += (d[0] / dl) * len / 4; yy += (d[1] / dl) * len / 4; z += (d[2] / dl) * len / 4;
        }
      }
      // loose dendrites running off, wavy, beaded
      const dend = [];
      for (let k = 0; k < DENDRITES; k++) {
        let d = randomDir(), x = 0, yy = 0, z = 0;
        const pts = [], len = random(60, 260) * U, steps = 10;
        for (let s = 0; s <= steps; s++) {
          pts.push(x, yy, z);
          const w = randomDir();
          d = [d[0] + w[0] * 0.3, d[1] + w[1] * 0.3, d[2] + w[2] * 0.3];
          const dl = Math.hypot(...d);
          x += (d[0] / dl) * len / steps; yy += (d[1] / dl) * len / steps; z += (d[2] / dl) * len / steps;
        }
        dend.push(Float32Array.from(pts));
      }
      neurons.push({ l, i, x: nx, y: ny, z: nz, halo, dend, glow: 0, flash: 0, ph: random(TWO_PI) });
    }
  }
  for (const n of neurons) { n.nx = n.x; n.ny = n.y; n.nz = n.z; n.k = 0; }
  // roots: the output neurons sit at the crown, every neuron below hangs from one above
  const Lm = L - 1;
  for (let l = Lm; l >= 0; l--) {
    for (let i = 0; i < LAYERS[l]; i++) {
      const n = neuronOf(l, i);
      if (l === Lm) {
        n.parent = -1;
        n.rx = (i - (LAYERS[l] - 1) / 2) * 30 * U; n.ry = -LAYER_H * U * 0.95; n.rz = random(-20, 20) * U;
      } else {
        const pj = Math.min(LAYERS[l + 1] - 1, Math.floor(((i + 0.5) * LAYERS[l + 1]) / LAYERS[l]));
        const p = neuronOf(l + 1, pj), out = (i - (LAYERS[l] - 1) / 2) / LAYERS[l];
        n.parent = pj;
        n.rx = p.rx + (out * 150 + random(-35, 35)) * U;
        n.ry = p.ry + random(190, 250) * U;
        n.rz = p.rz + random(-80, 80) * U;
      }
      n.order = (Lm - l) / Lm;   // the crown changes first, the tips last
    }
  }
  // fibres: every neuron to every neuron of the next layer, a few strands each
  const jit = (s) => { const d = randomDir(), q = random(0.3, 1) * s; return [d[0] * q, d[1] * q, d[2] * q]; };
  for (let l = 0; l < L - 1; l++) {
    for (let i = 0; i < LAYERS[l]; i++) for (let j = 0; j < LAYERS[l + 1]; j++) {
      const tree = neuronOf(l, i).parent === j;   // this one becomes a root
      for (let f = 0; f < FIBERS; f++) fibres.push({ l, i, j, f, tree, j1: jit(55 * U), j2: jit(55 * U), ph: random(TWO_PI) });
    }
  }
  growMycelium();
  for (let k = 0; k < DUST; k++) {
    dust.push({ x: random(-1, 1) * 260 * U, y: random(-1, 1) * 620 * U, z: random(-1, 1) * 260 * U, big: Math.random() < 0.07, ph: random(TWO_PI) });
  }
}

const neuronOf = (l, i) => {
  let k = 0;
  for (let q = 0; q < l; q++) k += LAYERS[q];
  return neurons[k + i];
};

// ─────────────────────────────────────────────
// PEOPLE — everyone the camera sees, with how they move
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
// 3D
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

// ─────────────────────────────────────────────

function draw() {
  if (!gmap) return;
  if (width !== W0 || height !== H0) build();
  const now = millis() * 0.001;
  const dt = Math.min(0.05, Math.max(0, now - t));
  t = now;

  updatePeople();
  learn();

  // camera
  let top = 1, sumX = 0;
  for (const p of people) { top = Math.min(top, p.sy / height); sumX += p.sx; }
  near += (constrain(1 - top, 0, 1) - near) * 0.03;
  const k = ease(near);
  zoom = lerp(ZOOM_FAR, ZOOM_NEAR, k);
  spin += SPIN * dt;
  yaw += (spin + YAW_MAX * 0.3 * Math.sin(t * 0.05) - yaw) * 0.03;
  const pitch = 0.18 * Math.sin(t * 0.07) - 0.12 * k;
  cY = Math.cos(yaw); sY = Math.sin(yaw);
  cP = Math.cos(pitch); sP = Math.sin(pitch);

  // the shown pass: forward up, then backward down; faster while people move
  const before = cyc;
  cyc = (cyc + (dt / CYCLE) * (1 + activity * 1.5)) % 1;
  if (cyc < before) showPass();
  // the fibres follow the learned weights slowly, so you see them change
  for (let l = 0; l < Wt.length; l++) {
    const w = Wt[l], s = Wshow[l];
    for (let q = 0; q < w.length; q++) s[q] += (w[q] - s[q]) * 0.03;
  }

  // evolving left to right: the visitor is the front; left of it is roots, right of it network
  // stretched a little past the edges, so at the far left it is all network, at the far right all roots
  const fx = people.length ? sumX / people.length / width : 0;
  front += (lerp(-0.2, 1.2, fx) * width - front) * 0.05;
  K = 0;
  for (const n of neurons) {
    project(n.nx, n.ny, n.nz);                 // where it sits as a network, on screen
    const want = ease(0.5 + (front - P.x) / (2 * FRONT_SOFT * U));
    n.k += (want - n.k) * EVOLVE_EASE;
    K += n.k / neurons.length;
    const sw = Math.sin(t * 0.3 + n.ph) * 6 * U * n.k;   // roots sway a little
    n.x = lerp(n.nx, n.rx, n.k) + sw; n.y = lerp(n.ny, n.ry, n.k); n.z = lerp(n.nz, n.rz, n.k) - sw;
  }
  for (const n of neurons) {
    project(n.x, n.y, n.z);
    n.px = P.x; n.py = P.y; n.ps = P.s; n.pd = P.d;
    n.flash *= 0.94;
    n.glow += (Math.abs(visA[n.l][n.i]) - n.glow) * 0.05;
  }

  const ctx = drawingContext;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, width, height);
  drawDust(ctx);
  drawDendrites(ctx);
  drawMycelium(ctx);
  drawFibres(ctx);
  drawPulses(ctx);
  drawNeurons(ctx);
  drawGuess(ctx);
  drawLoss(ctx);

  if (showFps) {
    ctx.fillStyle = '#fff';
    ctx.font = `${12 * U + 4}px monospace`;
    ctx.fillText(`${frameRate().toFixed(0)} fps  roots ${(K * 100) | 0}%  error ${err.toFixed(4)}  samples ${replay.length}`, 10, height - 10);
  }
}

// ─────────────────────────────────────────────
// DRAWING
// ─────────────────────────────────────────────

function drawDust(ctx) {
  const small = new Path2D(), big = new Path2D();
  for (const d of dust) {
    d.y -= 0.08 * U;
    if (d.y < -620 * U) d.y = 620 * U;
    project(d.x + Math.sin(t * 0.2 + d.ph) * 6 * U, d.y, d.z);
    const r = (d.big ? 2.2 : 0.8) * U * P.s;
    const p = d.big ? big : small;
    p.moveTo(P.x + r, P.y);
    p.arc(P.x, P.y, r, 0, TWO_PI);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fill(small);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.shadowColor = 'rgba(255,255,255,0.8)';
  ctx.shadowBlur = 8 * U;
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fill(big);
  ctx.restore();
}

function drawDendrites(ctx) {
  const path = new Path2D(), beads = new Path2D();
  for (const n of neurons) {
    if (n.k > 0.97) continue;
    const shrink = 1 - n.k;   // loose dendrites draw in as it turns into roots
    for (let k = 0; k < n.dend.length; k++) {
      const d = n.dend[k], sw = Math.sin(t * 0.4 + n.ph + k) * 0.06;
      for (let s = 0; s < d.length / 3; s++) {
        const x = d[s * 3] * shrink, y = d[s * 3 + 1] * shrink, z = d[s * 3 + 2] * shrink;
        project(n.x + x + y * sw, n.y + y - x * sw, n.z + z);
        if (s === 0) path.moveTo(P.x, P.y); else path.lineTo(P.x, P.y);
        if (s % 3 === 2) { const r = 1.1 * U * P.s; beads.moveTo(P.x + r, P.y); beads.arc(P.x, P.y, r, 0, TWO_PI); }
      }
    }
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 0.7 * U * zoom;
  ctx.stroke(path);
  ctx.fillStyle = `rgba(255,255,255,${0.4 * (1 - K)})`;
  ctx.fill(beads);
}

// point at u along fibre fb (from its neuron in layer l to the one in l+1), projected into P
function fibrePoint(fb, a, b, u) {
  const w = (1 + 0.25 * Math.sin(t * 0.5 + fb.ph)) * lerp(1, 0.15, (a.k + b.k) * 0.5);
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  const p1x = a.x + dx * 0.3 + fb.j1[0] * w, p1y = a.y + dy * 0.3 + fb.j1[1] * w, p1z = a.z + dz * 0.3 + fb.j1[2] * w;
  const p2x = a.x + dx * 0.7 + fb.j2[0] * w, p2y = a.y + dy * 0.7 + fb.j2[1] * w, p2z = a.z + dz * 0.7 + fb.j2[2] * w;
  const q = 1 - u, c0 = q * q * q, c1 = 3 * q * q * u, c2 = 3 * q * u * u, c3 = u * u * u;
  // a slow wave along the fibre, like a living axon
  const wv = Math.sin(u * 9.4 + fb.ph + t * 0.8) * Math.sin(Math.PI * u) * 7 * U;
  project(c0 * a.x + c1 * p1x + c2 * p2x + c3 * b.x + wv, c0 * a.y + c1 * p1y + c2 * p2y + c3 * b.y, c0 * a.z + c1 * p1z + c2 * p2z + c3 * b.z - wv);
}

function weightOf(fb) {
  const nIn = LAYERS[fb.l];
  return Wshow[fb.l][fb.j * (nIn + 1) + fb.i];
}

// fibres: strong weights bright and thick, negative weights beaded
function drawFibres(ctx) {
  const pos = [], neg = [];
  for (let k = 0; k < 6; k++) { pos.push(new Path2D()); neg.push(new Path2D()); }
  for (const fb of fibres) {
    const a = neuronOf(fb.l, fb.i), b = neuronOf(fb.l + 1, fb.j), kk = (a.k + b.k) * 0.5;
    // as a network: brightness by weight, fading as it turns into roots
    const w = weightOf(fb), lv = Math.min(5, (Math.abs(Math.tanh(w)) * 6 * (1 - kk)) | 0);
    if (kk < 0.97 && fb.f < 1 + lv / 2 && (lv > 0 || kk < 0.5)) {   // weak connections have fewer strands
      const p = w >= 0 ? pos[lv] : neg[lv];
      for (let k = 0; k <= FIB_SEG; k++) {
        fibrePoint(fb, a, b, k / FIB_SEG);
        if (k === 0) p.moveTo(P.x, P.y); else p.lineTo(P.x, P.y);
      }
    }
  }
  ctx.save();
  ctx.lineCap = 'round';
  for (let k = 0; k < 6; k++) {
    const g = Math.round(55 + 200 * (k / 5)), w = (0.5 + 1.4 * (k / 5)) * U * zoom;
    ctx.strokeStyle = `rgb(${g},${g},${g})`;
    ctx.lineWidth = w;
    ctx.setLineDash([]);
    ctx.stroke(pos[k]);
    ctx.setLineDash([w * 0.5, w * 3.5]);   // beaded: a negative weight
    ctx.lineWidth = w * 1.6;
    ctx.stroke(neg[k]);
  }
  ctx.restore();
}

// forward: light runs up through one layer after the other;
// backward: rings run back down, sized by the error each neuron passes back
function drawPulses(ctx) {
  const gaps = LAYERS.length - 1;
  const fwd = cyc < 0.5;
  const ph = fwd ? cyc * 2 : (cyc - 0.5) * 2;
  const gi = Math.min(gaps - 1, (ph * gaps) | 0);
  const u = ph * gaps - gi;
  const l = fwd ? gi : gaps - 1 - gi;          // the layer gap the wave is in
  const dots = new Path2D(), glow = new Path2D(), rings = new Path2D();
  for (const fb of fibres) {
    if (fb.l !== l || fb.f !== 0) continue;
    const a = neuronOf(l, fb.i), b = neuronOf(l + 1, fb.j), w = weightOf(fb);
    if ((a.k + b.k) > 1) continue;   // once it is roots, the pulses rest
    if (fwd) {
      const s = Math.min(1, Math.abs(visA[l][fb.i] * w));
      if (s < 0.05) continue;
      fibrePoint(fb, a, b, ease(u));
      const r = (1 + 2.2 * s) * U * P.s;
      dots.moveTo(P.x + r, P.y); dots.arc(P.x, P.y, r, 0, TWO_PI);
      glow.moveTo(P.x + r * 3, P.y); glow.arc(P.x, P.y, r * 3, 0, TWO_PI);
    } else {
      const s = Math.min(1, Math.abs(visD[l + 1][fb.j] * w) * 8);
      if (s < 0.05) continue;
      fibrePoint(fb, a, b, 1 - ease(u));
      const r = (2 + 5 * s) * U * P.s;
      rings.moveTo(P.x + r, P.y); rings.arc(P.x, P.y, r, 0, TWO_PI);
    }
  }
  // the neurons the wave reaches light up
  if (u > 0.9) {
    const tl = fwd ? l + 1 : l;
    for (let i = 0; i < LAYERS[tl]; i++) neuronOf(tl, i).flash = Math.max(neuronOf(tl, i).flash, fwd ? 0.8 : 0.5);
  }
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill(glow);
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.fill(dots);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1.1 * U;
  ctx.stroke(rings);
}

// neurons: a dark body with a bright fibrous rim, brighter the more active
function drawNeurons(ctx) {
  const order = neurons.slice().sort((a, b) => a.pd - b.pd);
  ctx.save();
  ctx.lineCap = 'round';
  for (const n of order) {
    const lit = Math.min(1, 0.3 + 0.6 * n.glow + n.flash);
    const fog = 0.5 + 0.5 * n.pd;
    const halo = new Path2D();
    const breathe = (1 + 0.06 * Math.sin(t * 1.2 + n.ph) + 0.25 * n.flash) * (1 - 0.8 * n.k);
    for (let h = 0; h < HALO; h++) {
      for (let k = 0; k < 5; k++) {
        const q = (h * 5 + k) * 3;
        project(n.x + n.halo[q] * breathe, n.y + n.halo[q + 1] * breathe, n.z + n.halo[q + 2] * breathe);
        if (k === 0) halo.moveTo(P.x, P.y); else halo.lineTo(P.x, P.y);
      }
    }
    ctx.strokeStyle = `rgba(255,255,255,${0.55 * lit * fog})`;
    ctx.lineWidth = 0.6 * U * zoom;
    ctx.stroke(halo);
    const r = 11 * U * n.ps * (1 - 0.6 * n.k);
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.arc(n.px, n.py, r, 0, TWO_PI); ctx.fill();
    ctx.strokeStyle = `rgba(255,255,255,${0.9 * lit * fog})`;
    ctx.lineWidth = 1.2 * U * n.ps;
    ctx.stroke();
    ctx.fillStyle = `rgba(255,255,255,${0.8 * lit * fog})`;
    ctx.beginPath(); ctx.arc(n.px, n.py, r * 0.25, 0, TWO_PI); ctx.fill();
  }
  ctx.restore();
}

// its guess: a crosshair where it expects the visitor in half a second
function drawGuess(ctx) {
  if (!replay.length) return;
  const gx = ((guess[0] + 1) / 2) * width, gy = ((guess[1] + 1) / 2) * height;
  const r = 9 * U, sure = constrain(1 - err * 8, 0.15, 1);
  ctx.save();
  ctx.strokeStyle = `rgba(255,255,255,${0.8 * sure})`;
  ctx.lineWidth = 1 * U;
  ctx.beginPath();
  ctx.arc(gx, gy, r, 0, TWO_PI);
  ctx.moveTo(gx - r * 2, gy); ctx.lineTo(gx - r * 1.3, gy);
  ctx.moveTo(gx + r * 1.3, gy); ctx.lineTo(gx + r * 2, gy);
  ctx.moveTo(gx, gy - r * 2); ctx.lineTo(gx, gy - r * 1.3);
  ctx.moveTo(gx, gy + r * 1.3); ctx.lineTo(gx, gy + r * 2);
  ctx.stroke();
  ctx.restore();
}

// the error over the last half minute, falling as it learns
function drawLoss(ctx) {
  const x0 = 22 * U, y0 = height - 40 * U, w = 120 * U, h = 34 * U;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 0.8 * U;
  ctx.beginPath();
  ctx.moveTo(x0, y0 - h); ctx.lineTo(x0, y0); ctx.lineTo(x0 + w, y0);
  ctx.stroke();
  if (lossLog.length > 1) {
    const mx = Math.max(0.02, ...lossLog);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1.1 * U;
    ctx.beginPath();
    lossLog.forEach((v, k) => {
      const x = x0 + (k / 119) * w, y = y0 - (v / mx) * h;
      if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = `${9 * U + 2}px monospace`;
  ctx.fillText('error', x0, y0 + 13 * U);
  ctx.restore();
}

// ─────────────────────────────────────────────
// TEAM 2 ROOTS — grown once over the hidden photo, in the roots' layout;
// every piece belongs to a neuron and shows as far as that neuron has turned
// ─────────────────────────────────────────────

const ms_x0 = new Float32Array(MYC_SEGS), ms_y0 = new Float32Array(MYC_SEGS), ms_z0 = new Float32Array(MYC_SEGS);
const ms_x1 = new Float32Array(MYC_SEGS), ms_y1 = new Float32Array(MYC_SEGS), ms_z1 = new Float32Array(MYC_SEGS);
const ms_w = new Float32Array(MYC_SEGS), ms_f = new Float32Array(MYC_SEGS), ms_o = new Float32Array(MYC_SEGS);
const ms_a = new Int32Array(MYC_SEGS), ms_b = new Int32Array(MYC_SEGS);
let msN = 0;
const MAP_W = 270, MAP_H = 640;   // half size of the area the photo covers (px at 1200 px)

// the photo as a growth map: contrast stretched, softened so roots can feel a vein nearby
function buildMap() {
  GCELL = 5 * U;
  gcols = Math.ceil((2 * MAP_W * U) / GCELL); grows = Math.ceil((2 * MAP_H * U) / GCELL);
  const g = createGraphics(gcols, grows);
  g.pixelDensity(1);
  g.background(0);
  const sc = Math.max(gcols / mapImg.width, grows / mapImg.height);
  g.image(mapImg, (gcols - mapImg.width * sc) / 2, (grows - mapImg.height * sc) / 2, mapImg.width * sc, mapImg.height * sc);
  g.loadPixels();
  let m = new Float32Array(gcols * grows), lo = 1, hi = 0;
  for (let i = 0; i < m.length; i++) {
    m[i] = (g.pixels[i * 4] + g.pixels[i * 4 + 1] + g.pixels[i * 4 + 2]) / 765;
    lo = Math.min(lo, m[i]); hi = Math.max(hi, m[i]);
  }
  g.remove();
  for (let i = 0; i < m.length; i++) m[i] = constrain((m[i] - lo) / Math.max(hi - lo, 0.001), 0, 1);
  for (let pass = 0; pass < 2; pass++) {
    const out = new Float32Array(m.length);
    for (let y = 0; y < grows; y++) for (let x = 0; x < gcols; x++) {
      let sum = 0, n = 0;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const gx = x + i, gy = y + j;
        if (gx >= 0 && gy >= 0 && gx < gcols && gy < grows) { sum += m[gy * gcols + gx]; n++; }
      }
      out[y * gcols + x] = sum / n;
    }
    m = out;
  }
  gmap = m;
}

const cellOf = (x, y) => {
  const cx = Math.floor((x + MAP_W * U) / GCELL), cy = Math.floor((y + MAP_H * U) / GCELL);
  return cx < 0 || cy < 0 || cx >= gcols || cy >= grows ? -1 : cy * gcols + cx;
};
const gAt = (x, y) => { const c = cellOf(x, y); return c < 0 ? 0 : gmap[c]; };

function growMycelium() {
  msN = 0;
  const occ = new Int32Array(gcols * grows), tips = [], counts = new Int32Array(neurons.length);
  let id = 1;
  const add = (o) => { if (tips.length < 700) tips.push(Object.assign({ id: id++, steps: 0, home: o.a, life: o.feather ? 3 + ((Math.random() * 7) | 0) : Infinity }, o)); };
  neurons.forEach((c, ci) => {
    // from the neuron above down to this one: thicker toward the crown
    if (c.parent >= 0) {
      const p = neuronOf(c.l + 1, c.parent), pi = neurons.indexOf(p);
      const d = Math.hypot(c.rx - p.rx, c.ry - p.ry);
      add({ x: p.rx, y: p.ry, z: p.rz, a: Math.atan2(c.ry - p.ry, c.rx - p.rx), w: [3, 4.5, 6.5][c.l] * U,
        A: pi, B: ci, f: 0, tx: c.rx, ty: c.ry, tz: c.rz, sz: p.rz, d0: d, target: true });
    }
    // and further down from every neuron, more from the lowest ones
    const extra = c.l === 0 ? 4 : 2;
    for (let k = 0; k < extra; k++) {
      add({ x: c.rx, y: c.ry, z: c.rz, a: HALF_PI + random(-0.9, 0.9), w: (c.l === 0 ? 3 : 2.2) * U, A: ci, B: ci, f: 0, target: false });
    }
  });
  const grow = (tp) => {
    tp.a += (noise(tp.x * 0.01 / U, tp.y * 0.01 / U, tp.id * 0.37) - 0.5) * 0.35;
    let back = tp.home - tp.a;
    tp.a += Math.atan2(Math.sin(back), Math.cos(back)) * 0.025;
    // follow the hidden photo: feel left and right, turn toward the brighter side
    const PR = 14 * U;
    tp.a += (gAt(tp.x + Math.cos(tp.a + 0.6) * PR, tp.y + Math.sin(tp.a + 0.6) * PR) -
             gAt(tp.x + Math.cos(tp.a - 0.6) * PR, tp.y + Math.sin(tp.a - 0.6) * PR)) * MAP_STEER;
    let prog = tp.f;
    if (tp.target) {   // a root between two neurons finds its way to the lower one
      const ta = Math.atan2(tp.ty - tp.y, tp.tx - tp.x);
      tp.home = ta;
      const diff = ta - tp.a;
      tp.a += Math.atan2(Math.sin(diff), Math.cos(diff)) * 0.14;
    }
    const step = 4 * U;
    const nx = tp.x + Math.cos(tp.a) * step, ny = tp.y + Math.sin(tp.a) * step;
    const cell = cellOf(nx, ny);
    if (cell < 0) return false;
    let nz;
    if (tp.target) {
      const left = Math.hypot(tp.tx - nx, tp.ty - ny);
      prog = constrain(1 - left / tp.d0, 0, 1);
      nz = lerp(tp.sz, tp.tz, prog);
    } else {
      nz = constrain(tp.z + (noise(nx * 0.004 / U + 50, ny * 0.004 / U) - 0.5) * 6 * U, -170 * U, 170 * U);
    }
    const owner = occ[cell];
    const fused = !tp.target && tp.steps > 10 && owner !== 0 && owner !== tp.id && Math.random() < 0.5;
    if (msN >= MYC_SEGS) return false;
    const s = msN++;
    ms_x0[s] = tp.x; ms_y0[s] = tp.y; ms_z0[s] = tp.z; ms_x1[s] = nx; ms_y1[s] = ny; ms_z1[s] = nz;
    ms_w[s] = tp.w; ms_a[s] = tp.A; ms_b[s] = tp.B; ms_f[s] = prog; ms_o[s] = counts[tp.B]++;
    occ[cell] = tp.id;
    tp.x = nx; tp.y = ny; tp.z = nz; tp.steps++;
    tp.w *= 0.998;
    if (tp.target) {
      tp.w = Math.max(tp.w, 1.4 * U);
      if (Math.hypot(tp.tx - nx, tp.ty - ny) < 6 * U || tp.steps > 400) return false;
    }
    if (fused) return false;
    if (tp.feather) return tp.steps < tp.life;   // feather shoots are short and do not branch
    const here = gAt(nx, ny);
    if (!tp.target && tp.steps > 20 && here < 0.12 && Math.random() < 0.04) return false;   // starve in the dark
    // branch, more often on bright veins
    if (tp.w > 1.1 * U && tp.steps > 4 && Math.random() < 0.04 + 0.08 * here) {
      const side = Math.random() < 0.5 ? -1 : 1;
      add({ x: nx, y: ny, z: nz, a: tp.a + side * random(0.35, 0.8), w: tp.w * 0.7, A: tp.A, B: tp.B, f: prog, target: false });
      if (!tp.target) tp.w *= 0.9;
    }
    // thin ends grow feathery side shoots, like frost
    if (tp.w < 2.2 * U && Math.random() < FEATHER) {
      const side = Math.random() < 0.5 ? -1 : 1;
      add({ x: nx, y: ny, z: nz, a: tp.a + side * random(0.5, 1.1), w: Math.max(0.7 * U, tp.w * 0.7), A: tp.A, B: tp.B, f: prog, target: false, feather: true });
    }
    return tp.target || tp.w > 0.6 * U;
  };
  while (tips.length && msN < MYC_SEGS) {
    for (let i = tips.length - 1; i >= 0; i--) {
      if (!grow(tips[i])) { tips[i] = tips[tips.length - 1]; tips.pop(); }
    }
  }
  // order within each neuron: the roots grow out in the order they were grown
  for (let s = 0; s < msN; s++) ms_o[s] /= Math.max(1, counts[ms_b[s]]);
}

// white roots in perspective, grouped by width and depth like in Team 2
function drawMycelium(ctx) {
  const paths = new Map();
  for (let s = 0; s < msN; s++) {
    const B = neurons[ms_b[s]];
    if (ms_o[s] >= B.k) continue;   // grows out as the neuron turns into roots, draws back as it returns
    const A = neurons[ms_a[s]], f = ms_f[s];
    const ox = lerp(A.x - A.rx, B.x - B.rx, f), oy = lerp(A.y - A.ry, B.y - B.ry, f), oz = lerp(A.z - A.rz, B.z - B.rz, f);
    project(ms_x0[s] + ox, ms_y0[s] + oy, ms_z0[s] + oz);
    const x0 = P.x, y0 = P.y, s0 = P.s, d0 = P.d;
    project(ms_x1[s] + ox, ms_y1[s] + oy, ms_z1[s] + oz);
    const wi = Math.min(24, Math.round(ms_w[s] * (s0 + P.s)));   // width in half pixels
    const d = (d0 + P.d) * 0.5, shade = d < 0.38 ? 0 : d < 0.62 ? 1 : 2;   // far, middle, near
    const key = shade * 100 + wi;
    let p = paths.get(key);
    if (!p) { p = new Path2D(); paths.set(key, p); }
    p.moveTo(x0, y0);
    p.lineTo(P.x, P.y);
  }
  ctx.save();
  ctx.lineCap = 'round';
  for (const [key, p] of paths) {
    const g = [150, 205, 255][Math.floor(key / 100)];   // far roots dimmer, near roots pure white
    ctx.strokeStyle = `rgb(${g},${g},${g})`;
    ctx.lineWidth = Math.max(0.4, (key % 100) / 2);
    ctx.stroke(p);
  }
  ctx.restore();
}
