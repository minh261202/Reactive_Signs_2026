
// REACTIVE SIGNS 2026
// INTERDEPENDENCE — ELASTIC NETWORK
// Living strings / Asymmetrical morphologies

var enNodes = [];
var enLinks = [];
var enShapes = [];

var enTime = 0;
var enCursor = 0;
var enLastCursor = 0;

var enMovement = 0;
var enDirection = 1;

var enMorph = 0;
var enTargetMorph = 0;

// ==========================================
// SETTINGS
// ==========================================

var EN_COUNT = 64;

var EN_NODE_SIZE = 0.014;
var EN_LINE_WEIGHT = 0.0013;
var EN_LINE_OPACITY = 165;

var EN_BREATHING = 0.065;
var EN_BREATH_SPEED = 0.65;

var EN_ELASTICITY = 0.22;
var EN_MORPH_SPEED = 0.045;
var EN_MORPH_DELAY = 0.65;

var EN_INTERACTION = 0.12;

var EN_FEEDBACK_SPEED = 0.18;
var EN_FEEDBACK_STRENGTH = 0.45;

var EN_SHOW_NODES = true;
var EN_SHOW_FEEDBACK = true;

// ==========================================
// POSTER SETUP
// ==========================================

function setup() {

  createPosterCanvas();

}

function draw() {

  background(0);

  if (width <= 0 || height <= 0) return;

  if (enNodes.length === 0) {

    enInitialize();

  }

  enTime = millis() * 0.001;

  enTrack();
  enUpdateMorph();
  enUpdatePhysics();

  enDrawStrings();

  if (EN_SHOW_NODES) {

    enDrawNodes();

  }

}

// ==========================================
// GROUND SHAPES
// ==========================================

// Each shape consists of an irregular path.
// Nodes are distributed along these paths.

// 01 — FOLDED ORGANISM

function enShapeOne() {

  return [

    [0.17, 0.09],
    [0.40, 0.045],
    [0.72, 0.075],
    [0.86, 0.19],

    [0.68, 0.29],
    [0.52, 0.20],
    [0.39, 0.34],

    [0.58, 0.46],
    [0.80, 0.37],
    [0.91, 0.55],

    [0.73, 0.69],
    [0.84, 0.87],
    [0.57, 0.95],

    [0.43, 0.77],
    [0.56, 0.61],
    [0.32, 0.53],

    [0.19, 0.69],
    [0.30, 0.91],
    [0.10, 0.83],

    [0.075, 0.54],
    [0.22, 0.37],
    [0.09, 0.23]

  ];

}

// 02 — BIFURCATION

function enShapeTwo() {

  return [

    [0.38, 0.045],
    [0.57, 0.13],
    [0.39, 0.26],

    [0.19, 0.16],
    [0.08, 0.32],
    [0.21, 0.46],

    [0.43, 0.39],
    [0.31, 0.61],
    [0.10, 0.76],
    [0.20, 0.94],

    [0.39, 0.83],
    [0.50, 0.59],

    [0.72, 0.73],
    [0.85, 0.94],
    [0.92, 0.72],

    [0.69, 0.51],
    [0.84, 0.35],
    [0.92, 0.15],

    [0.73, 0.08],
    [0.60, 0.30],
    [0.48, 0.18]

  ];

}

// 03 — SUSPENDED TENSION

function enShapeThree() {

  return [

    [0.08, 0.08],
    [0.28, 0.13],
    [0.48, 0.045],
    [0.76, 0.12],
    [0.92, 0.26],

    [0.68, 0.37],
    [0.43, 0.29],
    [0.18, 0.39],

    [0.08, 0.58],
    [0.34, 0.65],
    [0.59, 0.51],

    [0.88, 0.58],
    [0.79, 0.78],
    [0.91, 0.91],

    [0.61, 0.95],
    [0.42, 0.78],
    [0.19, 0.91],

    [0.12, 0.71],
    [0.29, 0.48],
    [0.15, 0.26]

  ];

}

// 04 — ASYMMETRICAL SPIRAL

function enShapeFour() {

  return [

    [0.10, 0.12],
    [0.35, 0.045],
    [0.70, 0.09],
    [0.91, 0.28],

    [0.87, 0.57],
    [0.76, 0.83],
    [0.48, 0.95],
    [0.18, 0.83],

    [0.09, 0.58],
    [0.21, 0.33],
    [0.48, 0.21],

    [0.71, 0.36],
    [0.64, 0.60],
    [0.42, 0.71],

    [0.29, 0.51],
    [0.47, 0.39],
    [0.56, 0.51],

    [0.38, 0.57],
    [0.25, 0.76],
    [0.12, 0.43]

  ];

}

