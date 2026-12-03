
 // REACTIVE SIGNS 2026
 // INTERDEPENDENCE — BACKPROPAGATION

var rsNodes = [];
var rsLinks = [];
var rsLayers = [];
var rsTime = 0;

var rsX = 0.5;
var rsY = 0.5;
var rsLastX = 0.5;
var rsLastY = 0.5;

var rsMovement = 0;
var rsHarmony = 0;
var rsMemory = 0;
var rsLoss = 0;

// ==========================================
// SETTINGS
// ==========================================

var rsInteraction = 0.18;
var rsBreathing = 0.012;
var rsSensitivity = 35;
var rsLearningRate = 0.025;
var rsMemoryDecay = 0.997;

var rsShowNumbers = true;
var rsShowMembranes = true;
var rsShowSignals = true;
var rsShowFeedback = true;

// ==========================================
// POSTER SETUP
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
  rsForward();
  rsBackward();
  rsUpdate();

  if (rsShowMembranes) {
    rsMembranes();
  }

  rsStrings();
  rsParticles();

}

// ==========================================
// NETWORK COMPOSITION
// ==========================================

function rsInitialize() {

  var layers = [

    [
      [0.14, 0.065],
      [0.32, 0.045],
      [0.50, 0.075],
      [0.68, 0.045],
      [0.86, 0.065]
    ],

    [
      [0.08, 0.19],
      [0.25, 0.17],
      [0.40, 0.22],
      [0.60, 0.22],
      [0.75, 0.17],
      [0.92, 0.19]
    ],

    [
      [0.19, 0.32],
      [0.35, 0.36],
      [0.50, 0.30],
      [0.65, 0.36],
      [0.81, 0.32]
    ],

    [
      [0.08, 0.48],
      [0.27, 0.45],
      [0.42, 0.51],
      [0.58, 0.51],
      [0.73, 0.45],
      [0.92, 0.48]
    ],

    [
      [0.17, 0.63],
      [0.34, 0.60],
      [0.50, 0.66],
      [0.66, 0.60],
      [0.83, 0.63]
    ],

    [
      [0.12, 0.78],
      [0.30, 0.75],
      [0.43, 0.80],
      [0.57, 0.80],
      [0.70, 0.75],
      [0.88, 0.78]
    ],

    [
      [0.22, 0.93],
      [0.40, 0.91],
      [0.60, 0.91],
      [0.78, 0.93]
    ]

  ];

  for (var l = 0; l < layers.length; l++) {

    var ids = [];

    for (var j = 0; j < layers[l].length; j++) {

      var p = layers[l][j];
      var id = rsNodes.length;

      rsNodes.push({

        hx: p[0],
        hy: p[1],

        x: p[0] * width,
        y: p[1] * height,

        vx: 0,
        vy: 0,

        layer: l,
        phase: id * 1.618,

        activation: 0.5,
        error: 0,
        energy: 0,
        memory: 0,

        bias: Math.sin(id * 1.7) * 0.1,

        size: 0.7 + (id % 5) * 0.12

      });

      ids.push(id);

    }

    rsLayers.push(ids);

  }

  // Dense connections between adjacent layers.

  for (var l = 0; l < rsLayers.length - 1; l++) {

    var current = rsLayers[l];
    var next = rsLayers[l + 1];

    for (var a = 0; a < current.length; a++) {

      for (var b = 0; b < next.length; b++) {

        rsAddLink(current[a], next[b]);

      }

    }

  }

}

function rsAddLink(a, b) {

  var id = rsLinks.length;

  rsLinks.push({

    a: a,
    b: b,

    weight: Math.sin(id * 2.31) * 0.7,

    gradient: 0,

    bend: Math.sin(id * 1.73) * 0.11,

    phase: id * 0.73,

    signal: (id * 0.137) % 1,

    feedback: (id * 0.217) % 1

  });

}

// ==========================================
// VIEWER TRACKING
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

  tx = rsClamp(tx, 0, 1);
  ty = rsClamp(ty, 0, 1);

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

  // Stillness allows the system to settle.

  if (rsMovement < 0.035) {

    rsHarmony +=
      (1 - rsHarmony) * 0.003;

  } else {

    rsHarmony *= 0.975;

  }

  rsMemory = Math.max(
    rsMemory * rsMemoryDecay,
    rsMovement
  );

}

