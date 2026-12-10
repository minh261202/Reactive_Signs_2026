
// REACTIVE SIGNS 2026
// INTERDEPENDENCE
// CONTINUOUS TRANSFORMATION V3
//
// Fullscreen geometrical compositions
// Continuous circulation
// Procedural shape transformation
// Black on white

// =========================================
// SETTINGS
// =========================================

// Composition dimensions

var FILL_WIDTH = 0.92;
var FILL_HEIGHT = 0.95;

// Network structure

var PATH_COUNT = 5;
var POINTS_PER_PATH = 14;

// Circles

var CIRCLE_SIZE = 0.024;
var CIRCLE_STROKE = 0.0018;

// Strings

var STRING_COUNT = 2;
var STRING_WEIGHT = 0.0012;
var STRING_SPREAD = 0.004;

// Motion

var FLOW_SPEED = 0.08;
var MORPH_SPEED = 0.85;

var BREATH_AMOUNT = 0.012;
var BREATH_SPEED = 0.45;

// Interaction

var GESTURE_DISTANCE = 0.30;
var VARIATION = 0.85;

// Additional visual options

var CROSS_CONNECTIONS = false;
var SOLID_CIRCLES = false;

// =========================================
// GLOBAL VARIABLES
// =========================================

var ctTime = 0;
var ctTravel = 0;
var ctLastTime = 0;

var ctPreviousX = null;
var ctGesture = 0;

var ctMorph = 1;

var ctFrom = [];
var ctTo = [];

var ctPoints = [];

var ctCurrentFamily = 0;
var ctDeck = [];

var ctResolution = 240;
var ctReady = false;

// =========================================
// SETUP
// =========================================

function setup() {

  if (typeof createPosterCanvas === "function") {

    createPosterCanvas();

  } else {

    createCanvas(windowWidth, windowHeight);

  }

  ctLastTime = millis();

}

// =========================================
// MAIN LOOP
// =========================================

function draw() {

  background(255);

  if (width < 1 || height < 1) return;

  if (!ctReady) {

    ctInitialize();
    ctReady = true;

  }

  var now = millis();

  var dt = Math.min(
    0.05,
    Math.max(0, (now - ctLastTime) / 1000)
  );

  ctLastTime = now;

  ctTime += dt;
  ctTravel += dt * FLOW_SPEED;

  ctInteraction();

  ctMorph = Math.min(
    1,
    ctMorph + dt * MORPH_SPEED
  );

  ctGeneratePoints();

  ctDrawStrings();

  if (CROSS_CONNECTIONS) {

    ctDrawCrossConnections();

  }

  ctDrawCircles();

}

// =========================================
// FULLSCREEN RESIZING
// =========================================

function windowResized() {

  if (typeof createPosterCanvas !== "function") {

    resizeCanvas(windowWidth, windowHeight);

  }

}

// =========================================
// INITIALIZATION
// =========================================

function ctInitialize() {

  ctCurrentFamily = 0;

  var initial = {

    family: 0,

    rotation: 0,

    stretchX: 1,
    stretchY: 1,

    skew: 0,
    phase: 0,
    variation: 0

  };

  ctFrom = ctBuildShape(initial);
  ctTo = ctBuildShape(initial);

  ctMorph = 1;

  ctRefillDeck();

}

// =========================================
// SHAPE SELECTION
// =========================================

// All geometrical families appear
// in a shuffled sequence.

function ctRefillDeck() {

  ctDeck = [];

  for (var i = 0; i < 12; i++) {

    ctDeck.push(i);

  }

  for (var i = ctDeck.length - 1; i > 0; i--) {

    var j = Math.floor(
      Math.random() * (i + 1)
    );

    var temp = ctDeck[i];

    ctDeck[i] = ctDeck[j];
    ctDeck[j] = temp;

  }

  // Prevent immediate repetition.

  if (
    ctDeck[ctDeck.length - 1] ===
    ctCurrentFamily
  ) {

    var temp = ctDeck[0];

    ctDeck[0] = ctDeck[ctDeck.length - 1];

    ctDeck[ctDeck.length - 1] = temp;

  }

}

