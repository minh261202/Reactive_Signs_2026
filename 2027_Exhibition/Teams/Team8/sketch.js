
// Reactive Signs 2026
// SIGNAL DIAGRAMS — MORPHING NOTATION (BOLD POSTER VERSION)
//
// One set of numbered nodes keeps changing its diagram:
// Nodder-style orbits, double spirals, overlapping circles,
// sunbursts and dot grids. Every node is joined to its neighbours
// by scalloped arcs that breathe in waves. Between two diagrams the
// system collapses into a tangled cluster and unfolds again.

// ==========================================
// SETTINGS
// ==========================================

var seed = 5;

var nodeCount = 150;           // fewer nodes = bolder shapes

var systemWidth = 1.22;        // above 1 = bleeds off the edges
var rotationSpeed = 0.65;
var interactionStrength = 2.5;
var perspectiveAmount = 0.16;

// MORPHING

var holdDuration = 7;          // seconds a diagram stays readable
var morphDuration = 3.4;       // seconds of dissolving / reforming
var morphReact = 2.0;          // viewer movement speeds this up
var morphStagger = 0.45;       // how much nodes lag behind each other
var collapseAmount = 0.78;     // how tight the tangled cluster gets
var swirlAmount = 1.6;
var chaosJitter = 0.05;

// ARCS

var showArcs = true;
var arcLayers = 3;             // how many neighbours each node reaches
var arcBulge = 0.6;
var arcBreathing = 0.35;
var arcWaveSpeed = 1.1;
var arcOpacity = 235;
var arcWeight = 0.0032;

// NODES

var nodeSize = 0.02;
var accentFrequency = 0.14;    // solid discs with rings
var accentSize = 3.0;
var orbitGap = 0.55;
var orbitBreathing = 0.18;
var accentNodes = false;       // true = yellow squares like the video
var accentColor = [236, 240, 40];

// STEMS AND SPOKES

var showSpokes = true;
var spokeEvery = 5;
var spokeLength = 0.12;
var stemOpacity = 150;

// GUIDE CIRCLES

var showGuides = true;
var guideOpacity = 150;
var guideWeight = 0.003;
var guideFill = 14;            // translucent filled circles

// ANNOTATIONS

var showNumbers = true;
var numberSize = 0.02;
var captionSize = 0.055;
var showCaption = true;

var inverted = true;

// ==========================================
// SYSTEM VARIABLES
// ==========================================

var GUIDE_SLOTS = 9;
var FORM_NAMES = ["ORBITS", "SPIRAL", "CIRCLES", "SUNBURST", "GRIDS"];

var forms = [];
var nodesArr = [];

var formIndex = 0;
var nextForm = 0;
var morphing = false;
var phaseTimer = 0;
var tt = 0;

var phase = 0;

var viewerX = 0.5;
var viewerY = 0.5;

var previousX = 0.5;
var previousY = 0.5;

var viewerSpeed = 0;
var trackingReady = false;

var rotY = 0;
var rotX = 0;

var projX = 0;
var projY = 0;
var projS = 1;

// ==========================================
// ORIGINAL POSTER FRAMEWORK
// ==========================================

function setup() {
  createPosterCanvas();
}

function draw() {

  background(inverted ? 0 : 255);

  if (nodesArr.length === 0) {
    buildSystem();
  }

  var dt = constrain(
    deltaTime / 1000,
    0.001,
    0.05
  );

  var t = millis() / 1000;

  updateTracking(dt);
  updatePhase(dt);
  updateMotion(dt);
  updateNodes(dt, t);

  if (showGuides) {
    drawGuides();
  }

  if (showArcs) {
    drawArcs(t);
  }

  drawStems();

  if (showSpokes) {
    drawSpokes(t);
  }

  drawNodes(t);

  if (showCaption) {
    drawCaption();
  }

}

// ==========================================
// BUILD DIAGRAMS
// ==========================================

