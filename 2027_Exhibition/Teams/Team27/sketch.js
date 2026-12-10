// REACTIVE SIGNS 2026
// INTERDEPENDENCE
// PLAYFUL EASING
// Silas

// =========================================
// VISUAL SETTINGS
// =========================================

var BACKGROUND_COLOR = 0;
var FOREGROUND_COLOR = 255;

var FILL_WIDTH = 0.985;
var FILL_HEIGHT = 0.985;

var LAYER_COUNT = 5;
var NODES_PER_LAYER = 6;

var STRING_WEIGHT = 0.0022;
var CIRCLE_SIZE = 0.019;
var CIRCLE_STROKE = 0.0022;

var PATH_RESOLUTION = 600;
var EDGE_SMOOTHING = 8;

var GLOW_STRENGTH = 0.0;
var GLOW_WIDTH = 5.0;

// =========================================
// GRADIENT SETTINGS
// =========================================

var RING_GRADIENT = true;

var GRADIENT_LENGTH = 0.085;
var GRADIENT_STRENGTH = 0.78;
var GRADIENT_FALLOFF = 2.2;
var GRADIENT_STEPS = 56;

// =========================================
// PLAYFUL EASING
// =========================================

var EASE_ANTICIPATION = 0.055;
var EASE_OVERSHOOT = 0.075;

var EASE_DURATION = 1.65;
var EASE_LAYER_DELAY = 0.085;

var EASE_LAYER_STRETCH = 0.035;

// =========================================
// CONNECTIONS
// =========================================

var CROSS_CONNECTIONS = true;
var CONNECTION_COUNT = 2;
var CONNECTION_WEIGHT = 0.0014;

// =========================================
// HUMAN TRACKING
// =========================================

var START_SHAPE = 0;

var MOVE_THRESHOLD = 0.08;
var TRACK_SMOOTHING = 4.0;

var GESTURE_DISTANCE = 0.17;
var STEP_COOLDOWN = 2.2;

var STILL_TIME = 0.5;
var GESTURE_RESET = 0.5;

var ACTIVITY_RISE = 3.5;
var ACTIVITY_FALL = 2.4;

// =========================================
// MOVEMENT SETTINGS
// =========================================

var FLOW_SPEED = 0.018;
var INPUT_SMOOTHING = 1.2;

var SHAPE_COUNT = 14;

var TRANSITION_TWIST = 0.4;
var SCALE_SMOOTHING = 2.0;

var ERROR_DEFORMATION = 0.12;

// =========================================
// INDIVIDUAL NODE MOTION
// =========================================

var NODE_DRIFT = 0.04;
var SYSTEM_WAVE = 0.02;
var NODE_PULSE = 0.16;
var NODE_SPEED = 1.4;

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

var bpMouseSeen = false;

var bpTrackX = 0.5;
var bpTrackY = 0.5;
var bpTrackValid = false;

var bpActivity = 0;
var bpMovementSpeed = 0;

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

var bpEaseStates = [];
var bpEaseDestination = START_SHAPE;
var bpEaseStrength = 1;

var bpPaths = [];
var bpNodes = [];

var bpNodeSeeds = [];

var bpScaleX = 0;
var bpScaleY = 0;

var bpLoss = 0;
var bpReady = false;

var bpSmoothWeights = [];
var bpSmoothWeightSum = 0;
var bpSmoothRadius = -1;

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

    bpInteraction(0);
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

  // Human movement.

  bpInteraction(dt);

  // Motion only advances with activity.

  bpTime += dt * bpActivity * NODE_SPEED;

  bpTravel += dt * FLOW_SPEED * bpActivity;

  // Neural network.

  for (var i = 0; i < TRAINING_STEPS; i++) {

    bpForward();

    bpBackward(
      dt * bpActivity / TRAINING_STEPS
    );

  }

  // Elastic geometry.

  bpUpdateGeometry(dt);

  bpGeneratePaths();
  bpGenerateNodes();

  strokeJoin(ROUND);
  strokeCap(ROUND);

  // Downward gradients.

  if (RING_GRADIENT) {

    bpDrawRingGradients();

  }

  // Crisp contours.

  bpDrawStrings();

  if (CROSS_CONNECTIONS) {

    bpDrawConnections();

  }

  bpDrawCircles();

}

// =========================================
// INITIALIZE NETWORK
// =========================================

