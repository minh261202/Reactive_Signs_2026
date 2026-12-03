
// Reactive Signs 2026
// GEOMETRIC INTERDEPENDENCE — 02
// Inverted / Reactive Nervous System

// ==========================================
// SETTINGS
// ==========================================

var breathing = 0.15;
var breathingSpeed = 0.9;

var interaction = 2.8;
var interactionRadius = 0.22;
var attraction = 0.28;
var responsiveness = 0.16;
var energyTransfer = 0.045;

var nodeSize = 0.026;
var lineWeight = 0.003;
var particleSize = 0.008;

var nodes = [];
var connections = [];

var time = 0;
var viewerX = 0.5;
var viewerY = 0.5;

var previousX = 0.5;
var previousY = 0.5;
var viewerSpeed = 0;

// ==========================================
// ORIGINAL POSTER FRAMEWORK
// ==========================================

// ---------- Einstellungen zum Herumspielen ----------
const NUM = 650;             // Anzahl Striche («multitudes»)
const STROKE_SIZE = 0.36;    // Länge eines langen Strichs (Anteil der Breite)
const CORE_SIZE = 0.13;      // Grösse vom dichten Kern
const SMOOTHING = 0.05;      // wie träge alles der Person folgt
const IDLE_DELAY = 8000;     // ms ohne Bewegung → «niemand da»
const BRIGHTNESS = 170;      // Deckkraft eines Strichs (0–255)

// Strich-Atlas: 4 Spalten, jede Zelle 256 × 48 px, Strich-Anfang links
const ATLAS_COLS = 4, CELL_W = 256, CELL_H = 48, STROKE_COUNT = 73;

// Drei Formen (links / Mitte / rechts). Jede Form besteht aus «Bursts»:
//   x, y = Position (0..1)   r = Grösse
//   tail = Richtung, in die die Fäden fliessen (Grad, 90 = nach unten)
//   flow = wie stark sie dorthin fliessen (0 = rundherum)
const FORMS = [
  [{ x: 0.5, y: 0.22, r: 0.9, tail: 95, flow: 0.9 }],                 // links: Komet, Fäden fallen nach unten
  [{ x: 0.5, y: 0.45, r: 1.35, tail: 0, flow: 0 }],                   // Mitte: ein grosser, runder Burst
  [{ x: 0.38, y: 0.28, r: 1.0, tail: 60, flow: 0.35 },                // rechts: zwei Bursts wie in der Skizze
  { x: 0.8, y: 0.82, r: 0.75, tail: 240, flow: 0.35 }],
];
const ANCHORS = [1 / 6, 1 / 2, 5 / 6]; // wo im Raum welche Form «wohnt»

let atlas;
let particles = [];
let person = { x: 0.5, near: 0 };
let weights = [0, 1, 0];
let showDebug = false;
let lastMove = -IDLE_DELAY;  // Start: niemand da
let prevX = 0, prevY = 0;

// p5.js 2.0: Bilder werden mit async/await in setup() geladen (preload gibt es nicht mehr)
async function setup() {
  createPosterCanvas();
  prevX = poster.position.x;
  prevY = poster.position.y;
  atlas = await loadImage('strokes.png');
  for (let i = 0; i < NUM; i++) particles.push(new Strand(i));
}

function draw() {

  background(0);

  if (nodes.length === 0) {
    buildSystem();
  }

  time = millis() / 1000;

  updateTracking();
  updateSystem();

  for (var i = 0; i < connections.length; i++) {
    drawConnection(connections[i]);
  }

  for (var j = 0; j < nodes.length; j++) {
    drawNode(nodes[j]);
  }
}

// ==========================================
// GEOMETRIC COMPOSITION
// ==========================================

