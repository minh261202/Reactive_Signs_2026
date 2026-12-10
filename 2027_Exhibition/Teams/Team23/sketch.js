// ============================================================
// REACTIVE SIGNS 2026
// INTERDEPENDENCE — ERROR & CORRECTION
// DIAGRAM EDITION
//
// Forward propagation
// Backpropagation
// Geometrical memory
// Continuous transformation
// Silas
// ============================================================


// ============================================================
// 01 — VISUAL SETTINGS
// ============================================================

var BACKGROUND_COLOR = 0;
var FOREGROUND_COLOR = 255;

var FILL_WIDTH = 0.94;
var FILL_HEIGHT = 0.94;

var LAYER_COUNT = 5;
var NODES_PER_LAYER = 6;
var PATH_RESOLUTION = 600;

var STRING_WEIGHT = 0.0013;
var CIRCLE_SIZE = 0.011;
var EDGE_SMOOTHING = 6;


// ============================================================
// 02 — GRAPHICAL ELEMENTS
// ============================================================

// Switch individual elements on or off.

var DIAGRAM_CONTOURS = true;
var DIAGRAM_DOTS = true;
var DIAGRAM_CAPSULES = true;
var DIAGRAM_LABELS = true;
var DIAGRAM_NODES = true;

var GRAPHIC_FIELD = false;
var GRAPHIC_SIGNALS = true;
var GRAPHIC_MEMORY = true;

var CROSS_CONNECTIONS = true;

// Outlined double lines.

var CONTOUR_WIDTH = 0.007;
var CONTOUR_STROKE = 0.0012;

// Dotted trajectories.

var DOT_COUNT = 100;
var DOT_SIZE = 0.0045;
var DOT_STROKE = 0.0009;

// Fragmented outlined strokes.

var CAPSULE_COUNT = 12;
var CAPSULE_LENGTH = 0.045;
var CAPSULE_WIDTH = 0.008;
var CAPSULE_STROKE = 0.0012;

// Editorial annotations.

var LABEL_SIZE = 0.017;
var LABEL_FONT = "Georgia";
var LABEL_OPACITY = 210;

// Connections.

var CONNECTION_COUNT = 3;
var CONNECTION_WEIGHT = 0.0008;

// Optical field.

var FIELD_COUNT = 32;
var FIELD_OPACITY = 65;

// Memory of previous configurations.

var MEMORY_DURATION = 3.8;
var MEMORY_COUNT = 3;
var MEMORY_OPACITY = 75;


// ============================================================
// 03 — INTERACTION SETTINGS
// ============================================================

var START_SHAPE = 4;

var MOVE_THRESHOLD = 0.08;
var TRACK_SMOOTHING = 4.0;

var GESTURE_DISTANCE = 0.17;
var STEP_COOLDOWN = 2.2;

var STILL_TIME = 0.5;
var GESTURE_RESET = 0.5;

var ACTIVITY_RISE = 3.5;
var ACTIVITY_FALL = 2.4;

var INPUT_SMOOTHING = 1.2;


// ============================================================
// 04 — MOVEMENT SETTINGS
// ============================================================

var FLOW_SPEED = 0.025;

var NODE_DRIFT = 0.035;
var SYSTEM_WAVE = 0.02;
var NODE_PULSE = 0.15;
var NODE_SPEED = 1.4;

var SHAPE_SMOOTH_TIME = 1.6;
var LAYER_SMOOTH_TIME = 0.5;

var TRANSITION_TWIST = 0.35;
var SCALE_SMOOTHING = 2.0;

var ERROR_DEFORMATION = 0.16;


// ============================================================
// 05 — LEARNING SETTINGS
// ============================================================

var LEARNING_RATE = 0.35;
var TRAINING_STEPS = 3;
var TARGET_GAIN = 0.85;
var WEIGHT_LIMIT = 2.5;
var GEOMETRY_SMOOTHING = 1.0;


// ============================================================
// 06 — GEOMETRICAL CONFIGURATIONS
// ============================================================

// 00 — Wave planes
// 01 — Vertical coil
// 02 — Concentric rings
// 03 — Vortex
// 04 — Diagonal chain
// 05 — Tangent circles
// 06 — Intersecting planes
// 07 — Figure eight
// 08 — Lissajous weave
// 09 — Concentric squares
// 10 — Tilted loops
// 11 — Twisting ribbon
// 12 — Spiral sweep
// 13 — Architectural arches
// 14 — Oblique superellipses
//
// The trefoil / flower shape has been removed.

var SHAPE_COUNT = 15;

var SHAPE_NAMES = [
  "Wave planes",
  "Vertical coil",
  "Concentric rings",
  "Vortex",
  "Diagonal chain",
  "Tangent circles",
  "Intersecting planes",
  "Figure eight",
  "Lissajous weave",
  "Concentric squares",
  "Tilted loops",
  "Twisting ribbon",
  "Spiral sweep",
  "Architectural arches",
  "Oblique superellipses"
];

var DIAGRAM_TERMS = [
  "Forward propagation",
  "Interdependence",
  "Geometrical memory",
  "Error & correction",
  "Backpropagation"
];


// ============================================================
// 07 — GLOBAL VARIABLES
// ============================================================

var bpTAU = Math.PI * 2;

var bpTime = 0;
var bpTravel = 0;

var bpLastTime = 0;
var bpDt = 0;

var bpTarget = 0;
var bpInput = 0;

var bpMouseSeen = false;

var bpTrackX = 0.5;
var bpTrackY = 0.5;
var bpTrackValid = false;

var bpActivity = 0;
var bpSpeed = 0;

var bpGestureX = 0;
var bpGestureY = 0;

