// LIQUID — Team 8
// Inspired by the video "depth of field effect.mp4" (it is not played, only
// used as a mood): a slow grey liquid with soft folds, thin bright creases
// where the light catches, and flat drops floating on top. Here it is all
// made of points: about 100 000 of them form the surface of the liquid, seen
// slightly from above, so the top is far away and the bottom is near.
// A depth of field keeps a band of the liquid sharp; in front of and behind
// it the points open up into soft blurred discs (bokeh).
// Everything moves on the graphics card (WebGL), so it runs smoothly: the
// computer only sends a few numbers each frame.
// (The ground-and-mushrooms version is saved as "sketch before liquid.js".)
//
// Made for the RealSense above the room (poster.blobs); without the camera the
// mouse is one person.
//   nobody there      -> the liquid slows down almost to a stop and dims
//   someone enters    -> it wakes up, and the focus moves to where they stand
//   walking           -> rings spread through the liquid from your steps
//   standing          -> the liquid sinks a little under you, drops drift away
//   left / right      -> you look at the liquid from the side (parallax)
// Keys:  R = restart   S = save PNG   F = show fps

// ── settings ──
// the liquid
const POINTS = 90000;         // points on the surface (more = denser, heavier)
const POINT_SIZE = 2.2;       // size of a sharp point (px)
const BRIGHTNESS = 1.5;       // overall brightness of the points
const FOLD_SIZE = 320;        // size of the folds (px); bigger = calmer, wider folds
const FOLD_HEIGHT = 55;       // how deep the folds are (px)
const FLOW = 0.05;            // how fast the folds change
const THICKNESS = 10;         // how much the points scatter above and below the surface (px)
// camera and depth of field
const TILT = 0.38;            // how far the liquid is tilted back (radians)
const LOOK = 0.14;            // how much it turns when you walk left/right/up/down
const CAMERA = 1.6;           // camera distance, in poster heights (smaller = stronger perspective)
const DOF = 0.04;             // blur per pixel of depth away from the focus
const DOF_MAX = 13;           // largest blur (px)
const FOCUS_EASE = 0.025;     // how softly the focus follows a person
// drops floating on the liquid
const DROPS = 7;              // at most 8
const DROP_POINTS = 1800;     // points per drop
const DROP_MIN = 22, DROP_MAX = 48; // drop size (px)
const DRIFT = 9;              // how fast the drops drift (px per second)
const PUSH_R = 150;           // how near a person must be to push drops away (px)
const PUSH = 60;              // how strongly
// rings and the dip under a person
const RING_STEP = 45;         // a new ring every this many px you walk
const RING_HEIGHT = 16;       // height of a ring (px)
const RING_SPEED = 110;       // how fast rings spread (px per second)
const RING_WAVE = 38;         // wavelength of a ring (px)
const RING_FADE = 0.45;       // how fast rings die out
const DRIP_EVERY = 4;         // seconds between small rings from nowhere (0 = none)
const DIP = 22;               // how deep the liquid sinks under a person (px)
const DIP_R = 70;             // how wide that dip is (px)
// breath
const BREATH_RATE = 0.12;     // breaths per second
const BREATH_AMT = 0.18;      // how much the folds rise with each breath
const VIGNETTE = 0.75;        // how dark the edges are
// presence
const LEAVE_AFTER = 6;        // seconds without anyone before it goes to rest
const MOUSE_PRESENT = 8;      // without the camera: seconds a still mouse still counts as someone
const REST_LEVEL = 0.35;      // brightness at rest
const REST_SPEED = 0.08;      // how fast the liquid still moves at rest (0..1)

// ── state ──
let U = 1, W0 = 0, H0 = 0;
let showFps = false;
let people = [], lastMouse = -1e9, lastSeen = -1e9, lastPX = null, lastPY = null;
let awake = 0, clock = 0, lastT = 0, breath = 0, px = 0, py = 0, focus = 0, dripT = 0;
let glC = null, gl = null, prog = null, buf = null, loc = {}, nPoints = 0;
let drops = [], trails = [];
const rings = new Float32Array(8 * 4);   // x, y, start time, height
let ringNext = 0;
const dipU = new Float32Array(4 * 3);    // x, y, depth
const dropA = new Float32Array(8 * 4);   // x, y, size, rotation
const dropB = new Float32Array(8 * 4);   // stretch, seed, fade, -
let vignette = null;