function buildSystem() {

  randomSeed(seed);
  noiseSeed(seed);

  var ys = constrain(height / max(1, width), 0.6, 1.6);

  forms = [
    formOrbits(ys),
    formSpiral(ys),
    formCircles(ys),
    formSunburst(ys),
    formGrids(ys)
  ];

  nodesArr = [];

  for (var i = 0; i < nodeCount; i++) {

    nodesArr.push({

      delay: constrain(0.6 * (i / nodeCount) + 0.4 * random(), 0, 1),
      swirlDir: random() < 0.5 ? -1 : 1,
      seed: random(1000),

      big: random() < accentFrequency,
      accent: 0,
      accentPhase: random(TWO_PI),
      accentSpeed: random(0.3, 0.8),

      orbitPhase: random(TWO_PI),
      orbitSpeed: random(0.6, 1.4),
      doubleOrbit: random() < 0.25,

      x: 0, y: 0, s: 1,
      nx: 0, ny: -1,
      sx: 0, sy: 0,

      e: 0,
      bell: 0,
      infl: 0

    });

  }

}

function addPt(list, x, y, nx, ny, g, z) {

  var l = sqrt(nx * nx + ny * ny);

  if (l < 0.0001) {
    nx = 0;
    ny = -1;
    l = 1;
  }

  list.push({
    x: x,
    y: y,
    z: z,
    nx: nx / l,
    ny: ny / l,
    g: g
  });

}

function fitCount(list, n) {

  var out = [];

  for (var i = 0; i < n; i++) {
    out.push(list[min(list.length - 1, floor(i * list.length / n))]);
  }

  return out;

}

function padGuides(guides) {

  var out = guides.slice(0, GUIDE_SLOTS);

  var cx = 0;
  var cy = 0;

  for (var i = 0; i < out.length; i++) {
    cx += out[i].cx / out.length;
    cy += out[i].cy / out.length;
  }

  while (out.length < GUIDE_SLOTS) {
    out.push({ cx: cx, cy: cy, rx: 0, ry: 0, rot: 0 });
  }

  return out;

}

function makeForm(name, pts, guides, spoke) {

  return {
    name: name,
    pts: fitCount(pts, nodeCount),
    guides: padGuides(guides),
    spoke: spoke
  };

}

function addRing(pts, cx, cy, rx, ry, rot, g, z0, zTilt) {

  var count = ceil(TWO_PI * (rx + ry) * 0.5 * 45);

  var cr = cos(rot);
  var sr = sin(rot);

  for (var k = 0; k < count; k++) {

    var a = k / count * TWO_PI;

    var ex = cos(a) * rx;
    var ey = sin(a) * ry;

    var x = cx + ex * cr - ey * sr;
    var y = cy + ex * sr + ey * cr;

    addPt(pts, x, y, x - cx, y - cy, g, z0 + sin(a) * zTilt);

  }

}

// Two Nodder-style systems of concentric, tilted orbits

function formOrbits(ys) {

  var pts = [];
  var guides = [];
  var g = 0;

  var systems = [
    { x: -0.34, y: -0.34 * ys, radii: [0.14, 0.26, 0.38, 0.50], squash: 0.88, rot: -0.3, z: -0.25 },
    { x: 0.32, y: 0.32 * ys, radii: [0.12, 0.23, 0.34, 0.45], squash: 0.78, rot: 0.5, z: 0.25 }
  ];

  for (var s = 0; s < systems.length; s++) {

    var sys = systems[s];

    for (var r = 0; r < sys.radii.length; r++) {

      var rad = sys.radii[r];

      addRing(pts, sys.x, sys.y, rad, rad * sys.squash, sys.rot, g++, sys.z, 0.15);

      guides.push({
        cx: sys.x,
        cy: sys.y,
        rx: rad,
        ry: rad * sys.squash,
        rot: sys.rot
      });

    }

  }

  return makeForm("ORBITS", pts, guides, 0.9);

}

// Two spirals of different size and direction

