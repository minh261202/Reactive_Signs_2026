
// REACTIVE SIGNS 2026
// INTERDEPENDENCE
// ERROR & CORRECTION
//
// Forward propagation
// Error detection
// Backpropagation
// Geometrical memory
// Continuous transformation

// =========================================
// VISUAL SETTINGS
// =========================================

// Inverted: white on black.

var BACKGROUND_COLOR = 0;
var FOREGROUND_COLOR = 255;

var FILL_WIDTH = 0.985;
var FILL_HEIGHT = 0.985;

var LAYER_COUNT = 5;
var NODES_PER_LAYER = 8;

// One single line between the points.
var STRING_WEIGHT = 0.0022;

var CIRCLE_SIZE = 0.019;
var CIRCLE_STROKE = 0.0022;

var PATH_RESOLUTION = 240;

// Connections between layers

var CROSS_CONNECTIONS = true;
var CONNECTION_COUNT = 1;
var CONNECTION_WEIGHT = 0.0014;

// =========================================
// MOVEMENT SETTINGS
// =========================================

var FLOW_SPEED = 0.035;

var INPUT_SMOOTHING = 2.0;
var GEOMETRY_SMOOTHING = 1.5;

var MEMORY_SPEED = 14.0;

var ERROR_DEFORMATION = 0.65;

// Number of geometrical configurations.
// 0 Compression
// 1 Spherical projection
// 2 Shared axis
// 3 Intersecting planes
// 4 Figure eight
// 5 Trefoil
// 6 Astroid
// 7 Square field
var SHAPE_COUNT = 8;

// How many shapes the vertical cursor
// position can shift the selection by.
var VERTICAL_SHAPE_RANGE = 3.0;

// =========================================
// LEARNING SETTINGS
// =========================================

var LEARNING_RATE = 0.35;

var TRAINING_STEPS = 3;

var TARGET_GAIN = 0.85;

var WEIGHT_LIMIT = 2.5;

// =========================================
// GLOBAL VARIABLES
// =========================================

var bpTAU = Math.PI * 2;

var bpTime = 0;
var bpTravel = 0;
var bpLastTime = 0;

var bpTarget = 0;
var bpInput = 0;

// Vertical cursor position, 0 = top, 1 = bottom.
var bpTargetY = 0.5;
var bpInputY = 0.5;

// Stays at the centre until the mouse has moved.
var bpMouseSeen = false;

var bpWeights = [];
var bpBiases = [];

var bpActivations = [];
var bpGradients = [];

var bpVisualWeights = [];
var bpVisualErrors = [];

var bpStates = [];

var bpPaths = [];
var bpNodes = [];

var bpLoss = 0;

var bpReady = false;

// =========================================
// SETUP
// =========================================

function setup() {

  if (typeof createPosterCanvas === "function") {

    createPosterCanvas();

  } else {

    createCanvas(windowWidth, windowHeight);

  }

  bpLastTime = millis();

}

// =========================================
// MAIN LOOP
// =========================================

function draw() {

  background(BACKGROUND_COLOR);

  if (width < 1 || height < 1) return;

  if (!bpReady) {

    // Start directly in the shape that belongs
    // to the current cursor position, so nothing
    // has to animate on startup.

    bpInteraction(1000);

    bpInitialize();

    bpReady = true;

  }

  var now = millis();

  var dt = Math.min(

    0.05,

    Math.max(0, (now - bpLastTime) / 1000)

  );

  bpLastTime = now;

  bpTime += dt;
  bpTravel += dt * FLOW_SPEED;

  // 01 — Detect viewer movement.

  bpInteraction(dt);

  // 02 — Forward and backward propagation.

  for (var i = 0; i < TRAINING_STEPS; i++) {

    bpForward();

    bpBackward(dt / TRAINING_STEPS);

  }

  // 03 — Translate learning into geometry.

  bpUpdateGeometry(dt);

  // 04 — Construct the visual network.

  bpGeneratePaths();

  bpGenerateNodes();

  // 05 — Draw the network.

  bpDrawStrings();

  if (CROSS_CONNECTIONS) {

    bpDrawConnections();

  }

  bpDrawCircles();

}

