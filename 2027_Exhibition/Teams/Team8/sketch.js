// LIQUID — Team 8
// Inspired by the video "depth of field effect.mp4" (it is not played, only
// used as a mood): a slow grey liquid with soft folds, thin bright creases
// where the light catches, and flat drops floating on top. Here it is all
// made of points, set out as a halftone: a regular grid of round dots like a
// print, where the size of each dot is its brightness. The grid lies on the
// surface of the liquid, seen slightly from above, so the top is far away and
// the bottom is near, and the dots flow with the folds like a living texture.
// Roots grow through it: from the floating drops and from your steps, thin
// paths where the dots swell and light up, brightest at the growing tips,
// with light flowing outward along them. Old roots sink back into the texture.
// A depth of field keeps a band of the liquid sharp; in front of and behind
// it the points open up into soft blurred discs (bokeh).
// Everything moves on the graphics card (WebGL), so it runs smoothly: the
// computer only sends a few numbers each frame.
// (The ground-and-mushrooms version is saved as "sketch before liquid.js",
//  the loose point cloud without halftone as "sketch before halftone.js".)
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
const HT_CELL = 4.5;          // halftone: distance between the dots (px); smaller = finer, heavier
const BRIGHTNESS = 1.0;       // overall brightness (bigger dots)
const FOLD_SIZE = 430;        // size of the folds (px); bigger = calmer, wider folds
const FOLD_HEIGHT = 65;       // how deep the folds are (px)
const FLOW = 0.018;           // how fast the folds change (thick liquid: slow)
const OOZE = 9;               // how fast the whole liquid slowly creeps downward (px per second)
const THICK = 0.85;           // 0..1: how thick it is (smooths away the small ripples)
const DIP_LAG = 0.015;        // how slowly the dip follows a person (smaller = heavier)
// camera and depth of field
const TILT = 0.38;            // how far the liquid is tilted back (radians)
const LOOK = 0.14;            // how much it turns when you walk left/right/up/down
const CAMERA = 1.6;           // camera distance, in poster heights (smaller = stronger perspective)
const DOF = 0.04;             // blur per pixel of depth away from the focus
const DOF_MAX = 13;           // largest blur (px)
const FOCUS_EASE = 0.025;     // how softly the focus follows a person
// drops floating on the liquid
const DROPS = 7;              // at most 8
const DROP_MIN = 22, DROP_MAX = 48; // drop size (px)
const DRIFT = 4;              // how fast the drops drift (px per second)
const PUSH_R = 150;           // how near a person must be to push drops away (px)
const PUSH = 35;              // how strongly
// rings and the dip under a person
const RING_STEP = 45;         // a new ring every this many px you walk
const RING_HEIGHT = 13;       // height of a ring (px)
const RING_SPEED = 38;        // how fast rings spread (px per second)
const RING_WAVE = 75;         // wavelength of a ring (px)
const RING_FADE = 0.8;        // how fast rings die out (thick liquid swallows them)
const DRIP_EVERY = 4;         // seconds between small rings from nowhere (0 = none)
const DIP = 30;               // how deep the liquid sinks under a person (px)
const DIP_R = 95;             // how wide that dip is (px)
// roots growing through the halftone
const ROOT_CELL = 5;          // grid the roots grow on (px)
const ROOT_TIPS = 70;         // growing root tips at most
const ROOT_SPEED = 22;        // cells per second
const ROOT_BRANCH = 0.02;     // chance per step to branch
const ROOT_FROM_DROPS = 0.5;  // new roots per second from each drop
const ROOT_FADE = 0.9993;     // how slowly old roots fade (closer to 1 = slower)
const ROOT_PULSE = 3;         // speed of the light flowing along the roots
// breath
const BREATH_RATE = 0.07;     // breaths per second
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
let rootTex = null, rC = 0, rR = 0, RF, GF, LF, rootBuf, rootTips = [], rootBox = [0, 0, 1, 1];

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
  if (RF) { RF.fill(0); GF.fill(0); LF.fill(0); }
  rootTips = [];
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
      for (let k = 0; k < 2; k++) addRoot(p.x, p.y, random(TWO_PI), 0);   // your steps take root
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
    const k = Math.min(1, dt * 0.35);   // thick: drops are slow to speed up and to stop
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
attribute vec2 aA;      // the dot's place in the halftone grid, from the centre
uniform vec2 uRes;
uniform float uPd, uU, uTime, uAmp, uFold, uFlow, uCell, uCam, uRootPulse, uOoze, uThick;
uniform sampler2D uRoot;
uniform vec4 uRootBox;   // where the root grid lies (x, y, width, height)
uniform vec2 uTilt;
uniform float uFocus, uDof, uDofMax, uGain, uLevel;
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
  // the whole liquid creeps slowly downward, the upper layer a little faster
  // than the lower one, so the folds stretch and drag like honey
  vec2 q = (p - vec2(0.0, uTime * uOoze * uU)) / (uU * uFold);
  vec2 q2 = (p - vec2(0.0, uTime * uOoze * 1.6 * uU)) / (uU * uFold);
  float t = uTime * uFlow;
  vec2 w = vec2(snoise(vec3(q * 0.4, t * 0.6)), snoise(vec3(q * 0.4 + vec2(5.2, 1.3), t * 0.6)));
  w.y *= 1.6;                                            // pulled long in the direction it flows
  float h = snoise(vec3(q + w * 1.1, t));
  h += 0.35 * (1.0 - uThick) * snoise(vec3(q2 * 2.3 - w * 0.6, t * 1.4 + 4.0));
  float crease = 1.0 - abs(snoise(vec3(q2 * 0.7 + w * 0.6, t * 0.8 + 9.0)));
  // thick: broad round swells, with soft (not sharp) glossy ridges
  return (h * 0.8 + pow(crease, mix(5.0, 2.5, uThick)) * 0.55) * uAmp * uU;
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
  vec2 p = C + aA;

  // the slope of the liquid, for the light
  float e = 3.0 * uU;
  float h = height(p);
  float hx = height(p + vec2(e, 0.0));
  float hy = height(p + vec2(0.0, e));
  vec3 n = normalize(vec3(-(hx - h) / e, -(hy - h) / e, 1.0));
  vec3 L = normalize(vec3(-0.45, -0.75, 0.65));          // light from the upper left
  float dif = max(dot(n, L), 0.0);
  float spec = pow(max(dot(n, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0), 36.0);
  float tone = 0.03 + 0.42 * dif + 1.1 * spec;

  // drops: flat lighter shapes floating on top
  float dm = 0.0;
  for (int i = 0; i < 8; i++) {
    vec4 A = uDropA[i];
    vec4 B = uDropB[i];
    if (B.z <= 0.0) continue;
    vec2 d = p - A.xy;
    float cr = cos(A.w), sr = sin(A.w);
    vec2 l = vec2(d.x * cr + d.y * sr, -d.x * sr + d.y * cr);
    l = vec2(l.x / B.x, l.y * B.x);
    float ang = atan(l.y, l.x);
    float R = A.z * uU * (1.0 + 0.22 * sin(ang * 3.0 + B.y) + 0.12 * sin(ang * 5.0 - uTime * 0.1 + B.y * 2.0));
    dm = max(dm, (1.0 - smoothstep(R * 0.9, R, length(l))) * B.z);
  }
  tone = mix(tone, 0.6 + 0.25 * dif, dm);

  // roots: strength (r), glow of the growing tip (g), and how far along the root (b)
  vec4 rt = texture2D(uRoot, (p - uRootBox.xy) / uRootBox.zw);
  float wave = 0.5 + 0.5 * sin(rt.b * 6.2832 - uTime * uRootPulse);
  tone += rt.r * (0.3 + 0.45 * wave) + rt.g * 0.6;
  tone = clamp(tone * uGain, 0.0, 1.0) * uLevel;

  // into 3D: lift, tilt back, turn, then perspective
  vec3 P = vec3(p - C, h);
  float ca = cos(uTilt.x), sa = sin(uTilt.x);
  P = vec3(P.x, P.y * ca - P.z * sa, P.y * sa + P.z * ca);
  float cb = cos(uTilt.y), sb = sin(uTilt.y);
  P = vec3(P.x * cb + P.z * sb, P.y, -P.x * sb + P.z * cb);
  float s = uCam / max(uCam - P.z, 1.0);
  vec2 sp = C + P.xy * s;
  gl_Position = vec4(sp.x / uRes.x * 2.0 - 1.0, 1.0 - sp.y / uRes.y * 2.0, 0.0, 1.0);

  // halftone: the dot's area is its brightness. Depth of field: away from the
  // focus the dot opens into a soft disc and gets fainter
  float blur = min(uDofMax, abs(P.z - uFocus) * uDof);
  float dotS = uCell * uU * s * sqrt(tone) * uPd;
  float size = dotS + blur * uU * s * 0.7 * uPd;
  gl_PointSize = tone < 0.004 ? 0.0 : max(1.0, size);
  float ratio = dotS / max(size, 0.001);
  vA = tone < 0.004 ? 0.0 : ratio * ratio * min(1.0, size * size);
  vSoft = mix(0.15, 1.0, clamp(blur / 3.0, 0.0, 1.0));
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
  loc.aA = gl.getAttribLocation(prog, 'aA');
  for (const n of ['uRes', 'uPd', 'uU', 'uTime', 'uAmp', 'uFold', 'uFlow', 'uOoze', 'uThick', 'uCell', 'uCam', 'uTilt', 'uRootPulse', 'uRoot', 'uRootBox',
    'uFocus', 'uDof', 'uDofMax', 'uGain', 'uLevel', 'uRing', 'uRingP', 'uDip', 'uDipR', 'uDropA', 'uDropB']) {
    loc[n] = gl.getUniformLocation(prog, n);
  }
  buf = gl.createBuffer();
  rootTex = gl.createTexture();
  if (!gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS)) console.warn('Team 8: this graphics card cannot show the roots');
  gl.disable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);          // points add up their light
}