function formSpiral(ys) {

  var pts = [];
  var guides = [];

  var spirals = [
    { x: 0.04, y: -0.30 * ys, r0: 0.02, r1: 0.62, turns: 3.3, dir: 1, z: 0.1, count: 420 },
    { x: -0.12, y: 0.44 * ys, r0: 0.02, r1: 0.34, turns: 2.3, dir: -1, z: -0.2, count: 230 }
  ];

  for (var s = 0; s < spirals.length; s++) {

    var sp = spirals[s];

    for (var k = 0; k < sp.count; k++) {

      var u = k / sp.count;
      var root = sqrt(u);

      var a = root * sp.turns * TWO_PI * sp.dir;
      var r = lerp(sp.r0, sp.r1, root);

      var x = sp.x + cos(a) * r;
      var y = sp.y + sin(a) * r;

      addPt(pts, x, y, cos(a), sin(a), s, sp.z + sin(a) * 0.12);

    }

    guides.push({ cx: sp.x, cy: sp.y, rx: sp.r1, ry: sp.r1, rot: 0 });
    guides.push({ cx: sp.x, cy: sp.y, rx: sp.r1 * 0.7, ry: sp.r1 * 0.7, rot: 0 });
    guides.push({ cx: sp.x, cy: sp.y, rx: sp.r1 * 0.45, ry: sp.r1 * 0.45, rot: 0 });

  }

  guides.push({ cx: 0.2, cy: 0.05 * ys, rx: 0.55, ry: 0.5, rot: 0.4 });

  return makeForm("SPIRAL", pts, guides, 1.2);

}

// Overlapping circles of different sizes

function formCircles(ys) {

  var pts = [];
  var guides = [];

  var circles = [
    [-0.45, -0.55, 0.38],
    [0.10, -0.45, 0.50],
    [0.50, -0.70, 0.28],
    [-0.30, 0.35, 0.55],
    [0.40, 0.50, 0.40],
    [0.05, -0.02, 0.35],
    [0.55, 0.00, 0.22]
  ];

  for (var c = 0; c < circles.length; c++) {

    var cx = circles[c][0];
    var cy = circles[c][1] * ys;
    var r = circles[c][2];

    addRing(pts, cx, cy, r, r, 0, c, sin(c * 2.1) * 0.25, 0.1);

    guides.push({ cx: cx, cy: cy, rx: r, ry: r, rot: 0 });

  }

  return makeForm("CIRCLES", pts, guides, 0.6);

}

// Rays with nodes, like the radiating lines in the drawing

function formSunburst(ys) {

  var pts = [];
  var guides = [];

  var cx = 0.05;
  var cy = 0.05 * ys;

  var rays = 24;
  var perRay = 12;

  for (var j = 0; j < rays; j++) {

    var a = j / rays * TWO_PI + 0.1;

    for (var m = 0; m < perRay; m++) {

      var r = 0.08 + m / (perRay - 1) * 0.9;

      var x = cx + cos(a) * r;
      var y = cy + sin(a) * r * ys * 0.9;

      addPt(pts, x, y, -sin(a), cos(a), j, sin(a * 3) * 0.15);

    }

  }

  var radii = [0.2, 0.38, 0.56, 0.74, 0.92];

  for (var k = 0; k < radii.length; k++) {
    guides.push({ cx: cx, cy: cy, rx: radii[k], ry: radii[k] * ys * 0.9, rot: 0 });
  }

  return makeForm("SUNBURST", pts, guides, 0.3);

}

// Dot matrices scattered over the sheet