// ==========================================
// FORWARD PROPAGATION
// ==========================================

function rsForward() {

  var inputs = rsLayers[0];

  // Viewer position becomes the input.

  for (var i = 0; i < inputs.length; i++) {

    var n = rsNodes[inputs[i]];

    var dx = n.hx - rsX;

    var influence = Math.exp(
      -dx * dx / 0.045
    );

    n.activation = rsClamp(

      0.15 +
      influence * 0.65 +
      Math.sin(rsTime * 0.8 + n.phase) * 0.08 +
      rsMovement * 0.12,

      0,
      1

    );

  }

  // Activation travels through each layer.

  for (var l = 1; l < rsLayers.length; l++) {

    for (var j = 0; j < rsLayers[l].length; j++) {

      var id = rsLayers[l][j];
      var n = rsNodes[id];

      var sum = n.bias;

      for (var k = 0; k < rsLinks.length; k++) {

        var e = rsLinks[k];

        if (e.b === id) {

          sum +=
            rsNodes[e.a].activation *
            e.weight;

        }

      }

      n.activation = rsSigmoid(sum);

    }

  }

}

// ==========================================
// BACKPROPAGATION
// ==========================================

function rsBackward() {

  var last = rsLayers.length - 1;
  var outputs = rsLayers[last];

  rsLoss = 0;

  // Compare output with a changing target.

  for (var i = 0; i < outputs.length; i++) {

    var n = rsNodes[outputs[i]];

    var dx = n.hx - rsX;

    var target = rsClamp(

      0.25 +
      Math.exp(-dx * dx / 0.08) * 0.45 +
      (rsY - 0.5) * 0.2 +
      rsMovement * Math.sin(n.phase) * 0.15,

      0.05,
      0.95

    );

    var difference = target - n.activation;

    n.error =
      difference *
      n.activation *
      (1 - n.activation);

    rsLoss += difference * difference * 0.5;

  }

  rsLoss /= outputs.length;

  // Error travels backwards through the network.

  for (var l = last - 1; l >= 0; l--) {

    for (var j = 0; j < rsLayers[l].length; j++) {

      var id = rsLayers[l][j];
      var n = rsNodes[id];

      var error = 0;

      for (var k = 0; k < rsLinks.length; k++) {

        var e = rsLinks[k];

        if (e.a === id) {

          error +=
            e.weight *
            rsNodes[e.b].error;

        }

      }

      n.error =
        error *
        n.activation *
        (1 - n.activation);

    }

  }

  // Every connection adjusts its weight.

  for (var i = 0; i < rsLinks.length; i++) {

    var e = rsLinks[i];

    var a = rsNodes[e.a];
    var b = rsNodes[e.b];

    e.gradient = a.activation * b.error;

    e.weight +=
      rsLearningRate *
      e.gradient *
      (1 + rsMovement * 2);

    e.weight = rsClamp(e.weight, -2, 2);

  }

  for (var i = 0; i < rsNodes.length; i++) {

    var n = rsNodes[i];

    if (n.layer > 0) {

      n.bias += rsLearningRate * n.error;

    }

  }

}

// ==========================================
// ORGANIC NETWORK PHYSICS
// ==========================================

function rsUpdate() {

  var unit = Math.min(width, height);

  var mx = rsX * width;
  var my = rsY * height;

  for (var i = 0; i < rsNodes.length; i++) {

    var n = rsNodes[i];

    var dx = n.x - mx;
    var dy = n.y - my;

    var d = Math.sqrt(dx * dx + dy * dy);

    var influence = Math.exp(

      -d * d /
      Math.pow(unit * 0.30, 2)

    );

    var excitation =

      Math.abs(n.error) * 8 +
      influence * rsMovement * 0.7;

    var targetEnergy = rsClamp(
      excitation,
      0,
      1
    );

    n.energy +=
      (targetEnergy - n.energy) * 0.06;

    n.memory = Math.max(
      n.memory * rsMemoryDecay,
      n.energy
    );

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
      unit * rsBreathing;

    // Activation expands the network locally.

    targetX +=

      (n.hx - 0.5) *
      width *
      n.energy * 0.06;

    // Viewer movement creates disturbance.

    var force =

      influence *
      rsMovement *
      unit *
      rsInteraction;

    targetX +=
      dx / Math.max(1, d) * force;

    targetY +=
      dy / Math.max(1, d) * force;

    n.vx += (targetX - n.x) * 0.014;
    n.vy += (targetY - n.y) * 0.014;

    n.vx *= 0.87;
    n.vy *= 0.87;

    n.x += n.vx;
    n.y += n.vy;

    var margin = unit * 0.025;

    n.x = rsClamp(n.x, margin, width - margin);
    n.y = rsClamp(n.y, margin, height - margin);

  }

}