// =========================================
// INITIALIZE THE NEURAL NETWORK
// =========================================

function bpTargetShape() {

  var maxShape = SHAPE_COUNT - 1;

  var horizontal =

    (bpInput + 1) * 0.5 *

    (maxShape - VERTICAL_SHAPE_RANGE);

  var vertical =

    bpInputY * VERTICAL_SHAPE_RANGE;

  return horizontal + vertical;

}

function bpInitialize() {

  bpWeights = [];
  bpBiases = [];

  bpVisualWeights = [];
  bpVisualErrors = [];

  bpGradients = [];
  bpStates = [];

  var startShape = bpTargetShape();

  for (var j = 0; j < LAYER_COUNT; j++) {

    bpWeights.push(0.92);

    bpBiases.push(0);

    bpGradients.push(0);

    bpVisualWeights.push(0.92);

    bpVisualErrors.push(0);

    // Every layer starts in the current shape.

    bpStates.push(startShape);

  }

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
// DETECT VIEWER MOVEMENT
// =========================================

function bpInteraction(dt) {

  var x = 0.5;
  var y = 0.5;

  // p5 reports 0, 0 until the mouse has moved.

  if (mouseX !== 0 || mouseY !== 0) {

    bpMouseSeen = true;

  }

  if (bpMouseSeen) {

    x = mouseX / width;
    y = mouseY / height;

  }

  // Poster tracking compatibility.

  if (

    typeof poster !== "undefined" &&
    poster &&
    poster.posNormal

  ) {

    if (Number.isFinite(poster.posNormal.x)) {

      x = poster.posNormal.x;

    }

    if (Number.isFinite(poster.posNormal.y)) {

      y = poster.posNormal.y;

    }

  }

  if (!Number.isFinite(x)) return;
  if (!Number.isFinite(y)) y = 0.5;

  x = bpClamp(x, 0, 1);
  y = bpClamp(y, 0, 1);

  bpTarget = x * 2 - 1;
  bpTargetY = y;

  // Smooth the incoming information.

  var blend =

    1 - Math.exp(-dt * INPUT_SMOOTHING);

  bpInput +=

    (bpTarget - bpInput) * blend;

  bpInputY +=

    (bpTargetY - bpInputY) * blend;

}

// =========================================
// FORWARD PROPAGATION
// =========================================

function bpForward() {

  bpActivations = [bpInput];

  for (var j = 0; j < LAYER_COUNT; j++) {

    var z =

      bpActivations[j] * bpWeights[j] +

      bpBiases[j];

    var activation = Math.tanh(z);

    bpActivations.push(activation);

  }

  // Compare the output with the desired output.

  var output = bpActivations[LAYER_COUNT];

  var desired = bpInput * TARGET_GAIN;

  var error = output - desired;

  // Mean squared error for one output.

  bpLoss = 0.5 * error * error;

}

// =========================================
// BACKPROPAGATION
// =========================================

function bpBackward(dt) {

  var output = bpActivations[LAYER_COUNT];

  var desired = bpInput * TARGET_GAIN;

  // Derivative of the loss.

  var delta = output - desired;

  // Propagate the error backwards.

  for (var j = LAYER_COUNT - 1; j >= 0; j--) {

    var activation = bpActivations[j + 1];

    // Derivative of tanh.

    delta *= 1 - activation * activation;

    // Gradients for weight and bias.

    var weightGradient =

      delta * bpActivations[j];

    var biasGradient = delta;

    bpGradients[j] = delta;

    // Use the original weight for propagation.

    var oldWeight = bpWeights[j];

    // Gradient descent.

    bpWeights[j] -=

      LEARNING_RATE * weightGradient * dt;

    bpBiases[j] -=

      LEARNING_RATE * biasGradient * dt;

    bpWeights[j] = bpClamp(

      bpWeights[j],

      -WEIGHT_LIMIT,

      WEIGHT_LIMIT

    );

    bpBiases[j] = bpClamp(

      bpBiases[j],

      -WEIGHT_LIMIT,

      WEIGHT_LIMIT

    );

    delta *= oldWeight;

  }

}

// =========================================
// GEOMETRICAL MEMORY
// =========================================

function bpUpdateGeometry(dt) {

  var blend =

    1 - Math.exp(-dt * GEOMETRY_SMOOTHING);

  var memory =

    1 - Math.exp(-dt * MEMORY_SPEED);

  // The viewer's position determines
  // the desired spatial organization.
  // Horizontal movement walks through the
  // sequence of shapes, vertical movement
  // shifts the selection further
  // (top = lower shapes, bottom = higher shapes).

  var targetShape = bpTargetShape();

  bpStates[0] +=

    (targetShape - bpStates[0]) * blend;

  for (var j = 1; j < LAYER_COUNT; j++) {

    bpStates[j] +=

      (bpStates[j - 1] - bpStates[j]) *

      memory;

  }

  // The actual neural network parameters
  // determine the deformation of each layer.

  for (var j = 0; j < LAYER_COUNT; j++) {

    bpVisualWeights[j] +=

      (bpWeights[j] - bpVisualWeights[j]) *

      blend;

    bpVisualErrors[j] +=

      (bpGradients[j] - bpVisualErrors[j]) *

      blend;

  }

}

// =========================================
// GEOMETRICAL CONFIGURATIONS (8)
// =========================================

function bpGeometry(k, t, j) {

  var v = j / Math.max(1, LAYER_COUNT - 1);

  var q = v * 2 - 1;

  var c = Math.cos(t);
  var s = Math.sin(t);

  var x = 0;
  var y = 0;

  // 00 — COMPRESSION
  // Horizontal geometrical planes.

  if (k === 0) {

    x = 0.46 * c;

    y = q * 0.40 +

      (0.012 + 0.065 * q * q) * s;

  }

  // 01 — SPHERICAL PROJECTION

  else if (k === 1) {

    var latitude = q * 1.35;

    x = 0.46 * Math.cos(latitude) * c;

    y = 0.43 * Math.sin(latitude) +

      0.085 * Math.cos(latitude) * s;

  }

  // 02 — SHARED AXIS

  else if (k === 2) {

    x = q * 0.20 * (1 - c) +

      0.025 * c;

    y = 0.46 * s;

  }

  // 03 — INTERSECTING PLANES

  else if (k === 3) {

    var angle = q * 1.2;

    var px = 0.12 * c;
    var py = 0.46 * s;

    x = px * Math.cos(angle) -

      py * Math.sin(angle);

    y = px * Math.sin(angle) +

      py * Math.cos(angle);

  }

  // 04 — FIGURE EIGHT
  // Lemniscate that opens up across layers.

  else if (k === 4) {

    x = 0.46 * s;

    y = (0.10 + 0.14 * v) * Math.sin(2 * t);

  }

  // 05 — TREFOIL
  // Three-petal rose, nested.

  else if (k === 5) {

    var rose = (0.55 + 0.45 * Math.cos(3 * t)) *

      (0.45 + 0.55 * v);

    x = 0.46 * rose * c;

    y = 0.46 * rose * s;

  }

  // 06 — ASTROID
  // Four-pointed star, shrinking inwards.

  else if (k === 6) {

    var shrink = 1 - v * 0.55;

    x = 0.46 * shrink * c * c * c;

    y = 0.46 * shrink * s * s * s;

  }

  // 07 — SQUARE FIELD
  // Superellipse, rotating slightly per layer.

  else {

    var sx = Math.sign(c) * Math.pow(Math.abs(c), 0.45);
    var sy = Math.sign(s) * Math.pow(Math.abs(s), 0.45);

    var rot = q * 0.35;

    var size = 0.50 - 0.18 * (1 - v);

    x = size * (sx * Math.cos(rot) - sy * Math.sin(rot));

    y = size * (sx * Math.sin(rot) + sy * Math.cos(rot));

  }

  return { x: x, y: y };

}

// =========================================
// TRANSLATE LEARNING INTO GEOMETRY
// =========================================

function bpPoint(t, j) {

  var maxShape = SHAPE_COUNT - 1;

  var state = bpClamp(bpStates[j], 0, maxShape);

  var a = Math.floor(state);

  var b = Math.min(maxShape, a + 1);

  var blend = bpEase(state - a);

  var p = bpGeometry(a, t, j);

  var q = bpGeometry(b, t, j);

  var x = bpMix(p.x, q.x, blend);

  var y = bpMix(p.y, q.y, blend);

  // Learned weight.

  var weight = bpVisualWeights[j] - 0.92;

  // Backpropagated error.

  var error = bpVisualErrors[j];

  // Changes in the learned parameters
  // influence the shape of each layer.

  x += weight * 0.045 * Math.sin(2 * t);

  y += weight * 0.025 * Math.cos(t);

  // Errors introduce temporary tension.

  x += error *

    ERROR_DEFORMATION *

    0.20 * Math.sin(2 * t);

  y += error *

    ERROR_DEFORMATION *

    0.12 * Math.cos(t);

  return { x: x, y: y };

}

// =========================================
// GENERATE FULLSCREEN PATHS
// =========================================

function bpGeneratePaths() {

  bpPaths = [];

  var maxX = 0;
  var maxY = 0;

  for (var j = 0; j < LAYER_COUNT; j++) {

    var path = [];

    for (var i = 0; i < PATH_RESOLUTION; i++) {

      var t = i / PATH_RESOLUTION * bpTAU;

      var p = bpPoint(t, j);

      maxX = Math.max(maxX, Math.abs(p.x));

      maxY = Math.max(maxY, Math.abs(p.y));

      path.push(p);

    }

    bpPaths.push(path);

  }

  // Scale each axis independently so the
  // composition always fills the frame.
  // The circle radius is reserved as margin
  // so the outermost nodes are not cut off.

  var unit = Math.min(width, height);

  var margin = unit * CIRCLE_SIZE;

  var sx =

    Math.max(1, width * FILL_WIDTH - margin) /

    Math.max(0.0001, maxX * 2);

  var sy =

    Math.max(1, height * FILL_HEIGHT - margin) /

    Math.max(0.0001, maxY * 2);

  for (var j = 0; j < bpPaths.length; j++) {

    var path = bpPaths[j];

    for (var i = 0; i < path.length; i++) {

      path[i].x = width * 0.5 + path[i].x * sx;

      path[i].y = height * 0.5 + path[i].y * sy;

    }

    bpPaths[j] = bpResample(path);

  }

}

// =========================================
// ARC-LENGTH RESAMPLING
// =========================================

function bpResample(path) {

  var count = path.length;

  var distances = [0];

  var total = 0;

  for (var i = 0; i < count; i++) {

    var a = path[i];

    var b = path[(i + 1) % count];

    total += Math.hypot(

      b.x - a.x,

      b.y - a.y

    );

    distances.push(total);

  }

  var result = [];

  var index = 0;

  for (var i = 0; i < count; i++) {

    var target = i / count * total;

    while (

      index < count - 1 &&

      distances[index + 1] < target

    ) {

      index++;

    }

    var f =

      (target - distances[index]) /

      Math.max(

        0.000001,

        distances[index + 1] - distances[index]

      );

    var a = path[index];

    var b = path[(index + 1) % count];

    result.push({

      x: bpMix(a.x, b.x, f),

      y: bpMix(a.y, b.y, f)

    });

  }

  return result;

}

// =========================================
// SAMPLE PATH
// =========================================

function bpSample(j, phase) {

  var path = bpPaths[j];

  phase = ((phase % 1) + 1) % 1;

  var u = phase * path.length;

  var a = Math.floor(u);

  var b = (a + 1) % path.length;

  var f = u - a;

  return {

    x: bpMix(path[a].x, path[b].x, f),

    y: bpMix(path[a].y, path[b].y, f)

  };

}

// =========================================
// GENERATE CIRCULATING NODES
// =========================================

function bpGenerateNodes() {

  bpNodes = [];

  for (var j = 0; j < LAYER_COUNT; j++) {

    var row = [];

    var direction = j % 2 === 0 ? 1 : -1;

    for (var i = 0; i < NODES_PER_LAYER; i++) {

      var phase =

        i / NODES_PER_LAYER +

        bpTravel * direction +

        j * 0.027;

      var p = bpSample(j, phase);

      p.phase = phase;

      row.push(p);

    }

    bpNodes.push(row);

  }

}

// =========================================
// DRAW SINGLE OPTICAL LINES
// =========================================

function bpDrawStrings() {

  var unit = Math.min(width, height);

  noFill();

  stroke(FOREGROUND_COLOR);

  strokeWeight(

    Math.max(0.5, unit * STRING_WEIGHT)

  );

  // One continuous closed line per layer,
  // running through all of its points.

  for (var j = 0; j < LAYER_COUNT; j++) {

    var path = bpPaths[j];

    beginShape();

    for (var i = 0; i < path.length; i++) {

      vertex(path[i].x, path[i].y);

    }

    endShape(CLOSE);

  }

}

// =========================================
// DRAW INTERDEPENDENT CONNECTIONS
// =========================================

function bpDrawConnections() {

  var unit = Math.min(width, height);

  noFill();

  stroke(FOREGROUND_COLOR);

  strokeWeight(

    Math.max(0.35, unit * CONNECTION_WEIGHT)

  );

  for (var j = 0; j < LAYER_COUNT - 1; j++) {

    for (var i = 0; i < CONNECTION_COUNT; i++) {

      var index =

        Math.floor(i * NODES_PER_LAYER /

        CONNECTION_COUNT);

      var a = bpNodes[j][

        (index + j) % NODES_PER_LAYER

      ];

      var b = bpNodes[j + 1][

        (index + j + 2) % NODES_PER_LAYER

      ];

      var my = (a.y + b.y) * 0.5;

      var error = bpVisualErrors[j];

      var tension = error * unit * 0.15;

      bezier(

        a.x, a.y,

        a.x + tension, my,

        b.x - tension, my,

        b.x, b.y

      );

    }

  }

}

// =========================================
// DRAW FILLED CIRCLES
// =========================================

function bpDrawCircles() {

  var unit = Math.min(width, height);

  var diameter = unit * CIRCLE_SIZE;

  fill(FOREGROUND_COLOR);

  stroke(FOREGROUND_COLOR);

  strokeWeight(

    Math.max(0.8, unit * CIRCLE_STROKE)

  );

  for (var j = 0; j < bpNodes.length; j++) {

    for (var i = 0; i < bpNodes[j].length; i++) {

      var p = bpNodes[j][i];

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
// RESET LEARNING
// =========================================

function keyPressed() {

  if (key === "r" || key === "R") {

    bpInitialize();

  }

}

// =========================================
// UTILITIES
// =========================================

function bpMix(a, b, t) {

  return a + (b - a) * t;

}

function bpClamp(x, a, b) {

  return Math.max(a, Math.min(b, x));

}

function bpEase(t) {

  t = bpClamp(t, 0, 1);

  return t * t * (3 - 2 * t);

}
// Silas

function keyPressed() {
if (key === 's' || key === 'S') {
  saveCanvas('sketch_' + Date.now(), 'png');
}
}