function ctNextFamily() {

  if (ctDeck.length === 0) {

    ctRefillDeck();

  }

  return ctDeck.pop();

}

// =========================================
// GENERATE A NEW COMPOSITION
// =========================================

function ctNewShape() {

  var family = ctNextFamily();

  ctCurrentFamily = family;

  var config = {

    family: family,

    rotation:

      (Math.random() - 0.5) *
      0.65 * VARIATION,

    stretchX:

      1 + (Math.random() - 0.5) *
      0.3 * VARIATION,

    stretchY:

      1 + (Math.random() - 0.5) *
      0.4 * VARIATION,

    skew:

      (Math.random() - 0.5) *
      0.18 * VARIATION,

    phase:

      Math.random() * Math.PI * 2,

    variation:

      Math.random() * VARIATION

  };

  // Capture the current composition.
  // New gestures can interrupt an existing
  // transformation without creating jumps.

  var current = [];

  var blend = ctEase(ctMorph);

  for (var j = 0; j < PATH_COUNT; j++) {

    var path = [];

    for (var i = 0; i < ctResolution; i++) {

      var a = ctFrom[j][i];
      var b = ctTo[j][i];

      path.push({

        x: ctMix(a.x, b.x, blend),

        y: ctMix(a.y, b.y, blend)

      });

    }

    current.push(path);

  }

  ctFrom = current;
  ctTo = ctBuildShape(config);

  ctMorph = 0;

}

// =========================================
// HORIZONTAL CURSOR INTERACTION
// =========================================

function ctInteraction() {

  var x = 0;

  if (typeof mouseX !== "undefined") {

    x = mouseX / width;

  }

  // Compatibility with poster tracking.

  if (

    typeof poster !== "undefined" &&
    poster &&
    poster.posNormal &&
    Number.isFinite(poster.posNormal.x)

  ) {

    x = poster.posNormal.x;

  }

  if (!Number.isFinite(x)) return;

  x = ctClamp(x, 0, 1);

  if (ctPreviousX === null) {

    ctPreviousX = x;

    return;

  }

  var dx = x - ctPreviousX;

  ctPreviousX = x;

  // Ignore tiny cursor movements.

  if (Math.abs(dx) < 0.001) return;

  ctGesture += Math.abs(dx);

  // Both directions generate new shapes.

  if (ctGesture >= GESTURE_DISTANCE) {

    ctGesture = 0;

    ctNewShape();

  }

}

// =========================================
// TWELVE GEOMETRICAL FAMILIES
// =========================================

