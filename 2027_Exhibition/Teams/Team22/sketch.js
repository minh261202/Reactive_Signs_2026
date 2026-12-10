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
var NODES_PER_LAYER = 6;

// One single line between the points.
var STRING_WEIGHT = 0.0022;

var CIRCLE_SIZE = 0.019;
var CIRCLE_STROKE = 0.0022;

// Number of points per line (more = smoother)
var PATH_RESOLUTION = 600;

// Rounds off every sharp corner and tip.
// Radius in path points: 0 = off, 8 = clean,
// 14 = very soft.
var EDGE_SMOOTHING = 8;

// A very soft halo around the lines.
// 0 = off, 0.1 = subtle.
var GLOW_STRENGTH = 0.1;
var GLOW_WIDTH = 5.0;

// Thin connections between the circles of
// neighbouring layers.

var CROSS_CONNECTIONS = true;
var CONNECTION_COUNT = 2;
var CONNECTION_WEIGHT = 0.0014;

// =========================================
// MOVEMENT SETTINGS
// =========================================

// Speed of the circles travelling on the lines.

var FLOW_SPEED = 0.012;

// Smoothing of the raw cursor position.

var INPUT_SMOOTHING = 1.2;

// The 10 base shapes. The sketch rests in one of
// them and only moves on when the cursor travels
// far enough:
//
// 0 Wave planes
// 1 Coil
// 2 Cone coil
// 3 Vortex
// 4 Spherical projection
// 5 Tangent circles (asymmetrical)
// 6 Intersecting planes
// 7 Figure eight
// 8 Stacked wave loops
// 9 Concentric squares

var SHAPE_COUNT = 10;

// How many shapes the vertical cursor
// position can shift the selection by.

var VERTICAL_SHAPE_RANGE = 4.0;

// How much of the cursor range holds a pure
// base shape (0.5 = hold only, 0 = never hold).
// Smaller values = shorter, quicker morphs.

var HOLD_AMOUNT = 0.3;

// Transformation timing (seconds, larger = slower)

// How long the first layer needs to arrive.

var SHAPE_SMOOTH_TIME = 1.6;

// How long every following layer needs to
// follow the layer before it (creates a ripple).

var LAYER_SMOOTH_TIME = 0.55;

// Layers swirl slightly around the centre
// while they change shape (radians).

var TRANSITION_TWIST = 0.6;

// How calmly the drawing grows or shrinks to
// fill the frame (larger = faster).

var SCALE_SMOOTHING = 2.0;

// Learning only adds a very slight tension.
// 0 = perfectly clean shapes.

var ERROR_DEFORMATION = 0.12;

// =========================================
// LEARNING SETTINGS
// =========================================

var LEARNING_RATE = 0.35;

var TRAINING_STEPS = 3;

var TARGET_GAIN = 0.85;

var WEIGHT_LIMIT = 2.5;

var GEOMETRY_SMOOTHING = 1.0;

// =========================================
// GLOBAL VARIABLES
// =========================================

var bpTAU = Math.PI * 2;

var bpTime = 0;
var bpTravel = 0;
var bpLastTime = 0;
var bpDt = 0;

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
var bpVelocities = [];

var bpPaths = [];
var bpNodes = [];

// Smoothed scale that fits the drawing to the frame.

var bpScaleX = 0;
var bpScaleY = 0;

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
    // to the current cursor position.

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
  bpDt = dt;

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

  strokeJoin(ROUND);
  strokeCap(ROUND);

  bpDrawStrings();

  if (CROSS_CONNECTIONS) {

    bpDrawConnections();

  }

  bpDrawCircles();

}

// =========================================
// INITIALIZE THE NEURAL NETWORK
// =========================================

// The cursor selects a position in the sequence
// of base shapes. Around every base shape the
// position is held, so the sketch rests in one
// clean shape and only morphs in between.

function bpTargetShape() {

  var maxShape = SHAPE_COUNT - 1;

  var horizontal =
    (bpInput + 1) * 0.5 *
    (maxShape - VERTICAL_SHAPE_RANGE);

  var vertical =
    bpInputY * VERTICAL_SHAPE_RANGE;

  var u = bpClamp(
    horizontal + vertical,
    0,
    maxShape
  );

  var a = Math.floor(u);

  var f = u - a;

  var hold = bpClamp(HOLD_AMOUNT, 0, 0.49);

  var ramp = bpClamp(
    (f - hold) / Math.max(0.001, 1 - 2 * hold),
    0,
    1
  );

  return Math.min(maxShape, a + ramp);

}

