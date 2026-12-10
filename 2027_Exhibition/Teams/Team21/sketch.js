
// REACTIVE SIGNS 2026
// INTERDEPENDENCE
// ERROR & CORRECTION
//
// Forward propagation
// Error detection
// Backpropagation
// Geometrical memory
// Continuous transformation
// Ring multiplication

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

// The 13 base shapes. The sketch rests in one of
// them and only moves on when the cursor travels
// far enough:
//
// 0  Wave planes
// 1  Coil
// 2  Cone coil
// 3  Vortex
// 4  Spherical projection
// 5  Tangent circles (asymmetrical)
// 6  Intersecting planes
// 7  Figure eight
// 8  Stacked wave loops
// 9  Concentric squares
// 10 Tilted loops (new)
// 11 Twisting ribbon (new)
// 12 Spiral sweep (new, asymmetrical)

var SHAPE_COUNT = 13;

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
// INDIVIDUAL NODE MOTION
// =========================================

// Every circle drifts forwards and backwards along
// its line on its own slow rhythm (fraction of the
// whole ring; one node spacing = 1 / NODES_PER_LAYER).
var NODE_DRIFT = 0.04;

// One slow wave travels through all layers and
// nodes, so the circles still act as one system.
var SYSTEM_WAVE = 0.02;

// Subtle individual breathing of the circle size.
var NODE_PULSE = 0.16;

// =========================================
// RING MULTIPLICATION
// =========================================

// Seconds between two multiplication / merge events.
var SPLIT_INTERVAL_MIN = 7;
var SPLIT_INTERVAL_MAX = 14;

// Lower = slower and softer (roughly 1 / speed seconds).
var SPLIT_SPEED = 0.45;

// How many rings may carry a twin at the same time.
var MAX_SPLIT_RINGS = 2;

// How far a twin separates from its parent.
var COPY_SHRINK = 0.10;     // 0.10 = 10% smaller
var COPY_ROTATION = 0.14;   // radians
var COPY_SHIFT = 0.018;     // fraction of the shorter side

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

// Ring multiplication (one entry per layer).

var bpSplit = [];
var bpSplitTarget = [];
var bpSplitAngle = [];
var bpSplitSign = [];
var bpSplitTimer = 4;

var bpPaths2 = [];
var bpNodes2 = [];

var bpNodeSeeds = [];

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

  // 04 — Rings multiply and merge.

  bpUpdateSplits(dt);

  // 05 — Construct the visual network.

  bpGeneratePaths();

  bpGenerateNodes();

  // 06 — Draw the network.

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

  bpSplit = [];
  bpSplitTarget = [];
  bpSplitAngle = [];
  bpSplitSign = [];
  bpSplitTimer = 4;

  bpNodeSeeds = [];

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

    bpSplit.push(0);
    bpSplitTarget.push(0);
    bpSplitAngle.push(0);
    bpSplitSign.push(1);

    // Every node gets its own rhythm.

    var seeds = [];

    for (var i = 0; i < NODES_PER_LAYER; i++) {

      seeds.push({

        w1: 0.12 + Math.random() * 0.26,
        w2: 0.30 + Math.random() * 0.40,
        p: Math.random() * bpTAU,
        a: NODE_DRIFT * (0.5 + Math.random() * 0.5)

      });

    }

    bpNodeSeeds.push(seeds);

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
// RING MULTIPLICATION
// =========================================

// Every few seconds one ring either grows a twin
// or an existing twin melts back into its parent.
// The twin starts exactly on top of the parent,
// so it seems to be plotted out of it.