function ctGeometry(k, t, j, config) {

  var v = j / Math.max(1, PATH_COUNT - 1);

  var q = v * 2 - 1;

  var r = 1 - v * 0.55;

  var c = Math.cos(t);
  var s = Math.sin(t);

  var x = 0;
  var y = 0;

  // =====================================
  // 01 — ORBIT
  // Nested elliptical paths
  // =====================================

  if (k === 0) {

    x = 0.43 * r * c;

    y = 0.29 * r * s;

  }

  // =====================================
  // 02 — COMPRESSION
  // Stacked horizontal planes
  // =====================================

  if (k === 1) {

    x = 0.43 * c;

    y = q * 0.46 +

        (0.035 + 0.10 * Math.abs(q)) * s;

  }

  // =====================================
  // 03 — SPHERICAL REFLECTION
  // Latitude-like orbital paths
  // =====================================

  if (k === 2) {

    var latitude = q * 1.15;

    x = 0.43 * Math.cos(latitude) * c;

    y = 0.46 * Math.sin(latitude) +

        0.11 * Math.cos(latitude) * s;

  }

  // =====================================
  // 04 — INTERSECTION
  // Rotated intersecting ellipses
  // =====================================

  if (k === 3) {

    var angle = v * Math.PI;

    var px = 0.43 * c;
    var py = 0.19 * s;

    x = px * Math.cos(angle) -

        py * Math.sin(angle);

    y = px * Math.sin(angle) +

        py * Math.cos(angle);

  }

  // =====================================
  // 05 — EXPANSION
  // Loops opening from a shared axis
  // =====================================

  if (k === 4) {

    x = q * 0.20 * (1 - c) +

        0.018 * c;

    y = 0.48 * s;

  }

  // =====================================
  // 06 — CONVERGENCE
  // Ellipses with varying compression
  // =====================================

  if (k === 5) {

    x = 0.43 * c;

    y = (0.045 + v * 0.43) * s;

  }

  // =====================================
  // 07 — ROTATION
  // Elongated orbital fan
  // =====================================

  if (k === 6) {

    var angle = q * 1.25;

    var px = 0.13 * c;
    var py = 0.48 * s;

    x = px * Math.cos(angle) -

        py * Math.sin(angle);

    y = px * Math.sin(angle) +

        py * Math.cos(angle);

  }

  // =====================================
  // 08 — OSCILLATION
  // Figure-eight structures
  // =====================================

  if (k === 7) {

    x = 0.43 * r * Math.sin(t);

    y = 0.46 * r * Math.sin(2 * t);

  }

  // =====================================
  // 09 — FOLDING
  // Parallel vertical loops
  // =====================================

  if (k === 8) {

    x = q * 0.27 + 0.14 * c;

    y = 0.48 * s;

  }

  // =====================================
  // 10 — DISPLACEMENT
  // Asymmetrical orbital systems
  // =====================================

  if (k === 9) {

    x = 0.32 * r * c + q * 0.14;

    y = 0.40 * r * s + q * 0.20;

  }

  // =====================================
  // 11 — PROJECTION
  // Folding through a common axis
  // =====================================

  if (k === 10) {

    x = 0.43 * c;

    y = 0.32 * s + q * 0.25 * c;

  }

  // =====================================
  // 12 — RESONANCE
  // Organically deformed orbital paths
  // =====================================

  if (k === 11) {

    var wave = 1 +

      Math.sin(3 * t + v * 2) * 0.12;

    x = 0.43 * r * wave * c;

    y = 0.46 * r * wave * s;

  }

  // =====================================
  // PROCEDURAL VARIATION
  // =====================================

  var deformation =

    Math.sin(

      t * 2 +
      config.phase +
      j * 0.4

    ) *

    config.variation * 0.025;

  x += deformation * c;
  y += deformation * s;

  x *= config.stretchX;
  y *= config.stretchY;

  x += y * config.skew;

  var angle = config.rotation;

  return {

    x: x * Math.cos(angle) -

       y * Math.sin(angle),

    y: x * Math.sin(angle) +

       y * Math.cos(angle)

  };

}

// =========================================
// BUILD FULLSCREEN GEOMETRY
// =========================================

function ctBuildShape(config) {

  var result = [];

  var minX = Infinity;
  var maxX = -Infinity;

  var minY = Infinity;
  var maxY = -Infinity;

  for (var j = 0; j < PATH_COUNT; j++) {

    var path = [];

    for (var i = 0; i < ctResolution; i++) {

      var t = i / ctResolution * Math.PI * 2;

      var p = ctGeometry(

        config.family,
        t,
        j,
        config

      );

      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x);

      minY = Math.min(minY, p.y);
      maxY = Math.max(maxY, p.y);

      path.push(p);

    }

    result.push(path);

  }

  // Centre of the entire composition.

  var cx = (minX + maxX) * 0.5;
  var cy = (minY + maxY) * 0.5;

  var extentX = Math.max(

    0.001,
    maxX - minX

  );

  var extentY = Math.max(

    0.001,
    maxY - minY

  );

  // Independent horizontal and vertical
  // scaling to fill the entire format.

  var scaleX = FILL_WIDTH / extentX;

  var scaleY = FILL_HEIGHT / extentY;

  for (var j = 0; j < result.length; j++) {

    for (var i = 0; i < result[j].length; i++) {

      var p = result[j][i];

      p.x = (p.x - cx) * scaleX;

      p.y = (p.y - cy) * scaleY;

    }

    result[j] = ctResample(

      result[j],
      ctResolution

    );

  }

  return result;

}