// 05 — FRAGMENTED MEMBRANE

function enShapeFive() {

  return [

    [0.12, 0.06],
    [0.42, 0.09],
    [0.28, 0.25],
    [0.09, 0.31],

    [0.35, 0.40],
    [0.65, 0.21],
    [0.86, 0.055],
    [0.92, 0.32],

    [0.72, 0.47],
    [0.48, 0.35],
    [0.39, 0.57],

    [0.67, 0.70],
    [0.91, 0.61],
    [0.85, 0.91],

    [0.56, 0.82],
    [0.32, 0.95],
    [0.11, 0.81],

    [0.23, 0.59],
    [0.08, 0.49],
    [0.17, 0.27]

  ];

}

// ==========================================
// INITIALIZATION
// ==========================================

function enInitialize() {

  enShapes = [

    enResample(enShapeOne(), EN_COUNT),
    enResample(enShapeTwo(), EN_COUNT),
    enResample(enShapeThree(), EN_COUNT),
    enResample(enShapeFour(), EN_COUNT),
    enResample(enShapeFive(), EN_COUNT)

  ];

  for (var i = 0; i < EN_COUNT; i++) {

    var p = enShapes[0][i];

    enNodes.push({

      id: i,

      x: p.x * width,
      y: p.y * height,

      vx: 0,
      vy: 0,

      phase: i * 1.618,

      morph: 0,
      energy: 0,
      memory: 0,

      size: 0.8 + enHash(i + 20) * 0.4

    });

  }

  // Continuous neighbouring connections.
  // These form the main organic strands.

  for (var i = 0; i < EN_COUNT; i++) {

    enAddLink(

      i,
      (i + 1) % EN_COUNT,
      0

    );

  }

  // Secondary strands follow the
  // irregular contour of the organism.

  for (var i = 0; i < EN_COUNT; i++) {

    if (i % 2 === 0) {

      enAddLink(

        i,
        (i + 3) % EN_COUNT,
        1

      );

    }

    if (i % 5 === 0) {

      enAddLink(

        i,
        (i + 9) % EN_COUNT,
        1

      );

    }

  }

  // Long strings cross the empty spaces.

  var bridges = [

    [2, 23],
    [5, 41],
    [8, 33],
    [11, 48],
    [14, 37],
    [17, 55],
    [21, 43],
    [25, 58],
    [29, 49],
    [32, 61],
    [4, 52],
    [19, 46]

  ];

  for (var i = 0; i < bridges.length; i++) {

    enAddLink(

      bridges[i][0] % EN_COUNT,
      bridges[i][1] % EN_COUNT,
      2

    );

  }

}

// ==========================================
// LINK STRUCTURE
// ==========================================

function enAddLink(a, b, type) {

  var id = enLinks.length;

  var bend =

    (enHash(id * 3 + 10) - 0.5) * 2;

  enLinks.push({

    a: a,
    b: b,

    type: type,

    phase: id * 1.618,

    bend: bend,

    tension: 0,
    energy: 0,

    strength:

      type === 0 ? 1 :
      type === 1 ? 0.75 :
      0.48

  });

}

// ==========================================
// PATH RESAMPLING
// ==========================================

// Distributes the same number of points
// along each ground shape.
//
// This keeps the network continuous
// during every transformation.

function enResample(points, count) {

  var dense = [];

  var length = points.length;

  for (var i = 0; i < length; i++) {

    var p0 = points[(i - 1 + length) % length];
    var p1 = points[i];
    var p2 = points[(i + 1) % length];
    var p3 = points[(i + 2) % length];

    for (var j = 0; j < 24; j++) {

      var t = j / 24;

      dense.push({

        x: enCatmull(

          p0[0], p1[0],
          p2[0], p3[0], t

        ),

        y: enCatmull(

          p0[1], p1[1],
          p2[1], p3[1], t

        )

      });

    }

  }

  dense.push(dense[0]);

  var distances = [0];
  var total = 0;

  for (var i = 1; i < dense.length; i++) {

    var dx = dense[i].x - dense[i - 1].x;
    var dy = dense[i].y - dense[i - 1].y;

    total += Math.sqrt(dx * dx + dy * dy);

    distances.push(total);

  }

  var result = [];
  var index = 0;

  for (var i = 0; i < count; i++) {

    var target = i / count * total;

    while (

      index < distances.length - 2 &&
      distances[index + 1] < target

    ) {

      index++;

    }

    var segment =

      distances[index + 1] -
      distances[index];

    var t =

      (target - distances[index]) /
      Math.max(0.00001, segment);

    result.push({

      x: enMix(

        dense[index].x,
        dense[index + 1].x,
        t

      ),

      y: enMix(

        dense[index].y,
        dense[index + 1].y,
        t

      )

    });

  }

  return result;

}