function setup() {
  createPosterCanvas();
  pixelDensity(Math.min(1.5, displayDensity()));
  frameRate(60);
  initGL();
  build();
}

function build() {
  W0 = width; H0 = height;
  U = height / 1200;
  if (gl) {
    glC.width = Math.round(width * pixelDensity());
    glC.height = Math.round(height * pixelDensity());
    buildPoints();
  }
  const ctx = drawingContext;
  vignette = ctx.createRadialGradient(width / 2, height / 2, height * 0.22, width / 2, height / 2, height * 0.62);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, `rgba(0,0,0,${VIGNETTE})`);
  restart();
}

function restart() {
  rings.fill(0);
  trails = [];
  drops = [];
  for (let i = 0; i < Math.min(8, DROPS); i++) {
    drops.push({
      x: random(-0.1, 1.1) * width, y: random(-0.05, 1.05) * height, vx: 0, vy: 0,
      R: random(DROP_MIN, DROP_MAX), rot: random(TWO_PI), spin: random(-0.04, 0.04),
      stretch: random() < 0.4 ? random(1.6, 2.3) : random(1, 1.35), seed: random(100),
    });
  }
}

function keyPressed() {
  if (key === 'r' || key === 'R') restart();
  if (key === 's' || key === 'S') saveCanvas('liquid', 'png');
  if (key === 'f' || key === 'F') showFps = !showFps;
}

function mouseMoved() {
  lastMouse = millis() * 0.001;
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
  people = now;
  return tracked || millis() * 0.001 - lastMouse < MOUSE_PRESENT;
}

// ─────────────────────────────────────────────
// RINGS — every few steps a ring spreads from where you walk
// ─────────────────────────────────────────────

function addRing(x, y, h) {
  const o = ringNext * 4;
  rings[o] = x; rings[o + 1] = y; rings[o + 2] = clock; rings[o + 3] = h;
  ringNext = (ringNext + 1) % 8;
}

function updateRings(now, dt) {
  for (const p of people) {
    let best = null, bd = (150 * U) ** 2;
    for (const t of trails) {
      const d = (t.x - p.x) ** 2 + (t.y - p.y) ** 2;
      if (d < bd) { bd = d; best = t; }
    }
    if (!best) { trails.push({ x: p.x, y: p.y, seen: now }); continue; }
    best.seen = now;
    if (Math.sqrt(bd) > RING_STEP * U && awake > 0.2) {
      addRing(p.x, p.y, RING_HEIGHT * U * awake);
      best.x = p.x; best.y = p.y;
    }
  }
  trails = trails.filter((t) => now - t.seen < 1);
  // now and then a small ring from nowhere, like a drip
  if (DRIP_EVERY > 0) {
    dripT -= dt * awake;
    if (dripT <= 0) {
      dripT = DRIP_EVERY * random(0.5, 1.5);
      if (awake > 0.3) addRing(random(0.1, 0.9) * width, random(0.1, 0.9) * height, RING_HEIGHT * U * 0.5);
    }
  }
}

// ─────────────────────────────────────────────
// DROPS — flat shapes drifting on the liquid
// ─────────────────────────────────────────────

function updateDrops(dt) {
  const x0 = -0.25 * width, x1 = 1.25 * width, y0 = -0.15 * height, y1 = 1.15 * height;
  for (const d of drops) {
    // drift along a slow flow
    const a = noise(d.x * 0.003 / U, d.y * 0.003 / U, clock * 0.02) * TWO_PI * 2;
    let tx = Math.cos(a) * DRIFT * U, ty = Math.sin(a) * DRIFT * U;
    // people push the drops away
    for (const p of people) {
      const dx = d.x - p.x, dy = d.y - p.y, dd = Math.hypot(dx, dy);
      const R = PUSH_R * U;
      if (dd < R && dd > 0) {
        const f = (1 - dd / R) * PUSH * U * awake;
        tx += (dx / dd) * f; ty += (dy / dd) * f;
      }
    }
    const k = Math.min(1, dt * 1.2);
    d.vx += (tx - d.vx) * k; d.vy += (ty - d.vy) * k;
    d.x += d.vx * dt; d.y += d.vy * dt;
    d.rot += d.spin * dt;
    // off the liquid: come back in on the other side (it is invisible there)
    if (d.x < x0) d.x = x1; else if (d.x > x1) d.x = x0;
    if (d.y < y0) d.y = y1; else if (d.y > y1) d.y = y0;
  }
}