function formGrids(ys) {

  var pts = [];
  var guides = [];

  var blocks = [
    [-0.55, -0.70], [0.05, -0.75], [0.55, -0.55], [-0.50, -0.10],
    [0.10, 0.10], [0.55, 0.35], [-0.45, 0.55], [0.10, 0.75]
  ];

  var cols = 6;
  var rows = ceil(ceil(nodeCount / blocks.length) / cols);
  var spacing = 0.05;

  for (var b = 0; b < blocks.length; b++) {

    var bx = blocks[b][0];
    var by = blocks[b][1] * ys;

    for (var r = 0; r < rows; r++) {

      for (var c = 0; c < cols; c++) {

        var x = bx + (c - (cols - 1) / 2) * spacing;
        var y = by + (r - (rows - 1) / 2) * spacing;

        addPt(pts, x, y, x - bx, y - by, b, sin(b * 1.7) * 0.2);

      }

    }

    guides.push({ cx: bx, cy: by, rx: 0.2, ry: 0.2, rot: 0 });

  }

  guides.push({ cx: 0, cy: 0, rx: 0.95, ry: 0.95 * ys, rot: 0 });

  return makeForm("GRIDS", pts, guides, 0.5);

}

// ==========================================
// EXHIBITION TRACKING
// ==========================================

function updateTracking(dt) {

  var tx = mouseX / max(1, width);
  var ty = mouseY / max(1, height);

  if (typeof poster !== "undefined") {

    if (poster.posNormal) {

      if (Number.isFinite(poster.posNormal.x)) {
        tx = poster.posNormal.x;
      }

      if (Number.isFinite(poster.posNormal.y)) {
        ty = poster.posNormal.y;
      }

    }

  }

  if (!Number.isFinite(tx)) tx = 0.5;
  if (!Number.isFinite(ty)) ty = 0.5;

  tx = constrain(tx, 0, 1);
  ty = constrain(ty, 0, 1);

  if (!trackingReady) {

    previousX = tx;
    previousY = ty;

    viewerX = tx;
    viewerY = ty;

    trackingReady = true;

  }

  var speed = dist(
    tx, ty,
    previousX, previousY
  ) / max(0.001, dt);

  viewerSpeed = lerp(
    viewerSpeed,
    constrain(speed * 0.4, 0, 1),
    1 - exp(-8 * dt)
  );

  previousX = tx;
  previousY = ty;

  viewerX = lerp(
    viewerX, tx,
    1 - exp(-9 * dt)
  );

  viewerY = lerp(
    viewerY, ty,
    1 - exp(-9 * dt)
  );

}

// ==========================================
// DIAGRAM CYCLE
// ==========================================

function updatePhase(dt) {

  phaseTimer += dt * (1 + viewerSpeed * morphReact);

  if (!morphing) {

    tt = 0;
    nextForm = formIndex;

    if (phaseTimer > holdDuration) {

      morphing = true;
      phaseTimer = 0;
      nextForm = (formIndex + 1) % forms.length;

    }

  } else {

    tt = phaseTimer / morphDuration;

    if (tt >= 1) {

      morphing = false;
      formIndex = nextForm;
      phaseTimer = 0;
      tt = 0;

    }

  }

}

function updateMotion(dt) {

  phase += dt * rotationSpeed * (1 + viewerSpeed * 2.5);

  var targetY =
    sin(phase) * 0.35 +
    (viewerX - 0.5) * interactionStrength * 0.45;

  var targetX =
    (viewerY - 0.5) * 0.8 +
    sin(phase * 0.7) * 0.12;

  rotY = lerp(rotY, targetY, 1 - exp(-4 * dt));
  rotX = lerp(rotX, targetX, 1 - exp(-4 * dt));

}

function ease(x) {
  return x * x * (3 - 2 * x);
}

// 3D rotation and perspective into projX / projY / projS

function project(x, y, z) {

  var unit = width / 2 * systemWidth;

  var cY = cos(rotY);
  var sY = sin(rotY);
  var cX = cos(rotX);
  var sX = sin(rotX);

  var x1 = x * cY + z * sY;
  var z1 = -x * sY + z * cY;

  var y2 = y * cX - z1 * sX;
  var z2 = y * sX + z1 * cX;

  var s = 1 / (1 + z2 * perspectiveAmount);

  projX = width / 2 + x1 * unit * s;
  projY = height / 2 + y2 * unit * s;
  projS = s;

}

// ==========================================
// NODE GEOMETRY
// ==========================================