// ==========================================
// CURSOR INTERACTION
// ==========================================

function enTrack() {

  var x = 0;

  if (typeof mouseX !== "undefined") {

    x = mouseX / width;

  }

  if (typeof poster !== "undefined") {

    if (poster && poster.posNormal) {

      if (Number.isFinite(poster.posNormal.x)) {

        x = poster.posNormal.x;

      }

    }

  }

  if (!Number.isFinite(x)) x = 0;

  x = enClamp(x, 0, 1);

  var dx = x - enLastCursor;

  if (Math.abs(dx) > 0.0005) {

    enDirection = dx > 0 ? 1 : -1;

  }

  var speed = Math.min(

    1,
    Math.abs(dx) * 40

  );

  enMovement +=

    (speed - enMovement) * 0.08;

  enLastCursor = x;

  enCursor +=

    (x - enCursor) * 0.12;

  enTargetMorph =

    enCursor * (enShapes.length - 1);

}

// ==========================================
// CONTINUOUS MORPHING
// ==========================================

function enUpdateMorph() {

  enMorph +=

    (enTargetMorph - enMorph) *
    EN_MORPH_SPEED;

  for (var i = 0; i < enNodes.length; i++) {

    var n = enNodes[i];

    var delay = enDirection > 0 ?

      i / EN_COUNT :
      1 - i / EN_COUNT;

    var speed =

      EN_MORPH_SPEED /
      (1 + delay * EN_MORPH_DELAY * 4);

    n.morph +=

      (enMorph - n.morph) * speed;

  }

}

function enHome(n) {

  var value = enClamp(

    n.morph,
    0,
    enShapes.length - 1

  );

  var a = Math.floor(value);

  var b = Math.min(

    a + 1,
    enShapes.length - 1

  );

  var t = value - a;

  t = t * t * (3 - 2 * t);

  return {

    x: enMix(

      enShapes[a][n.id].x,
      enShapes[b][n.id].x,
      t

    ) * width,

    y: enMix(

      enShapes[a][n.id].y,
      enShapes[b][n.id].y,
      t

    ) * height

  };

}

// ==========================================
// LIVING NETWORK PHYSICS
// ==========================================