// =========================================
// ARC-LENGTH RESAMPLING
// =========================================

// Distribute the circles along the
// actual length of each fullscreen path.

function ctResample(path, count) {

  var distances = [0];

  var total = 0;

  for (var i = 0; i < path.length; i++) {

    var a = path[i];

    var b = path[(i + 1) % path.length];

    var dx = (b.x - a.x) * width;

    var dy = (b.y - a.y) * height;

    total += Math.sqrt(dx * dx + dy * dy);

    distances.push(total);

  }

  var result = [];

  var index = 0;

  for (var i = 0; i < count; i++) {

    var target = i / count * total;

    while (

      index < path.length - 1 &&

      distances[index + 1] < target

    ) {

      index++;

    }

    var segment = Math.max(

      0.000001,

      distances[index + 1] -

      distances[index]

    );

    var t =

      (target - distances[index]) /

      segment;

    var a = path[index];

    var b = path[(index + 1) % path.length];

    result.push({

      x: ctMix(a.x, b.x, t),

      y: ctMix(a.y, b.y, t)

    });

  }

  return result;

}

// =========================================
// SAMPLE THE MORPHING PATH
// =========================================

function ctPathPosition(j, phase) {

  phase = ((phase % 1) + 1) % 1;

  var u = phase * ctResolution;

  var a = Math.floor(u);

  var b = (a + 1) % ctResolution;

  var t = u - a;

  var blend = ctEase(ctMorph);

  var x1 = ctMix(

    ctFrom[j][a].x,

    ctFrom[j][b].x,

    t

  );

  var y1 = ctMix(

    ctFrom[j][a].y,

    ctFrom[j][b].y,

    t

  );

  var x2 = ctMix(

    ctTo[j][a].x,

    ctTo[j][b].x,

    t

  );

  var y2 = ctMix(

    ctTo[j][a].y,

    ctTo[j][b].y,

    t

  );

  var x = ctMix(x1, x2, blend);

  var y = ctMix(y1, y2, blend);

  // Subtle breathing.

  var breath = 1 +

    Math.sin(

      ctTime * BREATH_SPEED +

      j * 0.6

    ) * BREATH_AMOUNT;

  // Fullscreen mapping.
  // No square constraint.

  return {

    x: width * 0.5 +

       x * width * breath,

    y: height * 0.5 +

       y * height * breath

  };

}

// =========================================
// CIRCULATION OF THE CIRCLES
// =========================================

function ctGeneratePoints() {

  ctPoints = [];

  for (var j = 0; j < PATH_COUNT; j++) {

    var path = [];

    // Adjacent paths circulate
    // in opposite directions.

    var direction =

      j % 2 === 0 ? 1 : -1;

    for (var i = 0; i < POINTS_PER_PATH; i++) {

      var phase =

        i / POINTS_PER_PATH +

        ctTravel * direction +

        j * 0.037;

      var p = ctPathPosition(j, phase);

      p.phase = phase;

      path.push(p);

    }

    ctPoints.push(path);

  }

}

// =========================================
// CONTINUOUS BREATHING STRINGS
// =========================================