function bpInitialize() {

  bpWeights = [];
  bpBiases = [];

  bpVisualWeights = [];
  bpVisualErrors = [];

  bpGradients = [];

  bpStates = [];
  bpEaseStates = [];

  bpNodeSeeds = [];

  bpEaseDestination = bpShapeTarget;

  for (var j = 0; j < LAYER_COUNT; j++) {

    bpWeights.push(0.92);
    bpBiases.push(0);

    bpGradients.push(0);

    bpVisualWeights.push(0.92);
    bpVisualErrors.push(0);

    bpStates.push(bpShapeTarget);

    bpEaseStates.push({

      from: bpShapeTarget,
      to: bpShapeTarget,
      elapsed: EASE_DURATION,
      duration: EASE_DURATION

    });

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

// =========================================
// RESIZING
// =========================================

function windowResized() {

  if (typeof createPosterCanvas !== "function") {

    resizeCanvas(windowWidth, windowHeight);

  }

  bpScaleX = 0;
  bpScaleY = 0;

}

// =========================================
// DETECT HUMAN MOVEMENT
// =========================================

function bpInteraction(dt) {

  var x = 0.5;
  var y = 0.5;

  var valid = false;

  // Mouse fallback for testing.

  if (mouseX !== 0 || mouseY !== 0) {

    bpMouseSeen = true;

  }

  if (bpMouseSeen) {

    x = mouseX / width;
    y = mouseY / height;

    valid = true;

  }

  // Poster tracking.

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

  if (!bpTrackValid) {

    bpTrackX = x;
    bpTrackY = y;

    bpTarget = x * 2 - 1;

    bpTrackValid = true;

  }

  var trackBlend =
    1 - Math.exp(-dt * TRACK_SMOOTHING);

  var dx = (x - bpTrackX) * trackBlend;
  var dy = (y - bpTrackY) * trackBlend;

  bpTrackX += dx;
  bpTrackY += dy;

  var speed =
    Math.hypot(dx, dy) /
    Math.max(0.0001, dt);

  bpMovementSpeed +=

    (speed - bpMovementSpeed) *

    (1 - Math.exp(-dt * 5));

  bpUpdateGesture(speed, dx, dy, dt);

  bpTarget = bpTrackX * 2 - 1;

  var blend =
    1 - Math.exp(-dt * INPUT_SMOOTHING);

  bpInput +=

    (bpTarget - bpInput) *

    blend;

}

// =========================================
// GESTURE DETECTION
// =========================================

function bpUpdateGesture(speed, dx, dy, dt) {

  var moving = speed > MOVE_THRESHOLD;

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

      if (Math.max(ax, ay) > GESTURE_DISTANCE) {

        var direction = ax >= ay

          ? (bpGestureX > 0 ? 1 : -1)

          : (bpGestureY > 0 ? 1 : -1);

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

  var output = bpActivations[LAYER_COUNT];

  var desired = bpInput * TARGET_GAIN;

  var error = output - desired;

  bpLoss = 0.5 * error * error;

}

// =========================================
// BACKPROPAGATION
// =========================================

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

// =========================================
// QUINTIC SMOOTHSTEP
// =========================================

function bpSmootherStep(t) {

  t = bpClamp(t, 0, 1);

  return t * t * t *

    (t * (t * 6 - 15) + 10);

}

// =========================================
// PLAYFUL ELASTIC EASING
// =========================================

function bpPlayfulEase(t, strength) {

  t = bpClamp(t, 0, 1);

  var anticipation =
    EASE_ANTICIPATION * strength;

  var overshoot =
    EASE_OVERSHOOT * strength;

  // PHASE 01
  // A small backward pull.

  if (t < 0.15) {

    var u = bpSmootherStep(t / 0.15);

    return -anticipation * u;

  }

  // PHASE 02
  // Fluid acceleration and extension.

  if (t < 0.76) {

    var u = bpSmootherStep(

      (t - 0.15) / 0.61

    );

    return bpMix(

      -anticipation,

      1 + overshoot,

      u

    );

  }

  // PHASE 03
  // Soft return to equilibrium.

  var u = bpSmootherStep(

    (t - 0.76) / 0.24

  );

  return bpMix(

    1 + overshoot,

    1,

    u

  );

}

// =========================================
// START A NEW TRANSFORMATION
// =========================================

function bpStartTransition() {

  bpEaseDestination = bpShapeTarget;

  // Stronger gestures produce
  // more expressive transformations.

  var energy = bpClamp(

    bpMovementSpeed / 0.65,

    0,

    1

  );

  bpEaseStrength = bpMix(

    0.65,

    1.35,

    energy

  );

  for (var j = 0; j < LAYER_COUNT; j++) {

    bpEaseStates[j] = {

      from: bpStates[j],

      to: bpShapeTarget,

      elapsed: -j * EASE_LAYER_DELAY,

      duration:

        EASE_DURATION +

        j * EASE_LAYER_STRETCH

    };

  }

}

// =========================================
// UPDATE ELASTIC GEOMETRY
// =========================================

function bpUpdateGeometry(dt) {

  if (bpEaseDestination !== bpShapeTarget) {

    bpStartTransition();

  }

  for (var j = 0; j < LAYER_COUNT; j++) {

    var state = bpEaseStates[j];

    if (!state) continue;

    state.elapsed += dt;

    // Cascading delay between rings.

    if (state.elapsed <= 0) {

      bpStates[j] = state.from;

      continue;

    }

    var progress = bpClamp(

      state.elapsed / state.duration,

      0,

      1

    );

    if (progress >= 1) {

      bpStates[j] = state.to;

    } else {

      var eased = bpPlayfulEase(

        progress,

        bpEaseStrength

      );

      bpStates[j] = bpMix(

        state.from,

        state.to,

        eased

      );

    }

  }

  // Smooth neural deformation.

  var blend =

    1 - Math.exp(

      -dt * bpActivity * GEOMETRY_SMOOTHING

    );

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
// 14 GEOMETRICAL CONFIGURATIONS
// =========================================

function bpGeometry(k, t, j) {

  var v = j / Math.max(1, LAYER_COUNT - 1);

  var q = v * 2 - 1;

  var c = Math.cos(t);
  var s = Math.sin(t);

  var x = 0;
  var y = 0;

  // 00 — WAVE PLANES

  if (k === 0) {

    x = 0.46 * c;

    y = q * 0.36 +

      0.07 * Math.sin(3 * t + q * 2.2);

  }

  // 01 — VERTICAL COIL

  else if (k === 1) {

    x = q * 0.30 +

      0.16 * c +

      0.05 * s;

    y = 0.46 * s;

  }

  // 02 — CONCENTRIC RINGS

  else if (k === 2) {

    var rr = 0.14 + 0.86 * v;

    x = 0.46 * rr * c;
    y = 0.46 * rr * s;

  }

  // 03 — VORTEX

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

  // 04 — DIAGONAL CHAIN

  else if (k === 4) {

    x = q * 0.28 + 0.20 * c;

    y = q * 0.28 + 0.20 * s;

  }

  // 05 — TANGENT CIRCLES

  else if (k === 5) {

    var w = 0.12 + 0.88 * v;

    x = 0.46 - 0.46 * w * (1 - c);

    y = 0.46 * w * s;

  }

  // 06 — INTERSECTING PLANES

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

  else if (k === 7) {

    x = 0.46 * s;

    y = (0.10 + 0.14 * v) *

      Math.sin(2 * t);

  }

  // 08 — LISSAJOUS WEAVE

  else if (k === 8) {

    x = 0.46 *

      Math.sin(2 * t + q * 0.7);

    y = 0.46 * Math.sin(3 * t);

  }

  // 09 — CONCENTRIC SQUARES

  else if (k === 9) {

    var sx = Math.sign(c) *

      Math.pow(Math.abs(c), 0.55);

    var sy = Math.sign(s) *

      Math.pow(Math.abs(s), 0.55);

    var turned = j % 2 === 1;

    var rot = turned ? Math.PI / 4 : 0;

    var size =

      0.50 * (0.25 + 0.75 * v) *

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

  // 10 — TILTED LOOPS

  else if (k === 10) {

    var sz1 = 1 - 0.28 * v;

    var tilt1 =

      (j % 2 === 0 ? -1 : 1) *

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

  else if (k === 11) {

    var turn = v * Math.PI * 1.4;

    var wd =

      0.12 + 0.34 * Math.abs(Math.cos(turn));

    x = wd * c + 0.14 * Math.sin(turn);

    y = 0.15 * s *

      (0.8 + 0.2 * Math.sin(turn)) +

      q * 0.28;

  }

  // 12 — SPIRAL SWEEP

  else if (k === 12) {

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

  // 13 — TREFOIL

  else {

    var rose =

      (0.55 + 0.45 * Math.cos(3 * t)) *

      (0.40 + 0.60 * v);

    x = 0.46 * rose * c;

    y = 0.46 * rose * s;

  }

  return { x: x, y: y };

}

// =========================================
// TRANSLATE LEARNING INTO GEOMETRY
// =========================================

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

// =========================================
// FRAME MARGINS
// =========================================

function bpInset() {

  var unit = Math.min(width, height);

  var weight = Math.max(

    0.5,

    unit * STRING_WEIGHT

  );

  var glowHalf =

    (
      GLOW_STRENGTH > 0

      ? weight * GLOW_WIDTH

      : weight

    ) * 0.5;

  var circleHalf =

    unit * CIRCLE_SIZE * 0.5 *

    (1 + NODE_PULSE) +

    Math.max(0.8, unit * CIRCLE_STROKE) *

    0.5;

  return Math.max(circleHalf, glowHalf) + 1;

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

  if (Math.abs(bpScaleX - targetX) < 0.001) {

    bpScaleX = targetX;

  }

  if (Math.abs(bpScaleY - targetY) < 0.001) {

    bpScaleY = targetY;

  }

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

    bpPaths[j] = bpSmoothPath(

      bpResample(path)

    );

  }

  bpFitInside(inset);

}

// =========================================
// KEEP GEOMETRY INSIDE FRAME
// =========================================

function bpFitInside(inset) {

  var cx = width * 0.5;

  var cy = height * 0.5;

  var limitX = Math.max(

    1,

    width * FILL_WIDTH * 0.5 - inset

  );

  var limitY = Math.max(

    1,

    height * FILL_HEIGHT * 0.5 - inset

  );

  var extentX = 0;
  var extentY = 0;

  for (var j = 0; j < bpPaths.length; j++) {

    for (var i = 0; i < bpPaths[j].length; i++) {

      extentX = Math.max(

        extentX,

        Math.abs(bpPaths[j][i].x - cx)

      );

      extentY = Math.max(

        extentY,

        Math.abs(bpPaths[j][i].y - cy)

      );

    }

  }

  var fx = extentX > limitX

    ? limitX / extentX

    : 1;

  var fy = extentY > limitY

    ? limitY / extentY

    : 1;

  if (fx >= 1 && fy >= 1) return;

  for (var j = 0; j < bpPaths.length; j++) {

    for (var i = 0; i < bpPaths[j].length; i++) {

      bpPaths[j][i].x =

        cx + (bpPaths[j][i].x - cx) * fx;

      bpPaths[j][i].y =

        cy + (bpPaths[j][i].y - cy) * fy;

    }

  }

  bpScaleX *= fx;
  bpScaleY *= fy;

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

function bpSmoothPath(path) {

  var radius = Math.round(EDGE_SMOOTHING);

  if (radius < 1) return path;

  var count = path.length;

  // Cache smoothing weights for performance.

  if (bpSmoothRadius !== radius) {

    bpSmoothRadius = radius;

    bpSmoothWeights = [];

    bpSmoothWeightSum = 0;

    var sigma = radius * 0.5;

    for (var k = -radius; k <= radius; k++) {

      var w = Math.exp(

        -(k * k) / (2 * sigma * sigma)

      );

      bpSmoothWeights.push(w);

      bpSmoothWeightSum += w;

    }

  }

  var result = [];

  for (var i = 0; i < count; i++) {

    var x = 0;
    var y = 0;

    for (var k = -radius; k <= radius; k++) {

      var p =

        path[((i + k) % count + count) % count];

      var w = bpSmoothWeights[k + radius];

      x += p.x * w;

      y += p.y * w;

    }

    result.push({

      x: x / bpSmoothWeightSum,

      y: y / bpSmoothWeightSum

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
// INDIVIDUAL NODE RHYTHM
// =========================================

function bpNodeOffset(j, i) {

  var seed = bpNodeSeeds[j][i];

  var own = seed.a * (

    Math.sin(bpTime * seed.w1 + seed.p) +

    0.5 * Math.sin(

      bpTime * seed.w2 + seed.p * 2.3

    )

  );

  var system = SYSTEM_WAVE *

    Math.sin(

      bpTime * 0.35 - j * 0.9 + i * 0.45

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

        j * 0.027 +

        bpNodeOffset(j, i);

      var p = bpSample(j, phase);

      p.phase = phase;

      row.push(p);

    }

    bpNodes.push(row);

  }

}

// =========================================
// DOWNWARD MONOCHROMATIC GRADIENTS
// =========================================

function bpDrawRingGradients() {

  var ctx = drawingContext;

  var depth = Math.max(

    1,

    height * GRADIENT_LENGTH

  );

  var steps = Math.max(

    2,

    Math.ceil(GRADIENT_STEPS)

  );

  var spacing = depth / steps;

  var unit = Math.min(width, height);

  var lineWidth = Math.max(

    1,

    unit * STRING_WEIGHT,

    spacing * 1.65

  );

  ctx.save();

  ctx.strokeStyle =

    "rgb(" +

    FOREGROUND_COLOR + "," +

    FOREGROUND_COLOR + "," +

    FOREGROUND_COLOR + ")";

  ctx.lineWidth = lineWidth;

  ctx.lineJoin = "round";

  ctx.lineCap = "round";

  for (var k = steps; k >= 1; k--) {

    var t = k / steps;

    var opacity =

      bpClamp(GRADIENT_STRENGTH, 0, 1) *

      Math.pow(1 - t, GRADIENT_FALLOFF);

    ctx.globalAlpha =

      1 - Math.pow(

        1 - opacity,

        spacing / lineWidth

      );

    ctx.beginPath();

    for (var j = 0; j < bpPaths.length; j++) {

      var path = bpPaths[j];

      if (!path.length) continue;

      ctx.moveTo(

        path[0].x,

        path[0].y + depth * t

      );

      for (var i = 1; i < path.length; i++) {

        ctx.lineTo(

          path[i].x,

          path[i].y + depth * t

        );

      }

      ctx.closePath();

    }

    ctx.stroke();

  }

  ctx.restore();

}

// =========================================
// DRAW SINGLE WHITE RINGS
// =========================================

function bpDrawLoops(weight, col) {

  noFill();

  stroke(col);

  strokeWeight(weight);

  for (var j = 0; j < LAYER_COUNT; j++) {

    var path = bpPaths[j];

    beginShape();

    for (var i = 0; i < path.length; i++) {

      vertex(

        path[i].x,

        path[i].y

      );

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

  if (GLOW_STRENGTH > 0) {

    var glow = color(FOREGROUND_COLOR);

    glow.setAlpha(

      255 * bpClamp(GLOW_STRENGTH, 0, 1)

    );

    bpDrawLoops(

      weight * GLOW_WIDTH,

      glow

    );

  }

  bpDrawLoops(

    weight,

    color(FOREGROUND_COLOR)

  );

}

// =========================================
// DRAW INTERDEPENDENT CONNECTIONS
// =========================================

function bpDrawConnections() {

  var unit = Math.min(width, height);

  var inset = bpInset();

  noFill();

  stroke(FOREGROUND_COLOR);

  strokeWeight(

    Math.max(0.35, unit * CONNECTION_WEIGHT)

  );

  for (var j = 0; j < LAYER_COUNT - 1; j++) {

    for (var i = 0; i < CONNECTION_COUNT; i++) {

      var index = Math.floor(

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

      var c1x = bpClamp(

        a.x + tension,

        inset,

        width - inset

      );

      var c2x = bpClamp(

        b.x - tension,

        inset,

        width - inset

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

      var d = diameter * bpPulse(j, i);

      ellipse(p.x, p.y, d, d);

    }

  }

}

// =========================================
// KEYBOARD CONTROLS
// =========================================

function keyPressed() {

  // Reset learning.

  if (key === "r" || key === "R") {

    bpInitialize();

  }

  // Manually test transformations.

  if (keyCode === RIGHT_ARROW) {

    bpShapeTarget += 1;

    return false;

  }

  if (keyCode === LEFT_ARROW) {

    bpShapeTarget -= 1;

    return false;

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

function bpWrap(k) {

  return ((k % SHAPE_COUNT) + SHAPE_COUNT) %

    SHAPE_COUNT;

}

// Silas

function keyPressed() {
if (key === 's' || key === 'S') {
  saveCanvas('sketch_' + Date.now(), 'png');
}
}