// the halftone grid, made once: rows of dots, every other row shifted half a step
function buildPoints() {
  const hw = width * 0.68, hh = height * 0.7;            // a bit bigger than the poster, so no edge shows
  const step = HT_CELL * U, rowH = step * 0.866;
  const nx = Math.ceil((2 * hw) / step), ny = Math.ceil((2 * hh) / rowH);
  const data = new Float32Array(nx * ny * 2);
  let o = 0;
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      data[o++] = -hw + (i + (j % 2 ? 0.5 : 0)) * step;
      data[o++] = -hh + j * rowH;
    }
  }
  nPoints = o / 2;
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(loc.aA);
  gl.vertexAttribPointer(loc.aA, 2, gl.FLOAT, false, 8, 0);
  buildRoots(hw, hh);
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
  gl.uniform1f(loc.uOoze, OOZE);
  gl.uniform1f(loc.uThick, THICK);
  gl.uniform1f(loc.uCell, HT_CELL);
  gl.uniform1f(loc.uRootPulse, ROOT_PULSE);
  gl.uniform4f(loc.uRootBox, rootBox[0], rootBox[1], rootBox[2], rootBox[3]);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, rootTex);
  gl.uniform1i(loc.uRoot, 0);
  gl.uniform1f(loc.uCam, CAMERA * height);
  gl.uniform2f(loc.uTilt, TILT + py * LOOK, -px * LOOK);
  gl.uniform1f(loc.uFocus, focus);
  gl.uniform1f(loc.uDof, DOF);
  gl.uniform1f(loc.uDofMax, DOF_MAX);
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
  if (gl) updateRoots(run);

  // hand the changing numbers to the graphics card
  // the dips trail behind people, slowly, and sink in and recover slowly
  for (let i = 0; i < 4; i++) {
    const p = people[i], o = i * 3;
    if (p) {
      if (dipU[o + 2] <= 0.01) { dipU[o] = p.x; dipU[o + 1] = p.y; }
      dipU[o] += (p.x - dipU[o]) * DIP_LAG;
      dipU[o + 1] += (p.y - dipU[o + 1]) * DIP_LAG;
    }
    dipU[o + 2] += ((p ? DIP * U * awake : 0) - dipU[o + 2]) * 0.01;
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

// ─────────────────────────────────────────────
// ROOTS — grown on a grid here, handed to the graphics card as a small image
// (red = root, green = glowing tip, blue = how far along the root, for the flow)
// ─────────────────────────────────────────────

function buildRoots(hw, hh) {
  const cs = ROOT_CELL * U;
  rC = Math.ceil((2 * hw) / cs); rR = Math.ceil((2 * hh) / cs);
  rootBox = [width / 2 - hw, height / 2 - hh, rC * cs, rR * cs];
  RF = new Float32Array(rC * rR); GF = new Float32Array(rC * rR); LF = new Float32Array(rC * rR);
  rootBuf = new Uint8Array(rC * rR * 4);
  rootTips = [];
  gl.bindTexture(gl.TEXTURE_2D, rootTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, rC, rR, 0, gl.RGBA, gl.UNSIGNED_BYTE, rootBuf);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}

// a new root tip at (x, y) on the liquid (poster px), heading a
function addRoot(x, y, a, gen) {
  if (!RF || rootTips.length >= ROOT_TIPS) return;
  const cs = ROOT_CELL * U;
  rootTips.push({ x: (x - rootBox[0]) / cs, y: (y - rootBox[1]) / cs, a, gen, L: 0, life: random(80, 260) / (gen + 1), acc: 0 });
}

function updateRoots(dt) {
  // old roots fade, tips cool down
  for (let i = 0; i < RF.length; i++) { RF[i] *= ROOT_FADE; GF[i] *= 0.95; }
  // the drops keep sending out roots
  if (awake > 0.2) {
    for (const d of drops) {
      if (Math.random() < ROOT_FROM_DROPS * dt) {
        const a = random(TWO_PI);
        addRoot(d.x + Math.cos(a) * d.R * U * 0.8, d.y + Math.sin(a) * d.R * U * 0.8, a, 0);
      }
    }
  }
  for (let i = rootTips.length - 1; i >= 0; i--) {
    const r = rootTips[i];
    r.acc += ROOT_SPEED * dt;
    let dead = false;
    while (r.acc >= 1 && !dead) {
      r.acc -= 1;
      r.a += (noise(r.x * 0.07, r.y * 0.07, r.gen * 2.3 + i * 0.013) - 0.5) * 0.45;
      r.x += Math.cos(r.a) * 0.5; r.y += Math.sin(r.a) * 0.5;
      r.L += 0.5; r.life -= 0.5;
      const cx = Math.round(r.x), cy = Math.round(r.y);
      if (cx < 0 || cy < 0 || cx >= rC || cy >= rR || r.life <= 0) { dead = true; break; }
      const k = cy * rC + cx, v = 1 - r.gen * 0.2;
      if (v > RF[k]) { RF[k] = v; LF[k] = r.L; }
      GF[k] = 1;
      if (Math.random() < ROOT_BRANCH && r.gen < 3) {
        const cs = ROOT_CELL * U;
        addRoot(rootBox[0] + r.x * cs, rootBox[1] + r.y * cs, r.a + (Math.random() < 0.5 ? -1 : 1) * random(0.4, 1.1), r.gen + 1);
        if (rootTips.length) rootTips[rootTips.length - 1].L = r.L;
      }
    }
    if (dead) rootTips.splice(i, 1);
  }
  // hand the grid to the graphics card
  for (let i = 0, o = 0; i < RF.length; i++, o += 4) {
    rootBuf[o] = RF[i] * 255;
    rootBuf[o + 1] = GF[i] * 255;
    rootBuf[o + 2] = ((LF[i] * 0.06) % 1) * 255;
    rootBuf[o + 3] = 255;
  }
  gl.bindTexture(gl.TEXTURE_2D, rootTex);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, rC, rR, gl.RGBA, gl.UNSIGNED_BYTE, rootBuf);
}