function bpUpdateSplits(dt) {

  bpSplitTimer -= dt;

  if (bpSplitTimer <= 0) {

    bpSplitTimer =
      SPLIT_INTERVAL_MIN +
      Math.random() *
      (SPLIT_INTERVAL_MAX - SPLIT_INTERVAL_MIN);

    var active = [];
    var free = [];

    for (var j = 0; j < LAYER_COUNT; j++) {

      if (bpSplitTarget[j] > 0.5) active.push(j);
      else if (bpSplit[j] < 0.01) free.push(j);

    }

    var merge =
      active.length >= MAX_SPLIT_RINGS ||
      (active.length > 0 && Math.random() < 0.45) ||
      free.length === 0;

    if (merge && active.length > 0) {

      var m = active[Math.floor(Math.random() * active.length)];

      bpSplitTarget[m] = 0;

    } else if (free.length > 0) {

      var f = free[Math.floor(Math.random() * free.length)];

      bpSplitTarget[f] = 1;

      bpSplitAngle[f] = Math.random() * bpTAU;

      bpSplitSign[f] = Math.random() < 0.5 ? -1 : 1;

    }

  }

  var blend = 1 - Math.exp(-dt * SPLIT_SPEED);

  for (var j = 0; j < LAYER_COUNT; j++) {

    bpSplit[j] += (bpSplitTarget[j] - bpSplit[j]) * blend;

    if (bpSplitTarget[j] === 0 && bpSplit[j] < 0.002) {

      bpSplit[j] = 0;

    }

  }

}