// ==========================================
// CURVE GEOMETRY
// ==========================================

function rsCurve(e, reverse) {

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

  var bend = e.bend * d;

  bend +=

    Math.sin(rsTime * 0.9 + e.phase) *
    d * (0.025 + energy * 0.08);

  // Feedback follows a separate curved path.

  if (reverse) {

    bend +=
      Math.cos(e.phase) * d * 0.22;

  }

  return [

    a.x,
    a.y,

    a.x + dx * 0.30 + nx * bend,
    a.y + dy * 0.30 + ny * bend,

    a.x + dx * 0.70 + nx * bend,
    a.y + dy * 0.70 + ny * bend,

    b.x,
    b.y

  ];

}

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

  stroke(255, 65 + amount * 110);

  strokeWeight(
    Math.max(0.5, unit * 0.0012)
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

      unit * 0.025 *
      amount *
      envelope *
      bulge;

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
// ORGANIC MEMBRANES
// ==========================================

function rsMembranes() {

  var unit = Math.min(width, height);

  // Small organic contours surround
  // selected layers, not the entire system.

  var selected = [1, 5];

  for (var k = 0; k < selected.length; k++) {

    var ids = rsLayers[selected[k]];

    var points = [];

    for (var i = 0; i < ids.length; i++) {

      var n = rsNodes[ids[i]];

      points.push({

        x: n.x,

        y: n.y -
          unit * (0.035 + n.energy * 0.025)

      });

    }

    for (var i = ids.length - 1; i >= 0; i--) {

      var n = rsNodes[ids[i]];

      points.push({

        x: n.x,

        y: n.y +
          unit * (0.035 + n.energy * 0.025)

      });

    }

    noFill();

    stroke(
      255,
      85 + rsHarmony * 90
    );

    strokeWeight(
      Math.max(0.6, unit * 0.0015)
    );

    var count = points.length;

    for (var j = 0; j < count; j++) {

      var p0 = points[(j - 1 + count) % count];
      var p1 = points[j];
      var p2 = points[(j + 1) % count];
      var p3 = points[(j + 2) % count];

      var c = [

        p1.x,
        p1.y,

        p1.x + (p2.x - p0.x) / 6,
        p1.y + (p2.y - p0.y) / 6,

        p2.x - (p3.x - p1.x) / 6,
        p2.y - (p3.y - p1.y) / 6,

        p2.x,
        p2.y

      ];

      rsDrawCurve(c, false);

    }

  }

}

// ==========================================
// FORWARD AND BACKWARD TRANSMISSION
// ==========================================

function rsStrings() {

  var unit = Math.min(width, height);

  for (var i = 0; i < rsLinks.length; i++) {

    var e = rsLinks[i];

    var a = rsNodes[e.a];
    var b = rsNodes[e.b];

    var c = rsCurve(e, false);

    var energy =
      (a.energy + b.energy) * 0.5;

    var strength = Math.min(
      1,
      Math.abs(e.weight)
    );

    // Fine weighted connections.

    noFill();

    stroke(

      255,

      Math.min(
        255,
        35 + strength * 95 + energy * 110
      )

    );

    strokeWeight(

      Math.max(
        0.45,
        unit * (
          0.0007 +
          strength * 0.0012 +
          energy * 0.0015
        )
      )

    );

    rsDrawCurve(c, false);

    // Selected connections become organic.

    if (i % 13 === 0) {

      var envelope =

        energy * 0.8 +
        rsHarmony * 0.25;

      rsEnvelope(
        c,
        envelope,
        e.phase
      );

    }

    // FORWARD SIGNALS

    e.signal +=

      0.002 +
      a.activation * 0.004 +
      energy * 0.008;

    e.signal %= 1;

    if (rsShowSignals && i % 5 === 0) {

      rsSignal(
        c,
        e.signal,
        1,
        energy,
        false
      );

    }

    // BACKWARD SIGNALS

    var error = Math.min(
      1,
      Math.abs(b.error) * 12
    );

    if (rsShowFeedback && i % 6 === 0) {

      var reverse = rsCurve(e, true);

      noFill();

      stroke(
        255,
        45 + error * 160
      );

      strokeWeight(
        Math.max(0.5, unit * 0.001)
      );

      rsDrawCurve(reverse, true);

      e.feedback +=
        0.002 + error * 0.012;

      e.feedback %= 1;

      if (rsShowSignals) {

        rsSignal(
          reverse,
          1 - e.feedback,
          -1,
          error,
          true
        );

      }

    }

    // Numerical weight annotations.

    if (rsShowNumbers && i % 17 === 0) {

      var p = rsPoint(c, 0.42);

      noStroke();

      fill(
        255,
        95 + energy * 140
      );

      textSize(
        Math.max(7, unit * 0.013)
      );

      var value = e.weight.toFixed(2);

      if (e.weight >= 0) {
        value = "+" + value;
      }

      text(
        value,
        p.x + unit * 0.008,
        p.y - unit * 0.008
      );

    }

  }

}

// ==========================================
// SIGNAL PARTICLES
// ==========================================

function rsSignal(c, progress, direction, energy, hollow) {

  var unit = Math.min(width, height);

  for (var k = 4; k >= 0; k--) {

    var t =

      progress -
      k * 0.014 * direction;

    if (t < 0 || t > 1) continue;

    var p = rsPoint(c, t);

    var alpha =

      (1 - k / 5) *
      (100 + energy * 155);

    var size =

      unit *
      (0.004 + energy * 0.007);

    if (hollow) {

      noFill();

      stroke(255, alpha);

      strokeWeight(
        Math.max(0.5, unit * 0.001)
      );

    } else {

      noStroke();
      fill(255, alpha);

    }

    circle(p.x, p.y, size);

  }

}

// ==========================================
// LIVING NEURONS
// ==========================================

function rsParticles() {

  var unit = Math.min(width, height);

  for (var i = 0; i < rsNodes.length; i++) {

    var n = rsNodes[i];

    var breath = Math.sin(
      rsTime * 1.2 + n.phase
    );

    var d =

      unit * 0.019 *
      n.size *
      (1 + breath * 0.12) *
      (1 + n.energy * 0.45);

    // All nodes share the same visual hierarchy.
    // No central nucleus or oversized circle.

    stroke(255);

    strokeWeight(
      Math.max(0.7, unit * 0.0017)
    );

    if (n.activation > 0.58 || i % 4 === 0) {

      fill(255);

    } else {

      fill(0);

    }

    circle(n.x, n.y, d);

    // Restrained memory rings.

    if (n.memory > 0.25 && i % 3 === 0) {

      noFill();

      stroke(
        255,
        n.memory * 130
      );

      strokeWeight(
        Math.max(0.5, unit * 0.001)
      );

      circle(
        n.x,
        n.y,
        d * 1.65
      );

    }

    // Scientific node identifiers.

    if (rsShowNumbers && i % 2 === 0) {

      noStroke();

      fill(255, 175);

      textSize(
        Math.max(7, unit * 0.014)
      );

      var id =

        String(n.layer + 1) +
        "." +
        (i < 10 ? "0" + i : i);

      text(
        id,
        n.x + d * 0.85,
        n.y - d * 0.65
      );

    }

    // Local error annotations.

    if (rsShowNumbers && i % 7 === 0) {

      noStroke();

      fill(
        255,
        85 + n.energy * 150
      );

      textSize(
        Math.max(6, unit * 0.011)
      );

      text(
        "d " + n.error.toFixed(3),
        n.x + d * 0.85,
        n.y + d * 1.1
      );

    }

  }

}

// ==========================================
// MATHEMATICAL UTILITIES
// ==========================================

function rsSigmoid(x) {

  return 1 / (1 + Math.exp(-x));

}

function rsClamp(x, minimum, maximum) {

  return Math.max(
    minimum,
    Math.min(maximum, x)
  );

}