var bpStillTimer = 0;
var bpSinceStep = 999;
var bpStepLocked = false;

var bpShapeTarget = START_SHAPE;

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
var bpNodeSeeds = [];

var bpEchoes = [];

var bpScaleX = 0;
var bpScaleY = 0;

var bpLoss = 0;
var bpReady = false;


// ============================================================
// 08 — SETUP
// ============================================================

function setup() {

  if (typeof createPosterCanvas === "function") {

    createPosterCanvas();

  } else {

    createCanvas(windowWidth, windowHeight);

  }

  bpLastTime = millis();

  strokeJoin(ROUND);
  strokeCap(ROUND);

}


// ============================================================
// 09 — MAIN LOOP
// ============================================================

function draw() {

  background(BACKGROUND_COLOR);

  if (width < 1 || height < 1) return;

  if (!bpReady) {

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


  // 01 — Detect viewer movement.

  bpInteraction(dt);


  // 02 — Motion only while somebody moves.

  bpTime += dt * bpActivity * NODE_SPEED;

  bpTravel += dt * FLOW_SPEED * bpActivity;


  // 03 — Neural network learning.

  for (var i = 0; i < TRAINING_STEPS; i++) {

    bpForward();

    bpBackward(
      dt * bpActivity / TRAINING_STEPS
    );

  }


  // 04 — Update geometry.

  bpUpdateGeometry(dt);

  bpGeneratePaths();

  bpGenerateNodes();

  bpUpdateMemory(dt);


  // 05 — Draw the graphical system.

  strokeJoin(ROUND);
  strokeCap(ROUND);

  if (GRAPHIC_MEMORY) {

    bpDrawMemory();

  }

  if (GRAPHIC_FIELD) {

    bpDrawGraphicField();

  }

  if (CROSS_CONNECTIONS) {

    bpDrawConnections();

  }

  bpDrawStrings();

  if (DIAGRAM_CONTOURS) {

    bpDrawContours();

  }

  if (DIAGRAM_DOTS) {

    bpDrawDottedPaths();

  }

  if (DIAGRAM_CAPSULES) {

    bpDrawCapsules();

  }

  if (GRAPHIC_SIGNALS) {

    bpDrawSignals();

  }

  if (DIAGRAM_NODES) {

    bpDrawNodes();

  }

  if (DIAGRAM_LABELS) {

    bpDrawAnnotations();

  }

}


// ============================================================
// 10 — INITIALIZE NEURAL NETWORK
// ============================================================

function bpInitialize() {

  bpWeights = [];
  bpBiases = [];

  bpActivations = [];
  bpGradients = [];

  bpVisualWeights = [];
  bpVisualErrors = [];

  bpStates = [];
  bpVelocities = [];

  bpNodeSeeds = [];

  bpEchoes = [];

  bpScaleX = 0;
  bpScaleY = 0;

  for (var j = 0; j < LAYER_COUNT; j++) {

    bpWeights.push(0.92);

    bpBiases.push(0);

    bpGradients.push(0);

    bpVisualWeights.push(0.92);

    bpVisualErrors.push(0);

    bpStates.push(bpShapeTarget);

    bpVelocities.push(0);

    var seeds = [];

    for (var i = 0; i < NODES_PER_LAYER; i++) {

      seeds.push({

        w1: 0.12 + Math.random() * 0.26,

        w2: 0.30 + Math.random() * 0.40,

        p: Math.random() * bpTAU,

        a: NODE_DRIFT *
          (0.5 + Math.random() * 0.5)

      });

    }

    bpNodeSeeds.push(seeds);

  }

}


// ============================================================
// 11 — FULLSCREEN RESIZING
// ============================================================

function windowResized() {

  if (typeof createPosterCanvas !== "function") {

    resizeCanvas(windowWidth, windowHeight);

  }

  bpScaleX = 0;
  bpScaleY = 0;

  bpEchoes = [];

}


// ============================================================
// 12 — CAMERA / MOUSE INTERACTION
// ============================================================

function bpInteraction(dt) {

  var x = 0.5;
  var y = 0.5;

  var valid = false;

  if (mouseX !== 0 || mouseY !== 0) {

    bpMouseSeen = true;

  }

  if (bpMouseSeen) {

    x = mouseX / width;
    y = mouseY / height;

    valid = true;

  }


  // Existing poster tracking system.

  if (
    typeof poster !== "undefined" &&
    poster &&
    poster.posNormal
  ) {

    if (
      Number.isFinite(poster.posNormal.x) &&
      Number.isFinite(poster.posNormal.y)
    ) {

      x = poster.posNormal.x;
      y = poster.posNormal.y;

      valid = true;

    }

  }


  // Nobody detected.

  if (
    !valid ||
    !Number.isFinite(x) ||
    !Number.isFinite(y)
  ) {

    bpTrackValid = false;

    bpUpdateGesture(0, 0, 0, dt);

    return;

  }

  x = bpClamp(x, 0, 1);
  y = bpClamp(y, 0, 1);


  // Avoid false movement when tracking begins.

  if (!bpTrackValid) {

    bpTrackX = x;
    bpTrackY = y;

    bpTarget = x * 2 - 1;

    bpTrackValid = true;

  }


  // Smooth tracked movement.

  var trackBlend =
    1 - Math.exp(-dt * TRACK_SMOOTHING);

  var dx = (x - bpTrackX) * trackBlend;

  var dy = (y - bpTrackY) * trackBlend;

  bpTrackX += dx;
  bpTrackY += dy;

  var speed = Math.hypot(dx, dy) /
    Math.max(0.0001, dt);

  bpUpdateGesture(speed, dx, dy, dt);


  // Feed the position into the neural network.

  bpTarget = bpTrackX * 2 - 1;

  var blend =
    1 - Math.exp(-dt * INPUT_SMOOTHING);

  bpInput +=
    (bpTarget - bpInput) * blend;

}


// ============================================================
// 13 — ONE GESTURE = ONE TRANSFORMATION
// ============================================================

function bpUpdateGesture(speed, dx, dy, dt) {

  var moving = speed > MOVE_THRESHOLD;

  bpSpeed +=
    (speed - bpSpeed) *
    (1 - Math.exp(-dt * 5));

  var rate = moving
    ? ACTIVITY_RISE
    : ACTIVITY_FALL;

  bpActivity +=
    ((moving ? 1 : 0) - bpActivity) *
    (1 - Math.exp(-dt * rate));

  if (!moving && bpActivity < 0.01) {

    bpActivity = 0;

  }

  bpSinceStep += dt;

  if (moving) {

    bpStillTimer = 0;

    if (!bpStepLocked) {

      bpGestureX += dx;
      bpGestureY += dy;

      var ax = Math.abs(bpGestureX);
      var ay = Math.abs(bpGestureY);

      if (
        Math.max(ax, ay) > GESTURE_DISTANCE
      ) {

        var direction = ax >= ay

          ? (bpGestureX > 0 ? 1 : -1)

          : (bpGestureY > 0 ? 1 : -1);


        // Remember the previous geometry.

        bpCaptureMemory();


        // Trigger the next transformation.

        bpShapeTarget += direction;

        bpStepLocked = true;

        bpSinceStep = 0;

        bpGestureX = 0;
        bpGestureY = 0;

      }

    }

  } else {

    bpStillTimer += dt;

    if (bpStillTimer > GESTURE_RESET) {

      bpGestureX = 0;
      bpGestureY = 0;

    }

    if (
      bpStepLocked &&
      bpSinceStep >= STEP_COOLDOWN &&
      bpStillTimer >= STILL_TIME
    ) {

      bpStepLocked = false;

    }

  }

}


// ============================================================
// 14 — FORWARD PROPAGATION
// ============================================================

function bpForward() {

  bpActivations = [bpInput];

  for (var j = 0; j < LAYER_COUNT; j++) {

    var z =
      bpActivations[j] * bpWeights[j] +
      bpBiases[j];

    var activation = Math.tanh(z);

    bpActivations.push(activation);

  }

  var output = bpActivations[LAYER_COUNT];

  var desired = bpInput * TARGET_GAIN;

  var error = output - desired;

  bpLoss = 0.5 * error * error;

}


// ============================================================
// 15 — BACKPROPAGATION
// ============================================================

function bpBackward(dt) {

  var output = bpActivations[LAYER_COUNT];

  var desired = bpInput * TARGET_GAIN;

  var delta = output - desired;

  for (var j = LAYER_COUNT - 1; j >= 0; j--) {

    var activation = bpActivations[j + 1];

    delta *= 1 - activation * activation;

    var weightGradient =
      delta * bpActivations[j];

    var biasGradient = delta;

    bpGradients[j] = delta;

    var oldWeight = bpWeights[j];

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


// ============================================================
// 16 — SMOOTH GEOMETRICAL TRANSFORMATION
// ============================================================

function bpSmoothDamp(j, target, smoothTime, dt) {

  if (dt <= 0) return bpStates[j];

  var omega =
    2 / Math.max(0.0001, smoothTime);

  var x = omega * dt;

  var decay =
    1 / (
      1 +
      x +
      0.48 * x * x +
      0.235 * x * x * x
    );

  var change = bpStates[j] - target;

  var temp =
    (bpVelocities[j] + omega * change) * dt;

  bpVelocities[j] =
    (bpVelocities[j] - omega * temp) *
    decay;

  return target + (change + temp) * decay;

}


function bpUpdateGeometry(dt) {

  var blend =
    1 - Math.exp(
      -dt * bpActivity * GEOMETRY_SMOOTHING
    );

  bpStates[0] = bpSmoothDamp(
    0,
    bpShapeTarget,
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

  for (var j = 0; j < LAYER_COUNT; j++) {

    bpVisualWeights[j] +=
      (bpWeights[j] - bpVisualWeights[j]) *
      blend;

    bpVisualErrors[j] +=
      (bpGradients[j] - bpVisualErrors[j]) *
      blend;

  }

}


// ============================================================
// 17 — GEOMETRICAL CONFIGURATIONS
// ============================================================

function bpGeometry(k, t, j) {

  var v = j / Math.max(1, LAYER_COUNT - 1);

  var q = v * 2 - 1;

  var c = Math.cos(t);
  var s = Math.sin(t);

  var x = 0;
  var y = 0;


  // ----------------------------------------------------------
  // 00 — WAVE PLANES
  // ----------------------------------------------------------

  if (k === 0) {

    x = 0.46 * c;

    y = q * 0.34 +
      0.065 * Math.sin(3 * t + q * 2.2) +
      0.025 * s;

  }


  // ----------------------------------------------------------
  // 01 — VERTICAL COIL
  // ----------------------------------------------------------

  else if (k === 1) {

    x = q * 0.30 +
      0.16 * c +
      0.05 * s;

    y = 0.46 * s;

  }


  // ----------------------------------------------------------
  // 02 — CONCENTRIC RINGS
  // ----------------------------------------------------------

  else if (k === 2) {

    var rr = 0.14 + 0.86 * v;

    x = 0.46 * rr * c;

    y = 0.46 * rr * s;

  }


  // ----------------------------------------------------------
  // 03 — VORTEX
  // ----------------------------------------------------------

  else if (k === 3) {

    var ra = 0.46 * (1 - 0.60 * v);

    var rb = 0.22 * (1 - 0.30 * v);

    var tilt = -0.30 * (1 - 0.5 * v);

    var vx = ra * c;
    var vy = rb * s;

    x =
      vx * Math.cos(tilt) -
      vy * Math.sin(tilt) +
      (0.10 * v - 0.04);

    y =
      vx * Math.sin(tilt) +
      vy * Math.cos(tilt) +
      (-0.30 + 0.60 * v);

  }


  // ----------------------------------------------------------
  // 04 — DIAGONAL CHAIN
  // ----------------------------------------------------------

  else if (k === 4) {

    x = q * 0.28 + 0.20 * c;

    y = q * 0.28 + 0.20 * s;

  }


  // ----------------------------------------------------------
  // 05 — TANGENT CIRCLES
  // ----------------------------------------------------------

  else if (k === 5) {

    var w = 0.12 + 0.88 * v;

    x = 0.46 - 0.46 * w * (1 - c);

    y = 0.46 * w * s;

  }


  // ----------------------------------------------------------
  // 06 — INTERSECTING PLANES
  // ----------------------------------------------------------

  else if (k === 6) {

    var angle = q * 1.2;

    var px = 0.12 * c;
    var py = 0.46 * s;

    x =
      px * Math.cos(angle) -
      py * Math.sin(angle);

    y =
      px * Math.sin(angle) +
      py * Math.cos(angle);

  }


  // ----------------------------------------------------------
  // 07 — FIGURE EIGHT
  // ----------------------------------------------------------

  else if (k === 7) {

    x = 0.46 * s;

    y =
      (0.10 + 0.14 * v) *
      Math.sin(2 * t);

  }


  // ----------------------------------------------------------
  // 08 — LISSAJOUS WEAVE
  // ----------------------------------------------------------

  else if (k === 8) {

    x = 0.46 *
      Math.sin(2 * t + q * 0.7);

    y = 0.46 *
      Math.sin(3 * t);

  }


  // ----------------------------------------------------------
  // 09 — CONCENTRIC SQUARES
  // ----------------------------------------------------------

  else if (k === 9) {

    var sx =
      Math.sign(c) *
      Math.pow(Math.abs(c), 0.55);

    var sy =
      Math.sign(s) *
      Math.pow(Math.abs(s), 0.55);

    var turned = j % 2 === 1;

    var rot = turned ? Math.PI / 4 : 0;

    var size =
      0.50 *
      (0.25 + 0.75 * v) *
      (turned ? 0.74 : 1);

    x = size * (
      sx * Math.cos(rot) -
      sy * Math.sin(rot)
    );

    y = size * (
      sx * Math.sin(rot) +
      sy * Math.cos(rot)
    );

  }


  // ----------------------------------------------------------
  // 10 — TILTED LOOPS
  // ----------------------------------------------------------

  else if (k === 10) {

    var sz1 = 1 - 0.28 * v;

    var tilt1 =
      (j % 2 === 0 ? -1 : 1) *
      (0.38 - 0.10 * v);

    var ex1 = 0.46 * sz1 * c;

    var ey1 = 0.15 * sz1 * s;

    x =
      ex1 * Math.cos(tilt1) -
      ey1 * Math.sin(tilt1) +
      q * 0.05;

    y =
      ex1 * Math.sin(tilt1) +
      ey1 * Math.cos(tilt1) +
      q * 0.30;

  }


  // ----------------------------------------------------------
  // 11 — TWISTING RIBBON
  // ----------------------------------------------------------

  else if (k === 11) {

    var turn = v * Math.PI * 1.4;

    var wd =
      0.12 + 0.34 *
      Math.abs(Math.cos(turn));

    x = wd * c +
      0.14 * Math.sin(turn);

    y =
      0.15 * s *
      (0.8 + 0.2 * Math.sin(turn)) +
      q * 0.28;

  }


  // ----------------------------------------------------------
  // 12 — SPIRAL SWEEP
  // ----------------------------------------------------------

  else if (k === 12) {

    var sz2 = 1 - 0.55 * v;

    var tilt2 = -0.75 + v * 1.5;

    var ex2 = 0.46 * sz2 * c;

    var ey2 = 0.16 * sz2 * s;

    x =
      ex2 * Math.cos(tilt2) -
      ey2 * Math.sin(tilt2) +
      q * 0.10;

    y =
      ex2 * Math.sin(tilt2) +
      ey2 * Math.cos(tilt2) +
      q * 0.28;

  }


  // ----------------------------------------------------------
  // 13 — ARCHITECTURAL ARCHES
  //
  // Nested structures inspired by architectural
  // plans, colonnades and structural diagrams.
  // ----------------------------------------------------------

  else if (k === 13) {

    var archScale = 0.28 + v * 0.72;

    var ax =
      Math.sign(c) *
      Math.pow(Math.abs(c), 0.45);

    var ay = s >= 0

      ? Math.pow(s, 0.55)

      : -Math.pow(-s, 1.6);

    x =
      0.42 * archScale * ax +
      q * 0.07;

    y =
      0.46 * archScale * ay -
      q * 0.09;

  }


  // ----------------------------------------------------------
  // 14 — OBLIQUE SUPERELLIPSES
  //
  // Angular, asymmetrical and more graphical
  // than the previous flower-like configuration.
  // ----------------------------------------------------------

  else {

    var power = 0.40 + v * 0.35;

    var ux =
      Math.sign(c) *
      Math.pow(Math.abs(c), power);

    var uy =
      Math.sign(s) *
      Math.pow(Math.abs(s), power);

    var rotation = -0.65 + v * 1.3;

    var rw = 0.22 + v * 0.20;

    var rh = 0.12 + v * 0.16;

    var xx = ux * rw;
    var yy = uy * rh;

    x =
      xx * Math.cos(rotation) -
      yy * Math.sin(rotation) +
      q * 0.12;

    y =
      xx * Math.sin(rotation) +
      yy * Math.cos(rotation) -
      q * 0.08;

  }

  return { x: x, y: y };

}


// ============================================================
// 18 — TRANSLATE LEARNING INTO GEOMETRY
// ============================================================

function bpPoint(t, j) {

  var state = bpStates[j];

  var a = Math.floor(state);

  var blend = state - a;

  var v = j / Math.max(1, LAYER_COUNT - 1);

  var q = v * 2 - 1;

  var twist =
    Math.sin(blend * Math.PI) *
    q * TRANSITION_TWIST;

  var p = bpGeometry(
    bpWrap(a),
    t + twist,
    j
  );

  var r = bpGeometry(
    bpWrap(a + 1),
    t + twist,
    j
  );

  var x = bpMix(p.x, r.x, blend);

  var y = bpMix(p.y, r.y, blend);

  var weight = bpVisualWeights[j] - 0.92;

  var error = bpVisualErrors[j];

  x += ERROR_DEFORMATION *
    (weight * 0.045 + error * 0.20) *
    Math.sin(2 * t);

  y += ERROR_DEFORMATION *
    (weight * 0.025 + error * 0.12) *
    Math.cos(t);

  return { x: x, y: y };

}


// ============================================================
// 19 — GENERATE FULLSCREEN PATHS
// ============================================================

function bpInset() {

  var unit = Math.min(width, height);

  return unit * Math.max(

    CIRCLE_SIZE,

    CONTOUR_WIDTH,

    CAPSULE_WIDTH,

    CAPSULE_LENGTH * 0.5

  ) + 4;

}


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

  var inset = bpInset();

  var targetX =
    Math.max(1, width * FILL_WIDTH - 2 * inset) /
    Math.max(0.0001, maxX * 2);

  var targetY =
    Math.max(1, height * FILL_HEIGHT - 2 * inset) /
    Math.max(0.0001, maxY * 2);

  if (bpScaleX <= 0 || bpScaleY <= 0) {

    bpScaleX = targetX;
    bpScaleY = targetY;

  }

  var scaleBlend =
    1 - Math.exp(-bpDt * SCALE_SMOOTHING);

  bpScaleX +=
    (targetX - bpScaleX) * scaleBlend;

  bpScaleY +=
    (targetY - bpScaleY) * scaleBlend;

  bpScaleX = Math.min(bpScaleX, targetX);

  bpScaleY = Math.min(bpScaleY, targetY);

  for (var j = 0; j < bpPaths.length; j++) {

    var path = bpPaths[j];

    for (var i = 0; i < path.length; i++) {

      path[i].x =
        width * 0.5 +
        path[i].x * bpScaleX;

      path[i].y =
        height * 0.5 +
        path[i].y * bpScaleY;

    }

    bpPaths[j] =
      bpSmoothPath(bpResample(path));

  }

}


// ============================================================
// 20 — ARC-LENGTH RESAMPLING
// ============================================================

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
        distances[index + 1] -
        distances[index]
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


// ============================================================
// 21 — EDGE SMOOTHING
// ============================================================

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

      var p = path[
        ((i + k) % count + count) % count
      ];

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


// ============================================================
// 22 — SAMPLE PATH
// ============================================================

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


// ============================================================
// 23 — INDIVIDUAL NODE MOTION
// ============================================================

function bpNodeOffset(j, i) {

  var seed = bpNodeSeeds[j][i];

  var own = seed.a * (

    Math.sin(
      bpTime * seed.w1 + seed.p
    ) +

    0.5 * Math.sin(
      bpTime * seed.w2 + seed.p * 2.3
    )

  );

  var system =
    SYSTEM_WAVE *
    Math.sin(
      bpTime * 0.35 -
      j * 0.9 +
      i * 0.45
    );

  return own + system;

}


function bpPulse(j, i) {

  var seed = bpNodeSeeds[j][i];

  return 1 + NODE_PULSE *
    Math.sin(
      bpTime * seed.w2 * 1.5 + seed.p
    );

}


function bpGenerateNodes() {

  bpNodes = [];

  for (var j = 0; j < LAYER_COUNT; j++) {

    var row = [];

    var direction = j % 2 === 0 ? 1 : -1;

    for (var i = 0; i < NODES_PER_LAYER; i++) {

      var phase =
        i / NODES_PER_LAYER +
        bpTravel * direction +
        j * 0.027 +
        bpNodeOffset(j, i);

      var p = bpSample(j, phase);

      p.phase = phase;

      row.push(p);

    }

    bpNodes.push(row);

  }

}


// ============================================================
// 24 — DRAW BASIC PATHS
// ============================================================

function bpDrawPath(path) {

  noFill();

  beginShape();

  for (var i = 0; i < path.length; i++) {

    vertex(path[i].x, path[i].y);

  }

  endShape(CLOSE);

}


function bpDrawStrings() {

  var unit = Math.min(width, height);

  noFill();

  for (var j = 0; j < LAYER_COUNT; j++) {

    // Some paths are stronger than others.

    var weight =
      j % 2 === 0 ? 1.0 : 0.55;

    var opacity =
      j % 2 === 0 ? 230 : 135;

    stroke(FOREGROUND_COLOR, opacity);

    strokeWeight(
      Math.max(
        0.45,
        unit * STRING_WEIGHT * weight
      )
    );

    bpDrawPath(bpPaths[j]);

  }

}


// ============================================================
// 25 — DOUBLE CONTOURS
//
// Instead of ordinary thick lines, selected paths
// become outlined graphical trajectories.
// ============================================================

function bpDrawContours() {

  var unit = Math.min(width, height);

  var outerWidth = unit * CONTOUR_WIDTH;

  var innerWidth = Math.max(

    0.5,

    outerWidth -
    unit * CONTOUR_STROKE * 2

  );

  noFill();

  for (var j = 0; j < LAYER_COUNT; j++) {

    if (j % 3 !== 0) continue;

    // Outer contour.

    stroke(FOREGROUND_COLOR, 240);

    strokeWeight(outerWidth);

    bpDrawPath(bpPaths[j]);

    // Negative space inside the contour.

    stroke(BACKGROUND_COLOR);

    strokeWeight(innerWidth);

    bpDrawPath(bpPaths[j]);

  }

}


// ============================================================
// 26 — DOTTED TRAJECTORIES
//
// Inspired by the small outlined circles
// in the reference image.
// ============================================================

function bpDrawDottedPaths() {

  var unit = Math.min(width, height);

  var diameter = unit * DOT_SIZE;

  noFill();

  stroke(FOREGROUND_COLOR, 210);

  strokeWeight(
    Math.max(0.45, unit * DOT_STROKE)
  );

  for (var j = 0; j < LAYER_COUNT; j++) {

    if (j % 3 !== 1) continue;

    for (var i = 0; i < DOT_COUNT; i++) {

      var phase =
        i / DOT_COUNT +
        bpTravel * 0.7 +
        j * 0.013;

      var p = bpSample(j, phase);

      // Small differences in diameter.

      var d = diameter *
        (i % 10 === 0 ? 1.5 : 1);

      fill(BACKGROUND_COLOR);

      ellipse(p.x, p.y, d, d);

    }

  }

}


// ============================================================
// 27 — FRAGMENTED OUTLINED CAPSULES
//
// The capsules follow the orientation of the
// geometry, like moving architectural fragments.
// ============================================================

function bpDrawCapsules() {

  var unit = Math.min(width, height);

  for (var j = 0; j < LAYER_COUNT; j++) {

    if (j % 3 !== 2) continue;

    for (var i = 0; i < CAPSULE_COUNT; i++) {

      var direction = j % 2 === 0 ? 1 : -1;

      var phase =
        i / CAPSULE_COUNT +
        bpTravel * direction +
        j * 0.04;

      var p = bpSample(j, phase);

      var before = bpSample(
        j,
        phase - 0.002
      );

      var after = bpSample(
        j,
        phase + 0.002
      );

      var angle = Math.atan2(

        after.y - before.y,

        after.x - before.x

      );

      var variation =
        0.6 + 0.4 *
        (0.5 + 0.5 * Math.sin(i * 2.4 + j));

      var length =
        unit *
        CAPSULE_LENGTH *
        variation;

      length *= 1 + bpActivity * 0.3;

      var capsuleWidth =
        unit * CAPSULE_WIDTH;

      push();

      translate(p.x, p.y);

      rotate(angle);

      rectMode(CENTER);

      fill(BACKGROUND_COLOR);

      stroke(FOREGROUND_COLOR, 240);

      strokeWeight(
        Math.max(
          0.6,
          unit * CAPSULE_STROKE
        )
      );

      rect(

        0,

        0,

        length,

        capsuleWidth,

        capsuleWidth * 0.5

      );

      pop();

    }

  }

}


// ============================================================
// 28 — INTERDEPENDENT CONNECTIONS
//
// Different kinds of connections create
// graphical hierarchy within the system.
// ============================================================

function bpDrawConnections() {

  var unit = Math.min(width, height);

  noFill();

  for (var j = 0; j < LAYER_COUNT - 1; j++) {

    for (var i = 0; i < CONNECTION_COUNT; i++) {

      var index = Math.floor(
        i * NODES_PER_LAYER /
        CONNECTION_COUNT
      );

      var a = bpNodes[j][
        (index + j) % NODES_PER_LAYER
      ];

      var b = bpNodes[j + 1][
        (index + j + 2) % NODES_PER_LAYER
      ];

      var error = bpVisualErrors[j];

      var tension = error * unit * 0.15;

      var opacity =
        80 + bpActivity * 100;

      stroke(FOREGROUND_COLOR, opacity);

      strokeWeight(
        Math.max(
          0.4,
          unit * CONNECTION_WEIGHT
        )
      );

      if (i % 2 === 0) {

        // Direct structural connection.

        line(a.x, a.y, b.x, b.y);

      } else {

        // Curved connection.

        var my = (a.y + b.y) * 0.5;

        var c1x = bpClamp(
          a.x + tension,
          0,
          width
        );

        var c2x = bpClamp(
          b.x - tension,
          0,
          width
        );

        bezier(

          a.x, a.y,

          c1x, my,

          c2x, my,

          b.x, b.y

        );

      }

    }

  }

}


// ============================================================
// 29 — OPTICAL FIELD
//
// Optional fine lines that create denser,
// almost woven graphical surfaces.
// ============================================================

function bpDrawGraphicField() {

  var unit = Math.min(width, height);

  var density = Math.round(
    FIELD_COUNT * (0.5 + bpActivity * 0.5)
  );

  strokeWeight(
    Math.max(0.35, unit * 0.00055)
  );

  noFill();

  for (var j = 0; j < LAYER_COUNT - 1; j++) {

    if (j % 2 !== 0) continue;

    for (var i = 0; i < density; i++) {

      var phase =
        i / density +
        bpTravel * 0.25;

      var a = bpSample(j, phase);

      var b = bpSample(

        j + 1,

        phase + 0.13 +
        bpVisualErrors[j] * 0.1

      );

      stroke(

        FOREGROUND_COLOR,

        FIELD_OPACITY *
        (0.5 + bpActivity * 0.5)

      );

      line(a.x, a.y, b.x, b.y);

    }

  }

}


// ============================================================
// 30 — DRAW PARTIAL PATH
// ============================================================

function bpDrawArc(j, start, length, weight, opacity) {

  var steps = Math.max(
    4,
    Math.ceil(PATH_RESOLUTION * length)
  );

  noFill();

  stroke(FOREGROUND_COLOR, opacity);

  strokeWeight(weight);

  beginShape();

  for (var i = 0; i <= steps; i++) {

    var phase =
      start + i / steps * length;

    var p = bpSample(j, phase);

    vertex(p.x, p.y);

  }

  endShape();

}


// ============================================================
// 31 — FORWARD AND BACKWARD SIGNALS
//
// Forward propagation becomes a solid stroke.
// Backpropagation becomes a fragmented stroke
// moving in the opposite direction.
// ============================================================

function bpDrawSignals() {

  var unit = Math.min(width, height);

  if (bpActivity < 0.015) return;

  var opacity = 255 * bpActivity;

  for (var j = 0; j < LAYER_COUNT; j++) {

    var phase =
      bpTravel * 1.8 -
      j * 0.09;

    var length =
      0.035 +
      Math.abs(bpVisualWeights[j]) * 0.025;

    // Forward propagation.

    bpDrawArc(

      j,

      phase,

      length,

      unit * 0.004,

      opacity

    );


    // Backward propagation.

    var backwardPhase =
      -bpTravel * 1.4 +
      j * 0.08;

    var error =
      Math.abs(bpVisualErrors[j]);

    var dashCount = 4;

    for (var i = 0; i < dashCount; i++) {

      bpDrawArc(

        j,

        backwardPhase + i * 0.018,

        0.006 + error * 0.015,

        unit * 0.0015,

        opacity * 0.8

      );

    }

  }

}


// ============================================================
// 32 — GRAPHICAL NODES
//
// Solid circles, hollow circles and larger
// outlined reference points.
// ============================================================

function bpDrawNodes() {

  var unit = Math.min(width, height);

  var diameter = unit * CIRCLE_SIZE;

  for (var j = 0; j < bpNodes.length; j++) {

    for (var i = 0; i < bpNodes[j].length; i++) {

      var p = bpNodes[j][i];

      var d = diameter * bpPulse(j, i);

      stroke(FOREGROUND_COLOR);

      strokeWeight(
        Math.max(0.6, unit * 0.0012)
      );

      if (i % 3 === 0) {

        // Larger outlined reference point.

        fill(BACKGROUND_COLOR);

        ellipse(
          p.x,
          p.y,
          d * 1.35,
          d * 1.35
        );

        noStroke();

        fill(FOREGROUND_COLOR);

        ellipse(
          p.x,
          p.y,
          d * 0.35,
          d * 0.35
        );

      } else if (i % 3 === 1) {

        // Hollow circle.

        fill(BACKGROUND_COLOR);

        ellipse(p.x, p.y, d, d);

      } else {

        // Small solid circle.

        fill(FOREGROUND_COLOR);

        noStroke();

        ellipse(
          p.x,
          p.y,
          d * 0.65,
          d * 0.65
        );

      }

    }

  }

}


// ============================================================
// 33 — GEOMETRICAL MEMORY
//
// When a person triggers a transformation,
// the previous geometry is captured.
// It slowly disappears as the new one emerges.
// ============================================================

function bpCaptureMemory() {

  if (!GRAPHIC_MEMORY) return;

  if (bpPaths.length === 0) return;

  var snapshot = [];

  for (var j = 0; j < bpPaths.length; j++) {

    var path = [];

    for (var i = 0; i < bpPaths[j].length; i += 3) {

      path.push({

        x: bpPaths[j][i].x,

        y: bpPaths[j][i].y

      });

    }

    snapshot.push(path);

  }

  bpEchoes.push({

    paths: snapshot,

    age: 0

  });

  while (bpEchoes.length > MEMORY_COUNT) {

    bpEchoes.shift();

  }

}


function bpUpdateMemory(dt) {

  for (var i = bpEchoes.length - 1; i >= 0; i--) {

    bpEchoes[i].age += dt;

    if (bpEchoes[i].age > MEMORY_DURATION) {

      bpEchoes.splice(i, 1);

    }

  }

}


function bpDrawMemory() {

  var unit = Math.min(width, height);

  noFill();

  strokeWeight(
    Math.max(0.4, unit * 0.0008)
  );

  for (var i = 0; i < bpEchoes.length; i++) {

    var echo = bpEchoes[i];

    var life =
      1 - echo.age / MEMORY_DURATION;

    var opacity =
      MEMORY_OPACITY * life * life;

    stroke(FOREGROUND_COLOR, opacity);

    for (var j = 0; j < echo.paths.length; j++) {

      bpDrawPath(echo.paths[j]);

    }

  }

}


// ============================================================
// 34 — EDITORIAL TYPOGRAPHY
//
// Numbered annotations inspired by the reference.
// The values come from the actual neural network.
// ============================================================

function bpDrawAnnotations() {

  var unit = Math.min(width, height);

  var fontSize = Math.max(
    9,
    unit * LABEL_SIZE
  );

  var lineHeight = fontSize * 1.15;

  var padding = fontSize * 0.45;

  var occupied = [];

  push();

  textFont(LABEL_FONT);

  textSize(fontSize);

  textAlign(LEFT, TOP);

  textStyle(NORMAL);

  rectMode(CORNER);

  for (var j = 0; j < LAYER_COUNT; j++) {

    var phase =
      0.12 +
      j * 0.173 +
      bpTravel * 0.15;

    var p = bpSample(j, phase);

    var labelNumber =
      "(" + String(j + 1).padStart(2, "0") + ")";

    var term =
      DIAGRAM_TERMS[j % DIAGRAM_TERMS.length];

    var weightText =
      "w " + bpWeights[j].toFixed(3);

    var errorText =
      "δ " + bpVisualErrors[j].toFixed(3);

    var lines = [

      labelNumber,

      term,

      weightText + " / " + errorText

    ];

    var labelWidth = 0;

    for (var i = 0; i < lines.length; i++) {

      labelWidth = Math.max(

        labelWidth,

        textWidth(lines[i])

      );

    }

    var labelHeight =
      lines.length * lineHeight;

    if (
      labelWidth + padding * 2 > width ||
      labelHeight + padding * 2 > height
    ) {

      continue;

    }


    // Different annotation positions.

    var offsetX =
      j % 2 === 0
        ? fontSize * 1.5
        : -labelWidth - fontSize * 1.5;

    var offsetY =
      j % 3 === 0
        ? -fontSize * 3.5
        : fontSize * 1.5;

    var x = bpClamp(

      p.x + offsetX,

      padding,

      width - labelWidth - padding

    );

    var y = bpClamp(

      p.y + offsetY,

      padding,

      height - labelHeight - padding

    );


    // Prevent annotations from overlapping.

    var collision = false;

    for (var k = 0; k < occupied.length; k++) {

      var b = occupied[k];

      if (

        x < b.x + b.w + padding &&

        x + labelWidth + padding > b.x &&

        y < b.y + b.h + padding &&

        y + labelHeight + padding > b.y

      ) {

        collision = true;

        break;

      }

    }

    if (collision) continue;

    occupied.push({

      x: x,

      y: y,

      w: labelWidth,

      h: labelHeight

    });


    // Small leader line.

    stroke(FOREGROUND_COLOR, 95);

    strokeWeight(
      Math.max(0.4, unit * 0.00065)
    );

    line(

      p.x,

      p.y,

      x + labelWidth * 0.5,

      y + labelHeight * 0.5

    );


    // Negative space behind the annotation.

    noStroke();

    fill(BACKGROUND_COLOR);

    rect(

      x - padding,

      y - padding,

      labelWidth + padding * 2,

      labelHeight + padding * 2

    );


    // Reference number.

    fill(FOREGROUND_COLOR, LABEL_OPACITY);

    text(lines[0], x, y);


    // Editorial description.

    fill(FOREGROUND_COLOR, 245);

    text(

      lines[1],

      x,

      y + lineHeight

    );


    // Actual learning values.

    fill(FOREGROUND_COLOR, 145);

    text(

      lines[2],

      x,

      y + lineHeight * 2

    );

  }

  pop();

}


// ============================================================
// 35 — KEYBOARD CONTROLS
// ============================================================

function keyPressed() {

  // R — Reset learning.

  if (key === "r" || key === "R") {

    bpInitialize();

  }


  // Right arrow — Next configuration.

  if (keyCode === RIGHT_ARROW) {

    bpCaptureMemory();

    bpShapeTarget++;

    return false;

  }


  // Left arrow — Previous configuration.

  if (keyCode === LEFT_ARROW) {

    bpCaptureMemory();

    bpShapeTarget--;

    return false;

  }


  // T — Toggle typography.

  if (key === "t" || key === "T") {

    DIAGRAM_LABELS = !DIAGRAM_LABELS;

  }


  // D — Toggle dotted trajectories.

  if (key === "d" || key === "D") {

    DIAGRAM_DOTS = !DIAGRAM_DOTS;

  }


  // C — Toggle capsules.

  if (key === "c" || key === "C") {

    DIAGRAM_CAPSULES = !DIAGRAM_CAPSULES;

  }


  // O — Toggle double contours.

  if (key === "o" || key === "O") {

    DIAGRAM_CONTOURS = !DIAGRAM_CONTOURS;

  }


  // G — Toggle optical field.

  if (key === "g" || key === "G") {

    GRAPHIC_FIELD = !GRAPHIC_FIELD;

  }


  // M — Toggle geometrical memory.

  if (key === "m" || key === "M") {

    GRAPHIC_MEMORY = !GRAPHIC_MEMORY;

    if (!GRAPHIC_MEMORY) {

      bpEchoes = [];

    }

  }


  // N — Toggle nodes.

  if (key === "n" || key === "N") {

    DIAGRAM_NODES = !DIAGRAM_NODES;

  }


  // S — Toggle propagation signals.

  if (key === "s" || key === "S") {

    GRAPHIC_SIGNALS = !GRAPHIC_SIGNALS;

  }


  // I — Invert black and white.

  if (key === "i" || key === "I") {

    var previousBackground = BACKGROUND_COLOR;

    BACKGROUND_COLOR = FOREGROUND_COLOR;

    FOREGROUND_COLOR = previousBackground;

  }

}


// ============================================================
// 36 — UTILITIES
// ============================================================

function bpMix(a, b, t) {

  return a + (b - a) * t;

}


function bpClamp(x, a, b) {

  return Math.max(a, Math.min(b, x));

}


function bpWrap(k) {

  return (

    (k % SHAPE_COUNT) +

    SHAPE_COUNT

  ) % SHAPE_COUNT;

}


// ============================================================
// SILAS
// REACTIVE SIGNS 2026
// ============================================================

function keyPressed() {
if (key === 's' || key === 'S') {
  saveCanvas('sketch_' + Date.now(), 'png');
}
}