// =========================================
// GEOMETRICAL CONFIGURATIONS (13)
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

  // 08 — STACKED WAVE LOOPS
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

  else if (k === 9) {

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

  // 10 — TILTED LOOPS
  // Flat ellipses leaning alternately left and
  // right, stacked and slightly shrinking.

  else if (k === 10) {

    var sz1 = 1 - 0.28 * v;

    var tilt1 = (j % 2 === 0 ? -1 : 1) *
      (0.38 - 0.10 * v);

    var ex1 = 0.46 * sz1 * c;
    var ey1 = 0.15 * sz1 * s;

    x = ex1 * Math.cos(tilt1) -
      ey1 * Math.sin(tilt1) +
      q * 0.05;

    y = ex1 * Math.sin(tilt1) +
      ey1 * Math.cos(tilt1) +
      q * 0.30;

  }

  // 11 — TWISTING RIBBON
  // Rings that seem to turn around a vertical
  // axis: wide, narrow, wide again.

  else if (k === 11) {

    var turn = v * Math.PI * 1.4;

    var wd = 0.12 + 0.34 * Math.abs(Math.cos(turn));

    x = wd * c + 0.14 * Math.sin(turn);

    y = 0.15 * s * (0.8 + 0.2 * Math.sin(turn)) +
      q * 0.28;

  }

  // 12 — SPIRAL SWEEP
  // Ellipses that rotate step by step while they
  // slide diagonally and get smaller, like the
  // loose spiral of the red poster.
  // Clearly asymmetrical.

  else {

    var sz2 = 1 - 0.55 * v;

    var tilt2 = -0.75 + v * 1.5;

    var ex2 = 0.46 * sz2 * c;
    var ey2 = 0.16 * sz2 * s;

    x = ex2 * Math.cos(tilt2) -
      ey2 * Math.sin(tilt2) +
      q * 0.10;

    y = ex2 * Math.sin(tilt2) +
      ey2 * Math.cos(tilt2) +
      q * 0.28;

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

  // Twins: copies of a ring that slowly separate
  // from their parent (shrink, rotate, shift).

  bpPaths2 = [];

  for (var j = 0; j < LAYER_COUNT; j++) {

    if (bpSplit[j] > 0.001) {

      bpPaths2.push(bpTwinPath(bpPaths[j], j));

    } else {

      bpPaths2.push(null);

    }

  }

}

// =========================================
// TWIN RING
// =========================================

function bpTwinPath(path, j) {

  var e = bpEase(bpSplit[j]);

  var unit = Math.min(width, height);

  var sc = 1 - COPY_SHRINK * e;

  var rot = bpSplitSign[j] * COPY_ROTATION * e;

  var cs = Math.cos(rot);
  var sn = Math.sin(rot);

  var shift = unit * COPY_SHIFT * e;

  var ox = Math.cos(bpSplitAngle[j]) * shift;
  var oy = Math.sin(bpSplitAngle[j]) * shift;

  var cx = width * 0.5;
  var cy = height * 0.5;

  var result = [];

  for (var i = 0; i < path.length; i++) {

    var dx = (path[i].x - cx) * sc;
    var dy = (path[i].y - cy) * sc;

    result.push({

      x: cx + dx * cs - dy * sn + ox,

      y: cy + dx * sn + dy * cs + oy

    });

  }

  return result;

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

function bpSample(path, phase) {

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
// INDIVIDUAL NODE RHYTHM
// =========================================

// Each node has its own slow drift along the line
// (independent), plus one shared wave that runs
// through all layers (system).

function bpNodeOffset(j, i) {

  var seed = bpNodeSeeds[j][i];

  var own =
    seed.a * (
      Math.sin(bpTime * seed.w1 + seed.p) +
      0.5 * Math.sin(bpTime * seed.w2 + seed.p * 2.3)
    );

  var system =
    SYSTEM_WAVE *
    Math.sin(bpTime * 0.35 - j * 0.9 + i * 0.45);

  return own + system;

}

// Subtle individual size breathing.

function bpPulse(j, i) {

  var seed = bpNodeSeeds[j][i];

  return 1 + NODE_PULSE *
    Math.sin(bpTime * seed.w2 * 1.5 + seed.p);

}

// =========================================
// GENERATE CIRCULATING NODES
// =========================================

function bpGenerateNodes() {

  bpNodes = [];
  bpNodes2 = [];

  for (var j = 0; j < LAYER_COUNT; j++) {

    var row = [];
    var row2 = [];

    var direction = j % 2 === 0 ? 1 : -1;

    for (var i = 0; i < NODES_PER_LAYER; i++) {

      var phase =
        i / NODES_PER_LAYER +
        bpTravel * direction +
        j * 0.027 +
        bpNodeOffset(j, i);

      var p = bpSample(bpPaths[j], phase);

      p.phase = phase;

      p.seed = i;

      row.push(p);

      // Twin nodes sit between the parent nodes
      // and follow their own rhythm.

      if (bpPaths2[j]) {

        var k = (i + 3) % NODES_PER_LAYER;

        var phase2 =
          (i + 0.5) / NODES_PER_LAYER +
          bpTravel * direction * 0.8 +
          j * 0.027 +
          bpNodeOffset(j, k);

        var p2 = bpSample(bpPaths2[j], phase2);

        p2.seed = k;

        row2.push(p2);

      }

    }

    bpNodes.push(row);
    bpNodes2.push(row2);

  }

}

// =========================================
// DRAW SINGLE OPTICAL LINES
// =========================================

function bpDrawClosed(path) {

  beginShape();

  for (var i = 0; i < path.length; i++) {

    vertex(path[i].x, path[i].y);

  }

  endShape(CLOSE);

}

function bpDrawLoops(weight, col) {

  noFill();

  strokeWeight(weight);

  // One continuous closed line per layer,
  // running through all of its points.

  for (var j = 0; j < LAYER_COUNT; j++) {

    stroke(col);

    bpDrawClosed(bpPaths[j]);

    // The twin fades in while it separates.

    if (bpPaths2[j]) {

      var e = bpEase(bpSplit[j]);

      stroke(

        red(col),
        green(col),
        blue(col),
        alpha(col) * e

      );

      bpDrawClosed(bpPaths2[j]);

    }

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

      var d = diameter * bpPulse(j, p.seed);

      ellipse(p.x, p.y, d, d);

    }

    // Twin nodes grow out of nothing.

    for (var i = 0; i < bpNodes2[j].length; i++) {

      var p2 = bpNodes2[j][i];

      var d2 =
        diameter *
        bpPulse(j, p2.seed) *
        bpEase(bpSplit[j]);

      if (d2 > 0.5) ellipse(p2.x, p2.y, d2, d2);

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