// ─────────────────────────────────────────────
// WEBGL — the points, all moved by the graphics card
// ─────────────────────────────────────────────

const VERT = `
precision highp float;
attribute vec2 aA;      // surface: position from the centre / drop: angle, distance
attribute vec3 aB;      // random numbers: thickness, size, brightness
attribute float aK;     // -1 = surface, 0..7 = drop number
uniform vec2 uRes;
uniform float uPd, uU, uTime, uAmp, uFold, uFlow, uThick, uCam;
uniform vec2 uTilt;
uniform float uFocus, uDof, uDofMax, uSize, uGain, uLevel;
uniform vec4 uRing[8];
uniform vec4 uRingP;    // speed, wave number, width, fade
uniform vec3 uDip[4];
uniform float uDipR;
uniform vec4 uDropA[8];
uniform vec4 uDropB[8];
varying float vA;
varying float vSoft;

vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(
    i.z + vec4(0.0, i1.z, i2.z, 1.0)) +
    i.y + vec4(0.0, i1.y, i2.y, 1.0)) +
    i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

// the liquid: slow warped folds with thin sharp creases on top
float folds(vec2 p) {
  vec2 q = p / (uU * uFold);
  float t = uTime * uFlow;
  vec2 w = vec2(snoise(vec3(q * 0.5, t * 0.7)), snoise(vec3(q * 0.5 + vec2(5.2, 1.3), t * 0.7)));
  float h = snoise(vec3(q + w * 0.9, t));
  h += 0.35 * snoise(vec3(q * 2.3 - w * 0.6, t * 1.4 + 4.0));
  float crease = 1.0 - abs(snoise(vec3(q * 0.8 + w * 0.5, t * 0.8 + 9.0)));
  return (h * 0.7 + pow(crease, 5.0) * 0.7) * uAmp * uU;
}

float height(vec2 p) {
  float h = folds(p);
  // rings spreading from people's steps
  for (int i = 0; i < 8; i++) {
    vec4 r = uRing[i];
    if (r.w <= 0.0) continue;
    float age = uTime - r.z;
    if (age < 0.0) continue;
    float d = distance(p, r.xy);
    float x = d - age * uRingP.x;
    h += r.w * cos(x * uRingP.y) * exp(-x * x / (uRingP.z * uRingP.z)) * exp(-age * uRingP.w) / (1.0 + d / (250.0 * uU));
  }
  // a dip under each person, with a soft raised edge
  for (int i = 0; i < 4; i++) {
    vec3 q = uDip[i];
    if (q.z <= 0.0) continue;
    float d2 = dot(p - q.xy, p - q.xy) / (uDipR * uDipR);
    h += q.z * (0.45 * exp(-d2 * 0.25) - exp(-d2));
  }
  return h;
}

void main() {
  vec2 C = uRes * 0.5;
  vec2 p;
  float drop = 0.0, fade = 1.0;
  if (aK < 0.0) {
    p = C + aA;
  } else {
    int k = int(aK + 0.5);
    vec4 A = uDropA[k];
    vec4 B = uDropB[k];
    float ang = aA.x;
    float edge = 1.0 + 0.4 * snoise(vec3(cos(ang) + B.y, sin(ang) + B.y, uTime * 0.04));
    float r = A.z * uU * edge * sqrt(aA.y);
    vec2 l = vec2(cos(ang) * B.x, sin(ang) / B.x) * r;
    float cr = cos(A.w), sr = sin(A.w);
    p = A.xy + vec2(l.x * cr - l.y * sr, l.x * sr + l.y * cr);
    drop = 1.0;
    fade = B.z;
  }

  // the slope of the liquid, for the light
  float e = 3.0 * uU;
  float h = height(p);
  float hx = height(p + vec2(e, 0.0));
  float hy = height(p + vec2(0.0, e));
  vec3 n = normalize(vec3(-(hx - h) / e, -(hy - h) / e, 1.0));
  vec3 L = normalize(vec3(-0.45, -0.75, 0.65));          // light from the upper left
  float dif = max(dot(n, L), 0.0);
  float spec = pow(max(dot(n, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 36.0);
  float bright = mix(0.07 + 0.55 * dif + 1.4 * spec, 0.6 + 0.3 * dif + 0.5 * spec, drop);
  bright *= 0.7 + 0.6 * aB.z;

  // into 3D: lift, tilt back, turn, then perspective
  vec3 P = vec3(p - C, h + (drop > 0.5 ? 2.0 * uU : (aB.x - 0.5) * uThick * uU));
  float ca = cos(uTilt.x), sa = sin(uTilt.x);
  P = vec3(P.x, P.y * ca - P.z * sa, P.y * sa + P.z * ca);
  float cb = cos(uTilt.y), sb = sin(uTilt.y);
  P = vec3(P.x * cb + P.z * sb, P.y, -P.x * sb + P.z * cb);
  float s = uCam / max(uCam - P.z, 1.0);
  vec2 sp = C + P.xy * s;
  gl_Position = vec4(sp.x / uRes.x * 2.0 - 1.0, 1.0 - sp.y / uRes.y * 2.0, 0.0, 1.0);

  // depth of field: away from the focus the point opens into a soft disc,
  // and gets fainter so the total light stays the same
  float blur = min(uDofMax, abs(P.z - uFocus) * uDof);
  float base = uSize * (0.7 + 0.6 * aB.y) * (1.0 + 0.3 * drop);
  float size = (base + blur) * uU * s * uPd;
  gl_PointSize = max(1.0, size);
  float ratio = base / (base + blur);
  vA = bright * uGain * uLevel * fade * ratio * ratio * min(1.0, size * size);
  vSoft = mix(0.35, 1.0, clamp(blur / 3.0, 0.0, 1.0));
}`;