function enUpdatePhysics() {

  var unit = Math.min(width, height);

  var homes = [];

  var forceX = [];
  var forceY = [];

  var incoming = [];
  var counts = [];

  for (var i = 0; i < enNodes.length; i++) {

    homes[i] = enHome(enNodes[i]);

    forceX[i] = 0;
    forceY[i] = 0;

    incoming[i] = 0;
    counts[i] = 0;

  }

  // Every string transfers physical tension
  // and energy between connected points.

  for (var i = 0; i < enLinks.length; i++) {

    var e = enLinks[i];

    var a = enNodes[e.a];
    var b = enNodes[e.b];

    var dx = b.x - a.x;
    var dy = b.y - a.y;

    var d = Math.max(

      1,
      Math.sqrt(dx * dx + dy * dy)

    );

    var hx = homes[e.b].x - homes[e.a].x;
    var hy = homes[e.b].y - homes[e.a].y;

    var rest = Math.max(

      1,
      Math.sqrt(hx * hx + hy * hy)

    );

    // The resting length itself breathes.

    rest *=

      1 +

      Math.sin(

        enTime * EN_BREATH_SPEED +
        e.phase * 0.35

      ) * 0.055;

    var tension =

      (d - rest) *
      EN_ELASTICITY *
      0.012 *
      e.strength;

    forceX[e.a] += dx / d * tension;
    forceY[e.a] += dy / d * tension;

    forceX[e.b] -= dx / d * tension;
    forceY[e.b] -= dy / d * tension;

    e.tension +=

      (Math.abs(d - rest) / unit -
      e.tension) * 0.06;

    incoming[e.a] += b.energy;
    incoming[e.b] += a.energy;

    counts[e.a]++;
    counts[e.b]++;

  }

  // Small-scale repulsion prevents
  // neighbouring nodes from collapsing.

  for (var i = 0; i < enNodes.length; i++) {

    for (var j = i + 1; j < enNodes.length; j++) {

      var a = enNodes[i];
      var b = enNodes[j];

      var dx = b.x - a.x;
      var dy = b.y - a.y;

      var d = Math.max(

        0.001,
        Math.sqrt(dx * dx + dy * dy)

      );

      var minimum = unit * 0.024;

      if (d < minimum) {

        var push = (minimum - d) * 0.035;

        forceX[i] -= dx / d * push;
        forceY[i] -= dy / d * push;

        forceX[j] += dx / d * push;
        forceY[j] += dy / d * push;

      }

    }

  }

  // Move individual points.

  for (var i = 0; i < enNodes.length; i++) {

    var n = enNodes[i];
    var home = homes[i];

    var breath = Math.sin(

      enTime * EN_BREATH_SPEED +
      n.phase * 0.25

    );

    var secondary = Math.cos(

      enTime * EN_BREATH_SPEED * 0.73 +
      n.phase * 0.43

    );

    var targetX =

      home.x +
      breath * unit * EN_BREATHING * 0.3;

    var targetY =

      home.y +
      secondary * unit * EN_BREATHING * 0.3;

    // A travelling deformation passes
    // through the network during morphing.

    var disturbance = Math.sin(

      i / EN_COUNT * Math.PI * 4 -
      enTime * 2.5

    );

    targetX +=

      disturbance *
      enMovement *
      EN_INTERACTION *
      unit *
      enDirection;

    targetY +=

      Math.cos(

        i / EN_COUNT * Math.PI * 3 -
        enTime * 1.8

      ) *

      enMovement *
      unit *
      EN_INTERACTION *
      0.35;

    n.vx += (targetX - n.x) * 0.018;
    n.vy += (targetY - n.y) * 0.018;

    n.vx += forceX[i];
    n.vy += forceY[i];

    n.vx *= 0.89;
    n.vy *= 0.89;

    n.x += n.vx;
    n.y += n.vy;

    var margin = unit * 0.035;

    n.x = enClamp(

      n.x,
      margin,
      width - margin

    );

    n.y = enClamp(

      n.y,
      margin,
      height - margin

    );

    // Energy travels between neighbours.

    var received =

      incoming[i] /
      Math.max(1, counts[i]);

    var error = Math.min(

      1,
      Math.abs(enTargetMorph - n.morph)

    );

    var excitation =

      error * 0.45 +
      enMovement * 0.35;

    var targetEnergy = enClamp(

      received * 0.65 +
      excitation,

      0,
      1

    );

    n.energy +=

      (targetEnergy - n.energy) * 0.055;

    n.memory = Math.max(

      n.memory * 0.992,
      n.energy

    );

  }

}

// ==========================================
// BACKWARD RESONANCE
// ==========================================

function enFeedback() {

  var phase =

    (enTime * EN_FEEDBACK_SPEED) % 2;

  return {

    reverse: phase > 1,

    position:

      phase > 1 ?
      2 - phase :
      phase

  };

}

// ==========================================
// ELASTIC STRING GEOMETRY
// ==========================================

function enCurve(e) {

  var a = enNodes[e.a];
  var b = enNodes[e.b];

  var dx = b.x - a.x;
  var dy = b.y - a.y;

  var d = Math.max(

    1,
    Math.sqrt(dx * dx + dy * dy)

  );

  var nx = -dy / d;
  var ny = dx / d;

  var unit = Math.min(width, height);

  var energy =

    (a.energy + b.energy) * 0.5;

  var breath = Math.sin(

    enTime * EN_BREATH_SPEED +
    e.phase * 0.45

  );

  var breath2 = Math.cos(

    enTime * EN_BREATH_SPEED * 0.8 +
    e.phase * 0.61

  );

  var scale =

    e.type === 0 ? 0.12 :
    e.type === 1 ? 0.27 :
    0.42;

  var bend =

    e.bend *
    Math.min(d, unit) *
    scale;

  // Strings breathe independently,
  // but share a collective rhythm.

  var oscillation =

    breath *
    Math.min(d, unit) *
    EN_BREATHING *
    (1 + energy * 1.5);

  var oscillation2 =

    breath2 *
    Math.min(d, unit) *
    EN_BREATHING *
    (1 + energy);

  // Moving the cursor increases curvature.

  bend *=

    1 + enMovement * 0.7;

  var bendA = bend + oscillation;
  var bendB = bend * 0.65 - oscillation2;

  return [

    a.x,
    a.y,

    a.x + dx * 0.28 + nx * bendA,
    a.y + dy * 0.28 + ny * bendA,

    a.x + dx * 0.72 + nx * bendB,
    a.y + dy * 0.72 + ny * bendB,

    b.x,
    b.y

  ];

}

// ==========================================
// DRAW LIVING STRINGS
// ==========================================

