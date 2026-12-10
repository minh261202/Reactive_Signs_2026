
// REACTIVE SIGNS 2026
// INTERDEPENDENCE — COLLECTIVE RESONANCE

var rsNodes = [];
var rsLinks = [];
var rsTime = 0;

var rsX = 0.5;
var rsY = 0.5;
var rsLastX = 0.5;
var rsLastY = 0.5;

var rsMovement = 0;
var rsHarmony = 0;
var rsMemory = 0;

// ==========================================
// SETTINGS
// ==========================================

var rsInteraction = 0.24;
var rsBreathing = 0.018;
var rsSensitivity = 35;
var rsTransmission = 0.045;
var rsMemoryDecay = 0.997;

var rsShowNumbers = true;
var rsShowMembranes = true;
var rsShowSignals = true;

// ==========================================
// REQUIRED POSTER SETUP
// ==========================================

function setup() {
  createPosterCanvas();
}

function draw() {

  background(0);

  if (width <= 0 || height <= 0) return;

  if (rsNodes.length === 0) {
    rsInitialize();
  }

  rsTime = millis() * 0.001;

  rsTracking();
  rsUpdate();

  if (rsShowMembranes) {
    rsMembranes();
  }

  rsStrings();
  rsParticles();

}

// ==========================================
// ORIGINAL COMPOSITION
// ==========================================

function rsInitialize() {

  var positions = [

    [0.50, 0.035],
    [0.19, 0.055],
    [0.81, 0.055],

    [0.26, 0.125],
    [0.74, 0.125],

    [0.38, 0.11],
    [0.50, 0.12],
    [0.62, 0.11],

    [0.39, 0.19],
    [0.61, 0.19],

    [0.39, 0.25],
    [0.61, 0.25],

    [0.50, 0.32],

    [0.055, 0.21],
    [0.945, 0.21],

    [0.30, 0.37],
    [0.70, 0.37],

    [0.36, 0.39],
    [0.64, 0.39],

    [0.50, 0.47],

    [0.08, 0.47],
    [0.92, 0.47],

    [0.14, 0.535],
    [0.86, 0.535],

    [0.31, 0.54],
    [0.69, 0.54],

    [0.40, 0.57],
    [0.60, 0.57],

    [0.50, 0.60],
    [0.50, 0.645],

    [0.39, 0.69],
    [0.61, 0.69],

    [0.25, 0.72],
    [0.75, 0.72],

    [0.32, 0.745],
    [0.68, 0.745],

    [0.39, 0.745],
    [0.61, 0.745],

    [0.21, 0.83],
    [0.79, 0.83],

    [0.50, 0.815],

    [0.47, 0.86],
    [0.53, 0.86],

    [0.44, 0.90],
    [0.56, 0.90],

    [0.21, 0.94],
    [0.79, 0.94],

    [0.055, 0.98],
    [0.945, 0.98],

    [0.50, 0.95]

  ];

  for (var i = 0; i < positions.length; i++) {

    rsNodes.push({

      hx: positions[i][0],
      hy: positions[i][1],

      x: positions[i][0] * width,
      y: positions[i][1] * height,

      vx: 0,
      vy: 0,

      phase: i * 1.618,

      energy: 0,
      memory: 0,

      size: 0.7 + (i % 5) * 0.13

    });

  }

  var edges = [

    [0,1], [0,2],
    [1,3], [2,4],

    [3,8], [8,10],
    [4,9], [9,11],

    [5,6], [6,7],
    [6,10], [6,11],

    [10,12], [11,12],
    [12,19],

    [15,17], [17,19],
    [16,18], [18,19],

    [20,19], [21,19],
    [22,19], [23,19],

    [19,24], [19,25],
    [24,26], [25,27],

    [26,28], [27,28],
    [26,29], [27,29],
    [28,29],

    [29,30], [29,31],

    [30,36], [31,37],
    [32,34], [33,35],

    [34,36], [35,37],
    [34,38], [35,39],

    [36,40], [37,40],

    [38,45], [39,46],

    [40,41], [40,42],
    [41,43], [42,44],
    [41,42],

    [43,45], [44,46],

    [45,47], [46,48],

    [43,49], [44,49]

  ];

  for (var j = 0; j < edges.length; j++) {

    rsAddLink(
      edges[j][0],
      edges[j][1],
      false,
      Math.sin(j * 2.3) * 0.13
    );

  }

  rsAddLink(0, 1, true, 0.45);
  rsAddLink(0, 2, true, -0.45);

  rsAddLink(1, 13, true, 0.35);
  rsAddLink(2, 14, true, -0.35);

  rsAddLink(13, 20, true, 0.45);
  rsAddLink(14, 21, true, -0.45);

  rsAddLink(10, 15, true, 0.65);
  rsAddLink(11, 16, true, -0.65);

  rsAddLink(20, 22, true, 0.4);
  rsAddLink(21, 23, true, -0.4);

  rsAddLink(22, 47, true, 0.35);
  rsAddLink(23, 48, true, -0.35);

  rsAddLink(24, 32, true, 0.4);
  rsAddLink(25, 33, true, -0.4);

  rsAddLink(32, 47, true, 0.3);
  rsAddLink(33, 48, true, -0.3);

}