function updateNodes(dt, t) {

  var A = forms[formIndex];
  var B = forms[nextForm];

  var base = min(width, height);

  var vx = viewerX * width;
  var vy = viewerY * height;

  var R = max(1, base * 0.22);

  var cY = cos(rotY);
  var sY = sin(rotY);
  var cX = cos(rotX);
  var sX = sin(rotX);

  for (var i = 0; i < nodeCount; i++) {

    var n = nodesArr[i];

    var a = A.pts[i];
    var b = B.pts[i];

    var e = 0;

    if (morphing) {
      e = ease(constrain(
        (tt - n.delay * morphStagger) / (1 - morphStagger),
        0, 1
      ));
    }

    n.e = e;

    var bell = pow(sin(PI * e), 1.2);

    n.bell = bell;

    var x = lerp(a.x, b.x, e);
    var y = lerp(a.y, b.y, e);
    var z = lerp(a.z, b.z, e);

    // Collapse into a swirling cluster

    var k = 1 - collapseAmount * bell;
    var ang = bell * swirlAmount * n.swirlDir;

    var cs = cos(ang);
    var sn = sin(ang);

    var rx = x * cs - y * sn;
    var ry = x * sn + y * cs;

    x = rx * k;
    y = ry * k;

    x += (noise(n.seed, t * 0.6) - 0.5) * chaosJitter * 2 * bell;
    y += (noise(n.seed + 50, t * 0.6) - 0.5) * chaosJitter * 2 * bell;

    project(x, y, z);

    n.x = projX;
    n.y = projY;
    n.s = projS;

    // Where this node came from, for the stems

    project(a.x, a.y, a.z);

    n.sx = projX;
    n.sy = projY;

    // Rotated normal

    var nx0 = lerp(a.nx, b.nx, e);
    var ny0 = lerp(a.ny, b.ny, e);

    var nx1 = nx0 * cY;
    var z1 = -nx0 * sY;
    var ny1 = ny0 * cX - z1 * sX;

    var nl = sqrt(nx1 * nx1 + ny1 * ny1);

    if (nl < 0.001) {
      nx1 = 0;
      ny1 = -1;
      nl = 1;
    }

    n.nx = nx1 / nl;
    n.ny = ny1 / nl;

    // Viewer influence and occasional accents

    var dx = n.x - vx;
    var dy = n.y - vy;

    n.infl = exp(-(dx * dx + dy * dy) / (R * R));

    var activation = noise(i * 0.37, t * 0.22);

    var natural = constrain((activation - 0.64) / 0.16, 0, 1) *
      (0.5 + 0.5 * sin(t * n.accentSpeed + n.accentPhase));

    var selective = noise(i * 0.9, 20);

    var mouseAccent = n.infl * viewerSpeed *
      constrain((selective - 0.45) * 4, 0, 1);

    n.accent = lerp(
      n.accent,
      max(natural, mouseAccent),
      1 - exp(-4 * dt)
    );

  }

}

// ==========================================
// GUIDE CIRCLES
// ==========================================

function drawGuides() {

  var ink = inverted ? 255 : 0;
  var base = min(width, height);

  var A = forms[formIndex];
  var B = forms[nextForm];

  var eG = morphing ? ease(constrain(tt, 0, 1)) : 0;
  var bellG = sin(PI * eG);

  var shrink = 1 - collapseAmount * 0.6 * bellG;

  fill(ink, guideFill * (1 - bellG * 0.5));

  stroke(ink, guideOpacity * (1 - bellG * 0.5));
  strokeWeight(max(0.6, base * guideWeight));

  for (var g = 0; g < GUIDE_SLOTS; g++) {

    var ga = A.guides[g];
    var gb = B.guides[g];

    var cx = lerp(ga.cx, gb.cx, eG) * shrink;
    var cy = lerp(ga.cy, gb.cy, eG) * shrink;
    var rx = lerp(ga.rx, gb.rx, eG) * shrink;
    var ry = lerp(ga.ry, gb.ry, eG) * shrink;
    var rot = lerp(ga.rot, gb.rot, eG);

    if (rx < 0.004 && ry < 0.004) continue;

    var cr = cos(rot);
    var sr = sin(rot);

    beginShape();

    for (var k = 0; k < 56; k++) {

      var a = k / 56 * TWO_PI;

      var ex = cos(a) * rx;
      var ey = sin(a) * ry;

      project(
        cx + ex * cr - ey * sr,
        cy + ex * sr + ey * cr,
        0
      );

      vertex(projX, projY);

    }

    endShape(CLOSE);

  }

}