function buildSystem() {

  // Top anchor

  addNode(0.5, 0, true);

  // First row

  for (var i = 0; i < 6; i++) {
    addNode(0.30 + i * 0.08, 0.167);
  }

  // Side junctions

  addNode(0.25, 0.225);
  addNode(0.75, 0.225);

  // Large middle row

  for (var j = 0; j < 9; j++) {
    addNode(0.10 + j * 0.10, 0.367);
  }

  // First central junction

  addNode(0.5, 0.617);

  // Small middle row

  for (var k = 0; k < 5; k++) {
    addNode(0.30 + k * 0.10, 0.692);
  }

  // Second central junction

  addNode(0.5, 0.775);

  // Bottom anchors

  for (var l = 0; l < 11; l++) {
    addNode(0.05 + l * 0.09, 1, true);
  }

  // ========================================
  // CONNECTIONS
  // ========================================

  for (var a = 1; a <= 6; a++) {
    connect(0, a);
  }

  connect(1, 7);
  connect(2, 7);
  connect(3, 7);

  connect(4, 8);
  connect(5, 8);
  connect(6, 8);

  for (var b = 9; b <= 13; b++) {
    connect(7, b);
  }

  for (var c = 13; c <= 17; c++) {
    connect(8, c);
  }

  for (var d = 9; d <= 17; d++) {
    connect(d, 18);
  }

  for (var e = 19; e <= 23; e++) {
    connect(18, e);
    connect(e, 24);
  }

  for (var f = 25; f <= 35; f++) {
    connect(24, f);
  }
}

// ==========================================
// CREATE NODES
// ==========================================

function addNode(x, y, fixed) {

  nodes.push({

    homeX: x,
    homeY: y,

    x: x,
    y: y,

    vx: 0,
    vy: 0,

    fixed: fixed || false,

    energy: 0,
    nextEnergy: 0,

    phase: random(TWO_PI),
    speed: random(0.85, 1.15),

    scale: 1

  });
}

// ==========================================
// CREATE CONNECTIONS
// ==========================================

function connect(a, b) {

  connections.push({

    a: a,
    b: b,

    flow: random(),
    speed: random(0.06, 0.15)

  });
}

// ==========================================
// POSTER TRACKING + MOUSE VELOCITY
// ==========================================

function updateTracking() {

  var tx = mouseX / max(1, width);
  var ty = mouseY / max(1, height);

  // Original exhibition tracking.
  // The poster library provides mouse fallback.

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

  tx = constrain(tx, 0, 1);
  ty = constrain(ty, 0, 1);

  // Measure how quickly the viewer moves

  var dt = max(0.001, min(deltaTime / 1000, 0.05));

  var speed = dist(
    tx, ty,
    previousX, previousY
  ) / dt;

  viewerSpeed = lerp(
    viewerSpeed,
    constrain(speed * 0.35, 0, 1),
    0.20
  );

  previousX = tx;
  previousY = ty;

  // Faster tracking response

  viewerX = lerp(
    viewerX,
    tx,
    responsiveness
  );

  viewerY = lerp(
    viewerY,
    ty,
    responsiveness
  );
}

// ==========================================
// INTERDEPENDENT ENERGY SYSTEM
// ==========================================