const FRAG = `
precision mediump float;
varying float vA;
varying float vSoft;
void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float r = dot(c, c);
  if (r > 1.0) discard;
  float a = vA * (1.0 - smoothstep(1.0 - vSoft, 1.0, r));
  gl_FragColor = vec4(vec3(a), 1.0);
}`;

function initGL() {
  glC = document.createElement('canvas');
  gl = glC.getContext('webgl', { alpha: false, antialias: false, depth: false, premultipliedAlpha: false });
  if (!gl) { console.warn('Team 8: no WebGL here'); return; }
  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('Team 8 shader: ' + gl.getShaderInfoLog(s));
    return s;
  };
  prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('Team 8 program: ' + gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  for (const n of ['aA', 'aB', 'aK']) loc[n] = gl.getAttribLocation(prog, n);
  for (const n of ['uRes', 'uPd', 'uU', 'uTime', 'uAmp', 'uFold', 'uFlow', 'uThick', 'uCam', 'uTilt',
    'uFocus', 'uDof', 'uDofMax', 'uSize', 'uGain', 'uLevel', 'uRing', 'uRingP', 'uDip', 'uDipR', 'uDropA', 'uDropB']) {
    loc[n] = gl.getUniformLocation(prog, n);
  }
  buf = gl.createBuffer();
  gl.disable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);          // points add up their light
}

// all points, made once: 6 numbers each
function buildPoints() {
  const hw = width * 0.68, hh = height * 0.7;            // a bit bigger than the poster, so no edge shows
  const step = Math.sqrt((4 * hw * hh) / POINTS);
  const nx = Math.ceil((2 * hw) / step), ny = Math.ceil((2 * hh) / step);
  const nd = Math.min(8, DROPS) * DROP_POINTS;
  const data = new Float32Array((nx * ny + nd) * 6);
  let o = 0;
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      data[o++] = -hw + (i + Math.random()) * step;      // scattered inside its cell: a cloud, not a grid
      data[o++] = -hh + (j + Math.random()) * step;
      data[o++] = Math.random(); data[o++] = Math.random(); data[o++] = Math.random();
      data[o++] = -1;
    }
  }
  for (let k = 0; k < Math.min(8, DROPS); k++) {
    for (let i = 0; i < DROP_POINTS; i++) {
      data[o++] = Math.random() * TWO_PI;
      data[o++] = i % 3 === 0 ? 0.85 + Math.random() * 0.15 : Math.random();  // extra points on the rim
      data[o++] = Math.random(); data[o++] = Math.random(); data[o++] = Math.random();
      data[o++] = k;
    }
  }
  nPoints = o / 6;
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(loc.aA);
  gl.vertexAttribPointer(loc.aA, 2, gl.FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(loc.aB);
  gl.vertexAttribPointer(loc.aB, 3, gl.FLOAT, false, 24, 8);
  gl.enableVertexAttribArray(loc.aK);
  gl.vertexAttribPointer(loc.aK, 1, gl.FLOAT, false, 24, 20);
}