// ==========================================
// SCALLOPED ARCS
// ==========================================

function drawArcs(t) {

  var ink = inverted ? 255 : 0;
  var base = min(width, height);

  var A = forms[formIndex];
  var B = forms[nextForm];

  noFill();
  strokeWeight(max(0.4, base * arcWeight));

  for (var k = 1; k <= arcLayers; k++) {

    for (var i = 0; i + k < nodeCount; i++) {

      var n1 = nodesArr[i];
      var n2 = nodesArr[i + k];

      var vA = A.pts[i].g === A.pts[i + k].g ? 1 : 0;
      var vB = B.pts[i].g === B.pts[i + k].g ? 1 : 0;

      var e = (n1.e + n2.e) * 0.5;
      var w = vA * (1 - e) + vB * e;

      if (w < 0.03) continue;

      var dx = n2.x - n1.x;
      var dy = n2.y - n1.y;

      var len = sqrt(dx * dx + dy * dy);

      if (len < 0.5) continue;

      var nx = (n1.nx + n2.nx) * 0.5;
      var ny = (n1.ny + n2.ny) * 0.5;

      var nl = sqrt(nx * nx + ny * ny);

      if (nl < 0.001) {
        nx = -dy / len;
        ny = dx / len;
      } else {
        nx /= nl;
        ny /= nl;
      }

      var wave = 1 + sin(t * arcWaveSpeed + i * 0.35) * arcBreathing;
      var infl = max(n1.infl, n2.infl);

      var bulge =
        len * arcBulge * (0.6 + k * 0.45) * wave *
        (1 + infl * viewerSpeed * 2);

      var ox = nx * bulge * 1.33;
      var oy = ny * bulge * 1.33;

      stroke(ink, arcOpacity * w * (1 - 0.15 * k));

      bezier(
        n1.x, n1.y,
        n1.x + ox, n1.y + oy,
        n2.x + ox, n2.y + oy,
        n2.x, n2.y
      );

    }

  }

}

// ==========================================
// STEMS (TRAVEL LINES) AND SPOKES (RADIAL RULERS)
// ==========================================

function drawStems() {

  var ink = inverted ? 255 : 0;
  var base = min(width, height);

  strokeWeight(max(0.6, base * 0.0018));

  for (var i = 0; i < nodeCount; i++) {

    var n = nodesArr[i];

    if (n.bell < 0.04) continue;

    stroke(ink, stemOpacity * n.bell);

    line(n.sx, n.sy, n.x, n.y);

  }

}