function enDrawStrings() {

  var unit = Math.min(width, height);

  var feedback = enFeedback();

  noFill();

  for (var i = 0; i < enLinks.length; i++) {

    var e = enLinks[i];

    var a = enNodes[e.a];
    var b = enNodes[e.b];

    var c = enCurve(e);

    var energy =

      (a.energy + b.energy) * 0.5;

    var position =

      (a.y + b.y) /
      (height * 2);

    var distance =

      position - feedback.position;

    var wave = Math.exp(

      -distance * distance / 0.008

    );

    if (!EN_SHOW_FEEDBACK) wave = 0;

    var brightness =

      EN_LINE_OPACITY * e.strength +
      wave * 65 +
      energy * 35;

    var thickness =

      unit *
      EN_LINE_WEIGHT *
      (0.7 + e.strength * 0.5);

    thickness *=

      1 +
      energy * 0.6 +
      wave * EN_FEEDBACK_STRENGTH;

    stroke(

      255,
      Math.min(255, brightness)

    );

    strokeWeight(

      Math.max(0.5, thickness)

    );

    // Main elastic curve.

    enDrawCurve(c);

    // Selected strings split into
    // delicate parallel fibres.

    if (

      e.type === 1 &&
      i % 4 === 0

    ) {

      enDrawFibre(

        c,
        energy,
        e.phase

      );

    }

  }

}

// ==========================================
// PARALLEL STRING FIBRES
// ==========================================

function enDrawFibre(c, energy, phase) {

  var unit = Math.min(width, height);

  var previous = null;

  stroke(255, 75 + energy * 70);

  strokeWeight(

    Math.max(0.45, unit * 0.0008)

  );

  for (var i = 0; i <= 32; i++) {

    var t = i / 32;

    var p = enBezierPoint(c, t);

    var q = enBezierPoint(

      c,
      Math.min(1, t + 0.005)

    );

    var dx = q.x - p.x;
    var dy = q.y - p.y;

    var d = Math.max(

      0.001,
      Math.sqrt(dx * dx + dy * dy)

    );

    // The fibre opens and closes
    // like a breathing membrane.

    var envelope = Math.sin(t * Math.PI);

    var breath =

      0.5 +

      Math.sin(

        enTime * EN_BREATH_SPEED +
        phase +
        t * 3

      ) * 0.5;

    var offset =

      envelope *
      unit *
      0.018 *
      breath *
      (1 + energy * 0.5);

    var current = {

      x: p.x - dy / d * offset,
      y: p.y + dx / d * offset

    };

    if (previous) {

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
// UNLABELLED POINTS
// ==========================================

function enDrawNodes() {

  var unit = Math.min(width, height);

  for (var i = 0; i < enNodes.length; i++) {

    var n = enNodes[i];

    var breath = Math.sin(

      enTime * EN_BREATH_SPEED +
      n.phase * 0.4

    );

    var diameter =

      unit *
      EN_NODE_SIZE *
      n.size *
      (1 + breath * 0.08);

    // No typography.
    // No oversized nuclei.
    // No decorative glow.

    stroke(255);

    strokeWeight(

      Math.max(0.7, unit * 0.0015)

    );

    // A few solid points create
    // a subtle visual hierarchy.

    if (i % 7 === 0) {

      fill(255);

    } else {

      fill(0);

    }

    circle(

      n.x,
      n.y,
      diameter

    );

  }

}

// ==========================================
// SAFE BEZIER DRAWING
// ==========================================

function enDrawCurve(c) {

  var previous = enBezierPoint(c, 0);

  for (var i = 1; i <= 32; i++) {

    var current = enBezierPoint(

      c,
      i / 32

    );

    line(

      previous.x,
      previous.y,

      current.x,
      current.y

    );

    previous = current;

  }

}

function enBezierPoint(c, t) {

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

// ==========================================
// MATHEMATICAL UTILITIES
// ==========================================

function enCatmull(a, b, c, d, t) {

  var t2 = t * t;
  var t3 = t2 * t;

  return 0.5 * (

    2 * b +

    (-a + c) * t +

    (2*a - 5*b + 4*c - d) * t2 +

    (-a + 3*b - 3*c + d) * t3

  );

}

function enHash(n) {

  var value = Math.sin(

    n * 127.1 + 311.7

  ) * 43758.5453;

  return value - Math.floor(value);

}

function enMix(a, b, t) {

  return a + (b - a) * t;

}

function enClamp(x, minimum, maximum) {

  return Math.max(

    minimum,
    Math.min(maximum, x)

  );

}

function keyPressed() {
if (key === 's' || key === 'S') {
  saveCanvas('sketch_' + Date.now(), 'png');
}
}