function rsAddLink(a, b, dashed, bend) {

  if (!rsNodes[a] || !rsNodes[b]) return;

  rsLinks.push({

    a: a,
    b: b,
    dashed: dashed,
    bend: bend,

    phase: rsLinks.length * 0.73,

    signal: (rsLinks.length * 0.137) % 1

  });

}

// ==========================================
// TRACKING AND MOVEMENT DETECTION
// ==========================================

function rsTracking() {

  var tx = mouseX / width;
  var ty = mouseY / height;

  if (typeof poster !== "undefined") {

    if (poster && poster.posNormal) {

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

  tx = Math.max(0, Math.min(1, tx));
  ty = Math.max(0, Math.min(1, ty));

  var dx = tx - rsLastX;
  var dy = ty - rsLastY;

  var speed = Math.sqrt(dx * dx + dy * dy);

  var targetMovement = Math.min(
    1,
    speed * rsSensitivity
  );

  rsMovement +=
    (targetMovement - rsMovement) * 0.12;

  rsLastX = tx;
  rsLastY = ty;

  rsX += (tx - rsX) * 0.10;
  rsY += (ty - rsY) * 0.10;

  // Stillness gradually creates harmony.

  if (rsMovement < 0.035) {

    rsHarmony +=
      (1 - rsHarmony) * 0.0025;

  } else {

    rsHarmony *= 0.975;

  }

  // The system remembers movement.

  rsMemory = Math.max(
    rsMemory * rsMemoryDecay,
    rsMovement
  );

}

// ==========================================
// COLLECTIVE PHYSICS
// ==========================================

function rsUpdate() {

  var unit = Math.min(width, height);

  var mx = rsX * width;
  var my = rsY * height;

  var incoming = [];
  var counts = [];
  var forcesX = [];
  var forcesY = [];
  var nextEnergy = [];

  for (var i = 0; i < rsNodes.length; i++) {

    incoming[i] = 0;
    counts[i] = 0;
    forcesX[i] = 0;
    forcesY[i] = 0;

  }

  // Every connection transmits energy
  // and physical tension.

  for (var j = 0; j < rsLinks.length; j++) {

    var e = rsLinks[j];

    var a = rsNodes[e.a];
    var b = rsNodes[e.b];

    incoming[e.a] += b.energy;
    incoming[e.b] += a.energy;

    counts[e.a]++;
    counts[e.b]++;

    var dx = b.x - a.x;
    var dy = b.y - a.y;

    var d = Math.max(
      1,
      Math.sqrt(dx * dx + dy * dy)
    );

    var homeDX = (b.hx - a.hx) * width;
    var homeDY = (b.hy - a.hy) * height;

    var rest = Math.sqrt(
      homeDX * homeDX +
      homeDY * homeDY
    );

    var tension = (d - rest) * 0.003;

    forcesX[e.a] += dx / d * tension;
    forcesY[e.a] += dy / d * tension;

    forcesX[e.b] -= dx / d * tension;
    forcesY[e.b] -= dy / d * tension;

  }

  // Calculate new energy simultaneously.

  for (var k = 0; k < rsNodes.length; k++) {

    var n = rsNodes[k];

    var dx = n.x - mx;
    var dy = n.y - my;

    var d = Math.sqrt(dx * dx + dy * dy);

    var influence = Math.exp(
      -d * d / Math.pow(unit * 0.30, 2)
    );

    var received =
      incoming[k] / Math.max(1, counts[k]);

    var excitation =
      influence * rsMovement * 0.18;

    nextEnergy[k] = Math.max(
      0,
      Math.min(
        1,
        n.energy * 0.994 +
        (received - n.energy) *
        rsTransmission +
        excitation
      )
    );

  }

  // Update particles.

  for (var k = 0; k < rsNodes.length; k++) {

    var n = rsNodes[k];

    n.energy = nextEnergy[k];

    n.memory = Math.max(
      n.memory * rsMemoryDecay,
      n.energy
    );

    var dx = n.x - mx;
    var dy = n.y - my;

    var d = Math.sqrt(dx * dx + dy * dy);

    var influence = Math.exp(
      -d * d / Math.pow(unit * 0.35, 2)
    );

    // Individual rhythms slowly synchronize.

    var individual = Math.sin(
      rsTime * 1.1 + n.phase
    );

    var collective = Math.sin(
      rsTime * 0.85
    );

    var breath =
      individual * (1 - rsHarmony) +
      collective * rsHarmony;

    var targetX =
      n.hx * width +
      breath * unit * rsBreathing;

    var targetY =
      n.hy * height +
      Math.cos(rsTime * 0.7 + n.phase) *
      unit * rsBreathing *
      (1 - rsHarmony * 0.7);

    // Collective expansion.

    targetX +=
      (n.hx - 0.5) *
      width *
      collective *
      rsHarmony * 0.065;

    targetY +=
      (n.hy - 0.5) *
      height *
      collective *
      rsHarmony * 0.035;

    // Movement creates local disturbance.

    var force =
      influence *
      rsMovement *
      unit *
      rsInteraction;

    targetX +=
      dx / Math.max(1, d) * force;

    targetY +=
      dy / Math.max(1, d) * force;

    // Spring-like movement.

    n.vx += (targetX - n.x) * 0.012;
    n.vy += (targetY - n.y) * 0.012;

    n.vx += forcesX[k];
    n.vy += forcesY[k];

    n.vx *= 0.88;
    n.vy *= 0.88;

    n.x += n.vx;
    n.y += n.vy;

    var margin = unit * 0.025;

    n.x = Math.max(
      margin,
      Math.min(width - margin, n.x)
    );

    n.y = Math.max(
      margin,
      Math.min(height - margin, n.y)
    );

  }

}

// ==========================================
// ORGANIC MEMBRANES
// ==========================================

function rsMembranes() {

  var unit = Math.min(width, height);

  noFill();

  stroke(
    255,
    140 + rsHarmony * 100
  );

  strokeWeight(
    Math.max(
      0.8,
      unit * (0.0025 + rsHarmony * 0.002)
    )
  );

  rsContour([

    [0.50, 0.045],
    [0.62, 0.095],
    [0.74, 0.045],
    [0.86, 0.075],
    [0.89, 0.15],
    [0.79, 0.215],
    [0.74, 0.27],
    [0.61, 0.25],
    [0.50, 0.205],
    [0.39, 0.25],
    [0.26, 0.27],
    [0.21, 0.215],
    [0.11, 0.15],
    [0.14, 0.075],
    [0.26, 0.045],
    [0.38, 0.095]

  ], 0);

  rsContour([

    [0.50, 0.72],
    [0.61, 0.68],
    [0.69, 0.71],
    [0.79, 0.77],
    [0.84, 0.85],
    [0.81, 0.94],
    [0.66, 0.98],
    [0.50, 0.91],
    [0.34, 0.98],
    [0.19, 0.94],
    [0.16, 0.85],
    [0.21, 0.77],
    [0.31, 0.71],
    [0.39, 0.68]

  ], 3);

}

function rsContour(points, phase) {

  var unit = Math.min(width, height);
  var animated = [];

  for (var i = 0; i < points.length; i++) {

    var x = points[i][0] * width;
    var y = points[i][1] * height;

    // Membranes follow nearby particles.

    var offsetX = 0;
    var offsetY = 0;
    var total = 0;
    var energy = 0;

    for (var j = 0; j < rsNodes.length; j++) {

      var n = rsNodes[j];

      var hx = n.hx * width;
      var hy = n.hy * height;

      var dx = x - hx;
      var dy = y - hy;

      var weight = Math.exp(
        -(dx * dx + dy * dy) /
        Math.pow(unit * 0.24, 2)
      );

      offsetX += (n.x - hx) * weight;
      offsetY += (n.y - hy) * weight;

      energy += n.energy * weight;

      total += weight;

    }

    x += offsetX / Math.max(1, total);
    y += offsetY / Math.max(1, total);

    energy /= Math.max(1, total);

    var breath =
      Math.sin(rsTime * 0.85 + phase);

    var localBreath =
      Math.sin(rsTime * 1.1 + i * 0.7);

    var motion =
      localBreath * (1 - rsHarmony) +
      breath * rsHarmony;

    x += motion * unit *
      (0.012 + energy * 0.025);

    y += Math.cos(
      rsTime * 0.8 + i * 0.8 + phase
    ) * unit * 0.012;

    animated.push({ x: x, y: y });

  }

  var count = animated.length;

  for (var j = 0; j < count; j++) {

    var p0 = animated[(j - 1 + count) % count];
    var p1 = animated[j];
    var p2 = animated[(j + 1) % count];
    var p3 = animated[(j + 2) % count];

    var c = [

      p1.x, p1.y,

      p1.x + (p2.x - p0.x) / 6,
      p1.y + (p2.y - p0.y) / 6,

      p2.x - (p3.x - p1.x) / 6,
      p2.y - (p3.y - p1.y) / 6,

      p2.x, p2.y

    ];

    rsDrawCurve(c, false);

  }

}

// ==========================================
// STRING GEOMETRY
// ==========================================

function rsCurve(e) {

  var a = rsNodes[e.a];
  var b = rsNodes[e.b];

  var dx = b.x - a.x;
  var dy = b.y - a.y;

  var d = Math.max(
    1,
    Math.sqrt(dx * dx + dy * dy)
  );

  var nx = -dy / d;
  var ny = dx / d;

  var energy = (a.energy + b.energy) * 0.5;

  var bend =
    e.bend * Math.min(d, width);

  bend *=
    1 + Math.sin(
      rsTime * 1.2 + e.phase
    ) * (0.15 + energy * 0.5);

  return [

    a.x, a.y,

    a.x + dx * 0.30 + nx * bend,
    a.y + dy * 0.30 + ny * bend,

    a.x + dx * 0.70 + nx * bend,
    a.y + dy * 0.70 + ny * bend,

    b.x, b.y

  ];

}

// ==========================================
// SAFE MANUAL CURVE CALCULATIONS
// ==========================================

function rsPoint(c, t) {

  var u = 1 - t;

  return {

    x:
      u*u*u*c[0] +
      3*u*u*t*c[2] +
      3*u*t*t*c[4] +
      t*t*t*c[6],

    y:
      u*u*u*c[1] +
      3*u*u*t*c[3] +
      3*u*t*t*c[5] +
      t*t*t*c[7]

  };

}

function rsDrawCurve(c, dashed) {

  var segments = 32;
  var previous = rsPoint(c, 0);

  for (var i = 1; i <= segments; i++) {

    var current = rsPoint(c, i / segments);

    if (
      !dashed ||
      Math.floor((i - 1) / 2) % 2 === 0
    ) {

      line(
        previous.x,
        previous.y,
        current.x,
        current.y
      );

    }

    previous = current;

  }

}

// ==========================================
// ORGANIC STRING ENVELOPES
// ==========================================

function rsEnvelope(c, amount, phase) {

  var unit = Math.min(width, height);

  var left = null;
  var right = null;

  noFill();

  stroke(255, 100 + amount * 140);

  strokeWeight(
    Math.max(0.7, unit * 0.002)
  );

  for (var i = 0; i <= 24; i++) {

    var t = i / 24;

    var p = rsPoint(c, t);

    var q = rsPoint(
      c,
      Math.min(1, t + 0.005)
    );

    var dx = q.x - p.x;
    var dy = q.y - p.y;

    var d = Math.max(
      0.001,
      Math.sqrt(dx * dx + dy * dy)
    );

    var envelope =
      Math.pow(Math.sin(t * Math.PI), 1.5);

    var bulge =
      0.65 +
      Math.sin(
        t * 10 + rsTime * 1.2 + phase
      ) * 0.35;

    var radius =
      unit * 0.045 *
      amount * envelope * bulge;

    var a = {

      x: p.x - dy / d * radius,
      y: p.y + dx / d * radius

    };

    var b = {

      x: p.x + dy / d * radius,
      y: p.y - dx / d * radius

    };

    if (left && right) {

      line(left.x, left.y, a.x, a.y);
      line(right.x, right.y, b.x, b.y);

    }

    left = a;
    right = b;

  }

}

// ==========================================
// STRINGS AND TRANSMISSION
// ==========================================

function rsStrings() {

  var unit = Math.min(width, height);

  for (var i = 0; i < rsLinks.length; i++) {

    var e = rsLinks[i];

    var a = rsNodes[e.a];
    var b = rsNodes[e.b];

    var c = rsCurve(e);

    var energy =
      (a.energy + b.energy) * 0.5;

    var memory =
      (a.memory + b.memory) * 0.5;

    noFill();

    stroke(
      255,
      Math.min(
        255,
        110 + energy * 145 +
        rsHarmony * 65
      )
    );

    strokeWeight(
      Math.max(
        0.7,
        unit * (0.002 + energy * 0.003)
      )
    );

    rsDrawCurve(c, e.dashed);

    // Only selected strings develop
    // organic outlines.

    var pulse = Math.sin(
      rsTime * 0.65 + e.phase
    );

    var envelope = Math.max(
      0,
      energy * 0.8 +
      rsHarmony * 0.5 +
      pulse * 0.25 - 0.25
    );

    if (
      !e.dashed &&
      i % 5 === 0 &&
      envelope > 0.05
    ) {

      rsEnvelope(
        c,
        Math.min(1, envelope),
        e.phase
      );

    }

    // Signals accelerate when excited.

    e.signal +=
      0.0015 +
      energy * 0.009 +
      rsHarmony * 0.002;

    e.signal %= 1;

    if (
      rsShowSignals &&
      (i % 3 === 0 || energy > 0.22)
    ) {

      var direction =
        a.energy >= b.energy ? 1 : -1;

      var progress =
        direction === 1 ?
        e.signal : 1 - e.signal;

      noStroke();

      for (var k = 7; k >= 0; k--) {

        var t =
          progress -
          k * 0.012 * direction;

        if (t < 0 || t > 1) continue;

        var p = rsPoint(c, t);

        fill(
          255,
          (1 - k / 8) *
          (100 + energy * 155)
        );

        var size =
          unit *
          (0.006 + energy * 0.012);

        circle(p.x, p.y, size);

      }

    }

    // Small scientific annotations.

    if (
      rsShowNumbers &&
      i % 7 === 0 &&
      typeof text === "function" &&
      typeof textSize === "function"
    ) {

      var p = rsPoint(c, 0.42);

      noStroke();
      fill(255, 100 + memory * 140);

      textSize(
        Math.max(7, unit * 0.017)
      );

      text(
        energy.toFixed(2),
        p.x + unit * 0.012,
        p.y - unit * 0.012
      );

    }

  }

}

// ==========================================
// LIVING PARTICLES
// ==========================================

function rsParticles() {

  var unit = Math.min(width, height);

  for (var i = 0; i < rsNodes.length; i++) {

    var n = rsNodes[i];

    var individual = Math.sin(
      rsTime * 1.4 + n.phase
    );

    var collective = Math.sin(
      rsTime * 0.85
    );

    var breath =
      individual * (1 - rsHarmony) +
      collective * rsHarmony;

    var d =
      unit * 0.028 *
      n.size *
      (1 + breath * 0.16) *
      (1 + n.energy * 0.9);

    // Memory creates selective depth.

    var glow = Math.max(
      n.memory * 0.65,
      Math.pow(
        Math.max(
          0,
          Math.sin(rsTime * 0.7 + n.phase)
        ),
        10
      ) * 0.4
    );

    if (i % 4 === 0 || n.energy > 0.45) {

      noStroke();

      for (var j = 7; j >= 1; j--) {

        fill(255, glow * 9);

        var halo =
          d + j * unit * 0.009;

        circle(n.x, n.y, halo);

      }

    }

    // Central nuclei.

    if (i === 19 || i === 6) {

      var hub =
        d * (i === 19 ? 4.5 : 2.8);

      fill(0);
      stroke(255);

      strokeWeight(
        Math.max(1, unit * 0.003)
      );

      circle(n.x, n.y, hub);

      noFill();
      stroke(255, 130);

      circle(
        n.x,
        n.y,
        hub * (1.18 + rsHarmony * 0.12)
      );

      noStroke();
      fill(255);

      circle(n.x, n.y, d);

    } else {

      stroke(255);

      strokeWeight(
        Math.max(0.8, unit * 0.002)
      );

      if (i % 3 === 0 || n.energy > 0.3) {
        fill(255);
      } else {
        fill(0);
      }

      circle(n.x, n.y, d);

    }

    // Rings represent stored energy.

    if (
      i % 4 === 0 ||
      n.energy > 0.35
    ) {

      noFill();

      stroke(
        255,
        130 + n.memory * 125
      );

      strokeWeight(
        Math.max(0.6, unit * 0.0015)
      );

      circle(
        n.x,
        n.y,
        d * (1.65 + n.energy * 0.6)
      );

    }

    // Expanding resonance rings.

    if (n.energy > 0.25) {

      var ripple =
        (rsTime * 0.5 + n.phase) % 1;

      noFill();

      stroke(
        255,
        (1 - ripple) *
        n.energy * 160
      );

      circle(
        n.x,
        n.y,
        d + ripple * unit * 0.13
      );

    }

    // Node identifiers.

    if (
      rsShowNumbers &&
      i % 2 === 0 &&
      typeof text === "function" &&
      typeof textSize === "function"
    ) {

      noStroke();
      fill(255, 180);

      textSize(
        Math.max(7, unit * 0.018)
      );

      text(
        i < 10 ? "0" + i : String(i),
        n.x + d * 0.9,
        n.y - d * 0.7
      );

    }

  }

}

function keyPressed() {
if (key === 's' || key === 'S') {
  saveCanvas('sketch_' + Date.now(), 'png');
}
}