function updateSystem() {

  var dt = min(deltaTime / 1000, 0.05);
  var step = dt * 60;

  // Local interaction

  for (var i = 0; i < nodes.length; i++) {

    var n = nodes[i];

    var dx = viewerX - n.x;
    var dy = viewerY - n.y;

    var influence = exp(

      -(dx * dx + dy * dy) /

      (interactionRadius * interactionRadius)

    );

    // Fast movement creates stronger impulses

    var targetEnergy = influence *

      (0.55 + viewerSpeed * 1.8);

    n.nextEnergy = lerp(

      n.energy,

      targetEnergy,

      1 - exp(-3.5 * dt)

    );
  }

  // Transfer energy through the actual network

  for (var j = 0; j < connections.length; j++) {

    var edge = connections[j];

    var a = nodes[edge.a];
    var b = nodes[edge.b];

    var exchange =

      (b.energy - a.energy) *

      energyTransfer * min(step, 1);

    a.nextEnergy += exchange;
    b.nextEnergy -= exchange;
  }

  // ========================================
  // ELASTIC MOVEMENT
  // ========================================

  for (var k = 0; k < nodes.length; k++) {

    var node = nodes[k];

    node.energy = constrain(
      node.nextEnergy, 0, 1
    );

    // Circular breathing

    var pulse = sin(

      time * breathingSpeed *
      node.speed + node.phase

    );

    var targetScale =

      1 +

      pulse * breathing +

      node.energy * interaction;

    node.scale = lerp(

      node.scale,

      targetScale,

      1 - exp(-10 * dt)

    );

    // Keep top and bottom anchored

    if (node.fixed) {

      node.x = node.homeX;
      node.y = node.homeY;

      continue;
    }

    // Distance to viewer

    var mx = viewerX - node.homeX;
    var my = viewerY - node.homeY;

    var localInfluence = exp(

      -(mx * mx + my * my) /

      (interactionRadius * interactionRadius)

    );

    // Slow independent breathing

    var expansion =

      1 +

      sin(time * 0.8 - node.homeY * 8) * 0.035 +

      node.energy * 0.12;

    // Pull the structure towards the viewer

    var targetX =

      0.5 +

      (node.homeX - 0.5) * expansion +

      mx * localInfluence * attraction *
      (1 + viewerSpeed);

    var targetY =

      node.homeY +

      my * localInfluence * attraction *
      (1 + viewerSpeed) * 0.6;

    // Elastic spring physics

    var spring = 0.065;
    var damping = 0.78;

    var substeps = max(1, ceil(step));
    var h = step / substeps;

    for (var s = 0; s < substeps; s++) {

      node.vx += (targetX - node.x) * spring * h;
      node.vy += (targetY - node.y) * spring * h;

      node.vx *= pow(damping, h);
      node.vy *= pow(damping, h);

      node.x += node.vx * h;
      node.y += node.vy * h;
    }

    node.x = constrain(node.x, 0.025, 0.975);
    node.y = constrain(node.y, 0.025, 0.975);
  }
}

// ==========================================
// WHITE GEOMETRIC CONNECTIONS
// ==========================================

function drawConnection(edge) {

  var a = nodes[edge.a];
  var b = nodes[edge.b];

  var ax = a.x * width;
  var ay = a.y * height;

  var bx = b.x * width;
  var by = b.y * height;

  var energy = (a.energy + b.energy) / 2;

  var distanceY = by - ay;

  // Clean vertical tangents

  var curvature = 0.5;

  var cx1 = ax;
  var cy1 = ay + distanceY * curvature;

  var cx2 = bx;
  var cy2 = by - distanceY * curvature;

  noFill();
  stroke(255);

  // Activated connections become thicker

  strokeWeight(

    max(
      0.8,
      min(width, height) * lineWeight
    ) *

    (1 + energy * 2.5)

  );

  bezier(

    ax, ay,

    cx1, cy1,

    cx2, cy2,

    bx, by

  );

  // ========================================
  // TRAVELLING ENERGY PARTICLES
  // ========================================

  var dt = min(deltaTime / 1000, 0.05);

  edge.flow +=

    edge.speed *

    dt *

    (1 + energy * 8 + viewerSpeed * 3);

  edge.flow = edge.flow % 1;

  noStroke();
  fill(255);

  // More particles on activated connections

  var count = 1 + floor(energy * 3);

  for (var i = 0; i < count; i++) {

    var t = (edge.flow + i / count) % 1;

    var px = bezierPoint(
      ax, cx1, cx2, bx, t
    );

    var py = bezierPoint(
      ay, cy1, cy2, by, t
    );

    var size =

      min(width, height) *

      particleSize *

      (1 + energy * 1.8);

    circle(
      px,
      py,
      max(1, size)
    );
  }
}

// ==========================================
// PERFECTLY ROUND WHITE CIRCLES
// ==========================================

function drawNode(node) {

  var x = node.x * width;
  var y = node.y * height;

  var diameter =

    min(width, height) *

    nodeSize *

    node.scale;

  noStroke();
  fill(255);

  circle(x, y, diameter);
}

function keyPressed() {
  if (key === 'd') showDebug = !showDebug;
  if (key === 's') saveCanvas('multitudes', 'png');
}

function windowResized() {
  resizeCanvas(...posterCanvasSize());
}