function bpInitialize() {

  bpWeights = [];
  bpBiases = [];

  bpVisualWeights = [];
  bpVisualErrors = [];

  bpGradients = [];
  bpStates = [];
  bpVelocities = [];

  var startShape = bpTargetShape();

  for (var j = 0; j < LAYER_COUNT; j++) {

    bpWeights.push(0.92);

    bpBiases.push(0);

    bpGradients.push(0);

    bpVisualWeights.push(0.92);

    bpVisualErrors.push(0);

    // Every layer starts in the current shape.

    bpStates.push(startShape);

    bpVelocities.push(0);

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

// Critically damped spring: accelerates gently,
// glides, and settles without overshooting.

function bpSmoothDamp(j, target, smoothTime, dt) {

  if (dt <= 0) return bpStates[j];

  var omega = 2 / Math.max(0.0001, smoothTime);

  var x = omega * dt;

  var decay =
    1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);

  var change = bpStates[j] - target;

  var temp = (bpVelocities[j] + omega * change) * dt;

  bpVelocities[j] =
    (bpVelocities[j] - omega * temp) * decay;

  return target + (change + temp) * decay;

}

function bpUpdateGeometry(dt) {

  var blend =
    1 - Math.exp(-dt * GEOMETRY_SMOOTHING);

  // The first layer glides towards the shape
  // selected by the viewer. Every other layer
  // follows the layer before it, which makes
  // the transformation ripple through the stack.

  bpStates[0] = bpSmoothDamp(
    0,
    bpTargetShape(),
    SHAPE_SMOOTH_TIME,
    dt
  );

  for (var j = 1; j < LAYER_COUNT; j++) {

    bpStates[j] = bpSmoothDamp(
      j,
      bpStates[j - 1],
      LAYER_SMOOTH_TIME,
      dt
    );

  }

  // The actual neural network parameters
  // determine a very slight deformation.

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
// GEOMETRICAL CONFIGURATIONS (10)
// =========================================

function bpGeometry(k, t, j) {

  var v = j / Math.max(1, LAYER_COUNT - 1);

  var q = v * 2 - 1;

  var c = Math.cos(t);
  var s = Math.sin(t);

  var x = 0;
  var y = 0;

  // 00 — WAVE PLANES
  // Horizontal planes carrying a standing wave,
  // each one shifted in phase.

  if (k === 0) {

    x = 0.46 * c;

    y = q * 0.36 +
      0.07 * Math.sin(3 * t + q * 2.2);

  }

  // 01 — COIL
  // Stacked, slightly tilted rings that overlap
  // like the turns of a spring.

  else if (k === 1) {

    x = 0.46 * c;

    y = q * 0.30 +
      0.16 * s +
      0.05 * c;

  }

  // 02 — CONE COIL
  // The same spring, tapering towards the bottom.

  else if (k === 2) {

    var taper = 1 - 0.6 * v;

    x = 0.46 * taper * c;

    y = q * 0.32 +
      taper * (0.15 * s + 0.04 * c);

  }

  // 03 — VORTEX
  // Tilted rings that shrink, drift and wind
  // downwards like a loose spiral.
  // Clearly asymmetrical.

  else if (k === 3) {

    var ra = 0.46 * (1 - 0.60 * v);

    var rb = 0.22 * (1 - 0.30 * v);

    var tilt = -0.30 * (1 - 0.5 * v);

    var vx = ra * c;
    var vy = rb * s;

    x = vx * Math.cos(tilt) -
      vy * Math.sin(tilt) +
      (0.10 * v - 0.04);

    y = vx * Math.sin(tilt) +
      vy * Math.cos(tilt) +
      (-0.30 + 0.60 * v);

  }

  // 04 — SPHERICAL PROJECTION
  // Latitudes of a sphere. Symmetrical.

  else if (k === 4) {

    var latitude = q * 1.35;

    x = 0.46 * Math.cos(latitude) * c;

    y = 0.43 * Math.sin(latitude) +
      0.085 * Math.cos(latitude) * s;

  }

  // 05 — TANGENT CIRCLES
  // Nested circles that all touch in one point
  // on the right. Clearly asymmetrical.

  else if (k === 5) {

    var w = 0.12 + 0.88 * v;

    x = 0.46 - 0.46 * w * (1 - c);

    y = 0.46 * w * s;

  }

  // 06 — INTERSECTING PLANES
  // A fan of ellipses around the centre.

  else if (k === 6) {

    var angle = q * 1.2;

    var px = 0.12 * c;
    var py = 0.46 * s;

    x = px * Math.cos(angle) -
      py * Math.sin(angle);

    y = px * Math.sin(angle) +
      py * Math.cos(angle);

  }

  // 07 — FIGURE EIGHT
  // Lemniscates, nested.

  else if (k === 7) {

    x = 0.46 * s;

    y = (0.10 + 0.14 * v) * Math.sin(2 * t);

  }

  // =========================================
  // 08 — STACKED WAVE LOOPS
  // NEW SHAPE
  // =========================================
  //
  // Five horizontal loops stacked vertically.
  // The upper layers form flowing S-curves,
  // the central layer forms a figure eight,
  // and the lower layers mirror the upper ones.

  else if (k === 8) {

    x = 0.46 * c;

    y = q * 0.36 -
      q * 0.075 * Math.sin(Math.PI * c) +
      (0.045 + 0.025 * (1 - Math.abs(q))) *
      Math.sin(2 * t);

  }

  // 09 — CONCENTRIC SQUARES
  // Rounded squares that alternate with diamonds.

  else {

    var sx =
      Math.sign(c) * Math.pow(Math.abs(c), 0.55);

    var sy =
      Math.sign(s) * Math.pow(Math.abs(s), 0.55);

    var turned = j % 2 === 1;

    var rot = turned ? Math.PI / 4 : 0;

    var size = 0.50 * (0.25 + 0.75 * v) *
      (turned ? 0.74 : 1);

    x = size *
      (sx * Math.cos(rot) - sy * Math.sin(rot));

    y = size *
      (sx * Math.sin(rot) + sy * Math.cos(rot));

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

  // While a layer changes shape it swirls
  // slightly around the centre.

  var v = j / Math.max(1, LAYER_COUNT - 1);

  var q = v * 2 - 1;

  var twist =
    Math.sin(blend * Math.PI) *
    q * TRANSITION_TWIST;

  var p = bpGeometry(a, t + twist, j);

  var r = bpGeometry(b, t + twist, j);

  var x = bpMix(p.x, r.x, blend);

  var y = bpMix(p.y, r.y, blend);

  // Learned weight.

  var weight = bpVisualWeights[j] - 0.92;

  // Backpropagated error.

  var error = bpVisualErrors[j];

  // Slight tension from learning.

  x += ERROR_DEFORMATION *
    (weight * 0.045 + error * 0.20) *
    Math.sin(2 * t);

  y += ERROR_DEFORMATION *
    (weight * 0.025 + error * 0.12) *
    Math.cos(t);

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
  // composition fills the frame. The circle
  // radius is reserved as margin so the
  // outermost nodes are not cut off.

  var unit = Math.min(width, height);

  var margin = unit * CIRCLE_SIZE;

  var targetX =
    Math.max(1, width * FILL_WIDTH - margin) /
    Math.max(0.0001, maxX * 2);

  var targetY =
    Math.max(1, height * FILL_HEIGHT - margin) /
    Math.max(0.0001, maxY * 2);

  // The scale shrinks at once when needed but
  // grows back slowly, so the frame stays calm.

  if (bpScaleX <= 0 || bpScaleY <= 0) {

    bpScaleX = targetX;
    bpScaleY = targetY;

  }

  var scaleBlend =
    1 - Math.exp(-bpDt * SCALE_SMOOTHING);

  bpScaleX += (targetX - bpScaleX) * scaleBlend;
  bpScaleY += (targetY - bpScaleY) * scaleBlend;

  bpScaleX = Math.min(bpScaleX, targetX);
  bpScaleY = Math.min(bpScaleY, targetY);

  for (var j = 0; j < bpPaths.length; j++) {

    var path = bpPaths[j];

    for (var i = 0; i < path.length; i++) {

      path[i].x =
        width * 0.5 + path[i].x * bpScaleX;

      path[i].y =
        height * 0.5 + path[i].y * bpScaleY;

    }

    // Even spacing first, then round off
    // every corner.

    bpPaths[j] = bpSmoothPath(bpResample(path));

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
// EDGE SMOOTHING
// =========================================

// Gaussian blur along the closed line.
// Sharp tips and cusps become soft curves,
// smooth parts are left untouched.

function bpSmoothPath(path) {

  var radius = Math.round(EDGE_SMOOTHING);

  if (radius < 1) return path;

  var count = path.length;

  var sigma = radius * 0.5;

  var weights = [];

  var sum = 0;

  for (var k = -radius; k <= radius; k++) {

    var w = Math.exp(
      -(k * k) / (2 * sigma * sigma)
    );

    weights.push(w);

    sum += w;

  }

  var result = [];

  for (var i = 0; i < count; i++) {

    var x = 0;
    var y = 0;

    for (var k = -radius; k <= radius; k++) {

      var p =
        path[((i + k) % count + count) % count];

      var w = weights[k + radius];

      x += p.x * w;

      y += p.y * w;

    }

    result.push({

      x: x / sum,

      y: y / sum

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

function bpDrawLoops(weight, col) {

  noFill();

  stroke(col);

  strokeWeight(weight);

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

function bpDrawStrings() {

  var unit = Math.min(width, height);

  var weight = Math.max(
    0.5,
    unit * STRING_WEIGHT
  );

  // Soft halo.

  if (GLOW_STRENGTH > 0) {

    var glow = color(FOREGROUND_COLOR);

    glow.setAlpha(
      255 * bpClamp(GLOW_STRENGTH, 0, 1)
    );

    bpDrawLoops(weight * GLOW_WIDTH, glow);

  }

  // Crisp line.

  bpDrawLoops(weight, color(FOREGROUND_COLOR));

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
        Math.floor(
          i * NODES_PER_LAYER / CONNECTION_COUNT
        );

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

// Quintic ease in/out: very soft start and end.

function bpEase(t) {

  t = bpClamp(t, 0, 1);

  return t * t * t * (t * (t * 6 - 15) + 10);

}

// Silas

function keyPressed() {
if (key === 's' || key === 'S') {
  saveCanvas('sketch_' + Date.now(), 'png');
}
}