function renderGL(b) {
  gl.viewport(0, 0, glC.width, glC.height);
  gl.clearColor(0, 0, 0, 1);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform2f(loc.uRes, width, height);
  gl.uniform1f(loc.uPd, glC.width / width);
  gl.uniform1f(loc.uU, U);
  gl.uniform1f(loc.uTime, clock);
  gl.uniform1f(loc.uAmp, FOLD_HEIGHT * (1 + BREATH_AMT * b));
  gl.uniform1f(loc.uFold, FOLD_SIZE);
  gl.uniform1f(loc.uFlow, FLOW);
  gl.uniform1f(loc.uThick, THICKNESS);
  gl.uniform1f(loc.uCam, CAMERA * height);
  gl.uniform2f(loc.uTilt, TILT + py * LOOK, -px * LOOK);
  gl.uniform1f(loc.uFocus, focus);
  gl.uniform1f(loc.uDof, DOF);
  gl.uniform1f(loc.uDofMax, DOF_MAX);
  gl.uniform1f(loc.uSize, POINT_SIZE);
  gl.uniform1f(loc.uGain, BRIGHTNESS * (1 + 0.08 * b));
  gl.uniform1f(loc.uLevel, lerp(REST_LEVEL, 1, awake));
  gl.uniform4fv(loc.uRing, rings);
  gl.uniform4f(loc.uRingP, RING_SPEED * U, TWO_PI / (RING_WAVE * U), RING_WAVE * U * 1.2, RING_FADE);
  gl.uniform3fv(loc.uDip, dipU);
  gl.uniform1f(loc.uDipR, DIP_R * U);
  gl.uniform4fv(loc.uDropA, dropA);
  gl.uniform4fv(loc.uDropB, dropB);
  gl.drawArrays(gl.POINTS, 0, nPoints);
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
  awake += ((there ? 1 : 0) - awake) * (there ? 0.03 : 0.012);
  const run = dt * (REST_SPEED + (1 - REST_SPEED) * awake);
  clock += run;
  breath += run * BREATH_RATE * TWO_PI;
  const b = Math.sin(breath) * awake;

  // parallax and focus follow where people are
  let sumX = 0, sumY = 0;
  for (const p of people) { sumX += p.x; sumY += p.y; }
  const n = Math.max(1, people.length);
  px += ((constrain((sumX / n / width) * 2 - 1, -1, 1)) * awake - px) * 0.04;
  py += ((constrain((sumY / n / height) * 2 - 1, -1, 1)) * awake - py) * 0.04;
  // the focus: the depth of the liquid where people stand; at rest it wanders slowly
  const tilt = TILT + py * LOOK;
  const fy = lerp(height * (0.5 + 0.3 * Math.sin(clock * 0.07)), sumY / n, awake);
  focus += ((fy - height / 2) * Math.sin(tilt) - focus) * FOCUS_EASE;

  updateRings(now, run);
  updateDrops(run);

  // hand the changing numbers to the graphics card
  dipU.fill(0);
  for (let i = 0; i < Math.min(4, people.length); i++) {
    dipU[i * 3] = people[i].x; dipU[i * 3 + 1] = people[i].y; dipU[i * 3 + 2] = DIP * U * awake;
  }
  dropA.fill(0); dropB.fill(0);
  drops.forEach((d, i) => {
    // fade out near the edge of the liquid, where drops wrap around
    const ex = Math.min(d.x + 0.25 * width, 1.25 * width - d.x) / (0.12 * width);
    const ey = Math.min(d.y + 0.15 * height, 1.15 * height - d.y) / (0.08 * height);
    dropA.set([d.x, d.y, d.R, d.rot], i * 4);
    dropB.set([d.stretch, d.seed, constrain(Math.min(ex, ey), 0, 1), 0], i * 4);
  });

  const ctx = drawingContext;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (gl) {
    renderGL(b);
    ctx.drawImage(glC, 0, 0, ctx.canvas.width, ctx.canvas.height);
  } else {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  }
  ctx.setTransform(pixelDensity(), 0, 0, pixelDensity(), 0, 0);
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);
  if (!gl) {
    ctx.fillStyle = '#888';
    ctx.font = `${16 * U + 4}px sans-serif`;
    ctx.fillText('This browser has no WebGL.', 20 * U, height / 2);
  }
  ctx.restore();

  if (showFps) {
    ctx.fillStyle = '#f00';
    ctx.font = `${12 * U + 4}px monospace`;
    ctx.fillText(`${frameRate().toFixed(0)} fps  points ${nPoints}  awake ${awake.toFixed(2)}`, 10, height - 10);
  }
}