function drawSpokes(t) {

  var ink = inverted ? 255 : 0;
  var bg = inverted ? 0 : 255;
  var base = min(width, height);

  var A = forms[formIndex];
  var B = forms[nextForm];

  rectMode(CENTER);

  textFont("monospace");
  textSize(max(5, base * numberSize));
  textAlign(CENTER, CENTER);

  for (var i = 0; i < nodeCount; i += spokeEvery) {

    var n = nodesArr[i];

    var scale = lerp(A.spoke, B.spoke, n.e);

    var L =
      base * spokeLength * scale *
      (0.5 + 0.5 * sin(t * 0.9 + i * 0.7)) *
      (1 + n.infl * 2.2 * (0.4 + viewerSpeed)) *
      (1 - n.bell * 0.3);

    if (L < 1) continue;

    var ex = n.x + n.nx * L;
    var ey = n.y + n.ny * L;

    stroke(ink, arcOpacity * 0.8 * (1 - n.bell * 0.6));
    strokeWeight(max(0.4, base * arcWeight));

    line(n.x, n.y, ex, ey);

    var sz = base * nodeSize * 0.7 * n.s;

    stroke(bg, 255);
    strokeWeight(max(0.6, base * 0.002));

    if (accentNodes) {
      fill(accentColor[0], accentColor[1], accentColor[2]);
    } else {
      fill(ink);
    }

    rect(ex, ey, sz, sz);

    if (showNumbers) {

      var num = round(dist(n.x, n.y, width / 2, height / 2) / base * 80);

      noStroke();
      fill(ink, 230);

      text(
        num,
        ex + n.nx * base * 0.014,
        ey + n.ny * base * 0.014
      );

    }

  }

}

// ==========================================
// NODES
// ==========================================

function drawNodes(t) {

  var ink = inverted ? 255 : 0;
  var bg = inverted ? 0 : 255;
  var base = min(width, height);

  rectMode(CENTER);

  textFont("monospace");
  textSize(max(5, base * numberSize));
  textAlign(CENTER, CENTER);

  for (var i = 0; i < nodeCount; i++) {

    var n = nodesArr[i];

    var sz = base * nodeSize * n.s;

    var pulse = sin(t * n.orbitSpeed + n.orbitPhase);

    if (n.big) {

      var d = sz * accentSize * (0.8 + 0.2 * pulse) * (1 + n.accent * 0.5);

      noStroke();
      fill(ink);
      ellipse(n.x, n.y, d, d);

      var ringD = d * (1 + orbitGap + pulse * orbitBreathing) + base * 0.004;

      noFill();
      stroke(ink, 255);
      strokeWeight(max(0.8, base * 0.004));
      ellipse(n.x, n.y, ringD, ringD);

      if (n.doubleOrbit) {

        var outerD = ringD * (1.35 + sin(t * n.orbitSpeed * 0.65 + n.orbitPhase + PI) * 0.12);

        stroke(ink, 120);
        strokeWeight(max(0.6, base * 0.0025));
        ellipse(n.x, n.y, outerD, outerD);

      }

    } else {

      var s2 = sz * (1 + n.accent * 1.8);

      stroke(bg, 255);
      strokeWeight(max(0.6, base * 0.002));

      if (accentNodes) {
        fill(accentColor[0], accentColor[1], accentColor[2]);
      } else {
        fill(ink);
      }

      rect(n.x, n.y, s2, s2);

    }

    // Numbers on travelling and highlighted nodes

    if (showNumbers && i % 4 === 0 && (n.bell > 0.15 || n.accent > 0.35)) {

      var num = round(dist(n.x, n.y, width / 2, height / 2) / base * 80);

      noStroke();
      fill(ink, 230);

      text(
        num,
        n.x + n.nx * base * 0.016,
        n.y + n.ny * base * 0.016
      );

    }

  }

}

// ==========================================
// CAPTION
// ==========================================

function drawCaption() {

  var ink = inverted ? 255 : 0;
  var base = min(width, height);

  var idx = (morphing && tt > 0.5) ? nextForm : formIndex;

  var label =
    "FIG. " + nf(idx + 1, 2) + " — " + FORM_NAMES[idx];

  noStroke();
  fill(ink, 240);

  textFont("monospace");
  textStyle(BOLD);
  textSize(max(10, base * captionSize));
  textAlign(LEFT, BOTTOM);

  text(label, base * 0.04, height - base * 0.03);

  textSize(max(7, base * 0.02));
  textAlign(RIGHT, BOTTOM);

  text(
    "N = " + nodeCount,
    width - base * 0.04,
    height - base * 0.03
  );

  textStyle(NORMAL);

}

function keyPressed() {
if (key === 's' || key === 'S') {
  saveCanvas('sketch_' + Date.now(), 'png');
}
}