function ctDrawStrings() {

  var unit = Math.min(width, height);

  noFill();

  stroke(0);

  strokeWeight(

    Math.max(

      0.45,

      unit * STRING_WEIGHT

    )

  );

  for (var j = 0; j < PATH_COUNT; j++) {

    var path = ctPoints[j];

    for (var i = 0; i < path.length; i++) {

      var a = path[i];

      var start = a.phase;

      var end = start + 1 / POINTS_PER_PATH;

      // Multiple strings between each
      // pair of circulating circles.

      for (var f = 0; f < STRING_COUNT; f++) {

        var offset =

          f - (STRING_COUNT - 1) * 0.5;

        var segments = 24;

        beginShape();

        for (var k = 0; k <= segments; k++) {

          var t = k / segments;

          var phase = ctMix(

            start,
            end,
            t

          );

          var p = ctPathPosition(

            j,
            phase

          );

          var next = ctPathPosition(

            j,
            phase + 0.001

          );

          var dx = next.x - p.x;

          var dy = next.y - p.y;

          var d = Math.max(

            0.0001,

            Math.sqrt(dx * dx + dy * dy)

          );

          // Strings meet at their endpoints
          // and expand between the circles.

          var envelope = Math.sin(

            t * Math.PI

          );

          var breathing = 1 +

            Math.sin(

              ctTime * BREATH_SPEED +

              phase * Math.PI * 4

            ) * 0.45;

          var spread =

            offset *

            unit *

            STRING_SPREAD *

            envelope *

            breathing;

          var x = p.x - dy / d * spread;

          var y = p.y + dx / d * spread;

          vertex(x, y);

        }

        endShape();

      }

    }

  }

}

// =========================================
// OPTIONAL CROSS CONNECTIONS
// =========================================

function ctDrawCrossConnections() {

  var unit = Math.min(width, height);

  stroke(0, 130);

  strokeWeight(

    Math.max(

      0.4,

      unit * 0.0008

    )

  );

  for (var j = 0; j < PATH_COUNT - 1; j++) {

    for (var i = 0; i < POINTS_PER_PATH; i += 5) {

      var a = ctPoints[j][i];

      var b = ctPoints[j + 1][

        (i + 2) % POINTS_PER_PATH

      ];

      line(a.x, a.y, b.x, b.y);

    }

  }

}

// =========================================
// DRAW THE CIRCLES
// =========================================

function ctDrawCircles() {

  var unit = Math.min(width, height);

  // Circles remain perfectly round,
  // even when the paths are stretched.

  var diameter = unit * CIRCLE_SIZE;

  stroke(0);

  strokeWeight(

    Math.max(

      0.8,

      unit * CIRCLE_STROKE

    )

  );

  for (var j = 0; j < ctPoints.length; j++) {

    for (var i = 0; i < ctPoints[j].length; i++) {

      var p = ctPoints[j][i];

      if (

        SOLID_CIRCLES &&

        (i + j) % 7 === 0

      ) {

        fill(0);

      } else {

        fill(255);

      }

      ellipse(

        p.x,

        p.y,

        diameter,

        diameter

      );

    }

  }

}

// =========================================
// KEYBOARD CONTROLS
// =========================================

function keyPressed() {

  // SPACE — generate a new composition.

  if (key === " " && ctReady) {

    ctNewShape();

  }

  // R — return to the original form.

  if (

    (key === "r" || key === "R") &&

    ctReady

  ) {

    ctInitialize();

    ctMorph = 1;

    ctGesture = 0;

    ctPreviousX = null;

  }

}

// =========================================
// MATHEMATICAL UTILITIES
// =========================================

function ctMix(a, b, t) {

  return a + (b - a) * t;

}

function ctClamp(x, a, b) {

  return Math.max(

    a,

    Math.min(b, x)

  );

}

function ctEase(t) {

  t = ctClamp(t, 0, 1);

  return t * t * (3 - 2 * t);

}

function keyPressed() {
if (key === 's' || key === 'S') {
  saveCanvas('sketch_' + Date.now(), 'png');
}
}