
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

// Black on white.

var BACKGROUND_COLOR = 255;
var FOREGROUND_COLOR = 0;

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
// PERSON / CAMERA INTERACTION
// =========================================

// All positions are normalised (0 - 1 across the
// tracked area), speeds are per second.

// Which shape the sketch starts in.

var START_SHAPE = 0;

// Movement slower than this counts as standing
// still. Raise it if camera jitter makes the
// drawing twitch, lower it if slow movement is
// not noticed.

var MOVE_THRESHOLD = 0.08;

// Smoothing of the tracked position before the
// speed is measured (larger = calmer, but later).

var TRACK_SMOOTHING = 4.0;

// How far a person has to travel in one go to
// trigger ONE transformation (0.2 = a fifth of
// the tracked area). Right / down = next shape,
// left / up = previous shape.

var GESTURE_DISTANCE = 0.17;

// After a transformation nothing new can start
// until at least this many seconds have passed ...

var STEP_COOLDOWN = 2.2;

// ... AND the person has been still for this
// long. So walking from left to right transforms
// the shape exactly once.

var STILL_TIME = 0.5;

// Standing still this long forgets a movement
// that was too short to trigger anything.

var GESTURE_RESET = 0.5;

// How quickly the circles start to travel when
// someone moves, and how softly they come to rest
// when the person stops (larger = faster).

var ACTIVITY_RISE = 3.5;
var ACTIVITY_FALL = 2.4;

// =========================================
// MOVEMENT SETTINGS
// =========================================

// Speed of the circles travelling on the lines
// (only while someone is moving).

var FLOW_SPEED = 0.018;

// Smoothing of the position that feeds the
// neural network.

var INPUT_SMOOTHING = 1.2;

// The 17 base shapes. Every movement of a person
// moves on to a new shape (shuffled order, no
// repeats until all have been shown):
//
// 0  Wave planes (horizontal stack)
// 1  Loose spiral (asymmetrical)
// 2  Concentric rings
// 3  Tall tangent ellipses
// 4  Soft flower (five petals)
// 5  Stacked discs
// 6  Trefoil knot
// 7  Lens fan (arcs from one point)
// 8  Figure eight
// 9  Raindrops (asymmetrical)
// 10 Lissajous weave
// 11 Hourglass (asymmetrical)
// 12 Concentric squares
// 13 Twisting ribbon
// 14 Tangent circles (asymmetrical)
// 15 Swoosh (asymmetrical)
// 16 Amoeba blobs (organic)

var SHAPE_COUNT = 17;

// Transformation timing (seconds, larger = slower)

// How long the first layer needs to arrive.

var SHAPE_SMOOTH_TIME = 1.6;

// How long every following layer needs to
// follow the layer before it (creates a ripple).

var LAYER_SMOOTH_TIME = 0.5;

// Layers swirl slightly around the centre
// while they change shape (radians).

var TRANSITION_TWIST = 0.4;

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
// Only active while someone moves.
var NODE_DRIFT = 0.04;

// One slow wave travels through all layers and
// nodes, so the circles still act as one system.
var SYSTEM_WAVE = 0.02;

// Subtle individual breathing of the circle size.
var NODE_PULSE = 0.16;

// Speed of the individual drift, the shared wave
// and the breathing (1 = as before).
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

// Motion clock: only advances while a person moves.
var bpTime = 0;
var bpTravel = 0;

var bpLastTime = 0;
var bpDt = 0;

var bpTarget = 0;
var bpInput = 0;

// Stays at the centre until the mouse has moved.

var bpMouseSeen = false;

// Tracked person.

var bpTrackX = 0.5;
var bpTrackY = 0.5;
var bpTrackValid = false;

// 0 = everything rests, 1 = a person is moving.

var bpActivity = 0;

// One gesture = one transformation.

var bpGestureX = 0;
var bpGestureY = 0;
var bpStillTimer = 0;
var bpSinceStep = 999;
var bpStepLocked = false;

// Current target shape (counts up and down,
// the geometry wraps around).

var bpShapeTarget = 0;

// Endless order of shapes (shuffled, no repeats
// until all 14 have been shown once).

var bpSequence = [];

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

// Smoothed scale that fits the drawing to the frame.

var bpScaleX = 0;
var bpScaleY = 0;

var bpLoss = 0;

var bpReady = false;

// Set by the S key: the next frame is also saved
// as a PNG with a transparent background.

var bpSaveRequested = false;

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

  // Native key listener (works even if the page
  // or the poster framework takes over keyPressed).

  if (!window.bpKeyListenerAdded) {

    window.addEventListener("keydown", bpKeyDown);

    window.bpKeyListenerAdded = true;

  }

}

// =========================================
// MAIN LOOP
// =========================================

function draw() {

  background(BACKGROUND_COLOR);

  if (width < 1 || height < 1) return;

  if (!bpReady) {

    // Take over the current position at once.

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

  // 01 — Detect viewer movement.

  bpInteraction(dt);

  // The motion clock only runs while someone moves.
  // When nobody moves, everything rests.

  bpTime += dt * bpActivity * NODE_SPEED;
  bpTravel += dt * FLOW_SPEED * bpActivity;

  // 02 — Forward and backward propagation.

  for (var i = 0; i < TRAINING_STEPS; i++) {

    bpForward();

    bpBackward(dt * bpActivity / TRAINING_STEPS);

  }

  // 03 — Translate learning into geometry.

  bpUpdateGeometry(dt);

  // 04 — Construct the visual network.

  bpGeneratePaths();

  bpGenerateNodes();

  // 05 — Draw the network.

  bpRenderScene();

  // Save a PNG with a transparent background:
  // draw the same frame once without background,
  // save it, then paint the normal frame again so
  // nothing flashes on screen.

  if (bpSaveRequested) {

    bpSaveRequested = false;

    clear();

    bpRenderScene();

    bpDownloadPNG();

    background(BACKGROUND_COLOR);

    bpRenderScene();

  }

}

function bpRenderScene() {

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

function bpInitialize() {

  bpWeights = [];
  bpBiases = [];

  bpVisualWeights = [];
  bpVisualErrors = [];

  bpGradients = [];
  bpStates = [];
  bpVelocities = [];

  bpNodeSeeds = [];

  for (var j = 0; j < LAYER_COUNT; j++) {

    bpWeights.push(0.92);

    bpBiases.push(0);

    bpGradients.push(0);

    bpVisualWeights.push(0.92);

    bpVisualErrors.push(0);

    // Every layer starts in the current shape.

    bpStates.push(bpShapeTarget);

    bpVelocities.push(0);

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

  var valid = false;

  // p5 reports 0, 0 until the mouse has moved.

  if (mouseX !== 0 || mouseY !== 0) {

    bpMouseSeen = true;

  }

  if (bpMouseSeen) {

    x = mouseX / width;
    y = mouseY / height;

    valid = true;

  }

  // Poster / camera tracking.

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

  if (!valid || !Number.isFinite(x) || !Number.isFinite(y)) {

    // Nobody to follow: rest.

    bpTrackValid = false;

    bpUpdateGesture(0, 0, 0, dt);

    return;

  }

  x = bpClamp(x, 0, 1);
  y = bpClamp(y, 0, 1);

  // First reading after nobody was there:
  // no fake movement.

  if (!bpTrackValid) {

    bpTrackX = x;
    bpTrackY = y;

    bpTarget = x * 2 - 1;

    bpTrackValid = true;

  }

  // Smoothed track, used to measure the movement.

  var trackBlend =
    1 - Math.exp(-dt * TRACK_SMOOTHING);

  var dx = (x - bpTrackX) * trackBlend;
  var dy = (y - bpTrackY) * trackBlend;

  bpTrackX += dx;
  bpTrackY += dy;

  var speed =
    Math.hypot(dx, dy) / Math.max(0.0001, dt);

  bpUpdateGesture(speed, dx, dy, dt);

  // Smooth the incoming information
  // for the neural network.

  bpTarget = bpTrackX * 2 - 1;

  var blend =
    1 - Math.exp(-dt * INPUT_SMOOTHING);

  bpInput +=
    (bpTarget - bpInput) * blend;

}

// =========================================
// ONE GESTURE = ONE TRANSFORMATION
// =========================================

function bpUpdateGesture(speed, dx, dy, dt) {

  var moving = speed > MOVE_THRESHOLD;

  // Activity: rises quickly, falls softly.
  // At zero the whole drawing rests.

  var rate = moving ? ACTIVITY_RISE : ACTIVITY_FALL;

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

        // The one and only transformation.
        // Every movement, in any direction, always
        // moves on to a NEW shape (never back to one
        // that was just shown).

        bpShapeTarget += 1;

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

    // Ready for the next transformation only after
    // the cooldown and a moment of stillness.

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

  // The tension of learning only changes while
  // someone moves.

  var blend =
    1 - Math.exp(-dt * bpActivity * GEOMETRY_SMOOTHING);

  // The first layer glides towards the current
  // target shape. Every other layer follows the
  // layer before it, which makes the
  // transformation ripple through the stack.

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
// GEOMETRICAL CONFIGURATIONS (17)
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

  // 01 — LOOSE SPIRAL
  // Wide ellipses that lean, shrink and slide
  // downwards, like one long ribbon winding
  // down. Asymmetrical.

  else if (k === 1) {

    var szA = 1 - 0.52 * v;

    var tiltA = -0.40 + 0.16 * v;

    var exA = 0.46 * szA * c;
    var eyA = 0.20 * szA * s;

    x = exA * Math.cos(tiltA) -
      eyA * Math.sin(tiltA) +
      0.08 * q;

    y = exA * Math.sin(tiltA) +
      eyA * Math.cos(tiltA) +
      0.30 * q;

  }

  // 02 — CONCENTRIC RINGS
  // Circles nested around one common centre.
  // Symmetrical.

  else if (k === 2) {

    var rr = 0.14 + 0.86 * v;

    x = 0.46 * rr * c;

    y = 0.46 * rr * s;

  }

  // 03 — TALL TANGENT ELLIPSES
  // Tall ellipses of different widths on the left
  // and right that all touch in the middle line.

  else if (k === 3) {

    var side = j % 2 === 0 ? 1 : -1;

    var wd3 = 0.10 +
      0.20 * Math.abs(Math.sin(j * 1.9 + 0.5));

    var ht3 = 0.46 * (0.86 + 0.14 * Math.cos(j * 2.1));

    x = side * wd3 * (1 + c);

    y = ht3 * s;

  }

  // 04 — SOFT FLOWER
  // Five rounded petals. Every layer is turned
  // a little, so the petals interlock.

  else if (k === 4) {

    var fr = (0.50 + 0.50 * v) *
      (1 + 0.20 * Math.cos(5 * t + j * 0.63));

    x = 0.40 * fr * c;

    y = 0.40 * fr * s;

  }

  // 05 — STACKED DISCS
  // Wide flat discs lying above each other,
  // thin at the top and thicker towards the bottom.

  else if (k === 5) {

    x = 0.46 * (0.80 + 0.20 * v) * c;

    y = q * 0.30 + (0.045 + 0.115 * v) * s;

  }

  // 06 — TREFOIL KNOT
  // A looping knot with an inner loop. Every layer
  // is turned slightly, so the knots weave together.

  else if (k === 6) {

    var kx = (s + 2 * Math.sin(2 * t)) / 3;

    var ky = (c - 2 * Math.cos(2 * t)) / 3;

    var ksz = 0.55 + 0.45 * v;

    var kang = (j - 2) * 0.42;

    x = 0.42 * ksz *
      (kx * Math.cos(kang) - ky * Math.sin(kang));

    y = 0.42 * ksz *
      (kx * Math.sin(kang) + ky * Math.cos(kang));

  }

  // 07 — LENS FAN
  // Slim curved leaves that all start in one point
  // on the left and meet again on the right, arching
  // up and down like a fan of arcs.

  else if (k === 7) {

    var thick = 0.07 + 0.05 * (1 - Math.abs(q));

    x = -0.46 * c;

    y = thick * s + 0.40 * q * s * s;

  }

  // 08 — FIGURE EIGHT
  // Lemniscates, nested.

  else if (k === 8) {

    x = 0.46 * s;

    y = (0.10 + 0.14 * v) * Math.sin(2 * t);

  }

  // 09 — RAINDROPS
  // Nested drops that share one round bottom
  // and rise to different heights. Asymmetrical.

  else if (k === 9) {

    var sz2 = 0.35 + 0.65 * v;

    x = 0.30 * sz2 * s * (0.55 - 0.45 * c) +
      q * 0.04;

    y = -0.46 * sz2 * c +
      0.46 * (1 - sz2);

  }

  // 10 — LISSAJOUS WEAVE
  // Phase-shifted resonance: the lines weave
  // through each other in a knot.

  else if (k === 10) {

    x = 0.46 * Math.sin(2 * t + q * 0.7);

    y = 0.46 * Math.sin(3 * t);

  }

  // 11 — HOURGLASS
  // Round lobes that cross each other in a soft X:
  // a big lobe on top, a narrow one below.
  // Asymmetrical.

  else if (k === 11) {

    var hw = 0.15 + 0.20 * v;

    var hh = 0.46 * (0.78 + 0.22 * v);

    // The top lobe is wide, the bottom lobe slim.

    var lobe = 1 - 0.48 * c;

    x = hw * lobe * Math.sin(2 * t);

    y = hh * c;

  }

  // 12 — CONCENTRIC SQUARES
  // Rounded squares that alternate with diamonds.

  else if (k === 12) {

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

  // 13 — TWISTING RIBBON
  // Rings that seem to turn around a vertical
  // axis: wide, narrow, wide again.

  else if (k === 13) {

    var turn = v * Math.PI * 1.4;

    var wd = 0.12 + 0.34 * Math.abs(Math.cos(turn));

    x = wd * c + 0.14 * Math.sin(turn);

    y = 0.15 * s * (0.8 + 0.2 * Math.sin(turn)) +
      q * 0.28;

  }

  // 14 — TANGENT CIRCLES
  // Nested circles that all touch in one point
  // on the right. Clearly asymmetrical.

  else if (k === 14) {

    var w = 0.12 + 0.88 * v;

    x = 0.46 - 0.46 * w * (1 - c);

    y = 0.46 * w * s;

  }

  // 15 — SWOOSH
  // Slim ellipses that lean upwards and share
  // their left end, each one reaching a bit
  // further to the right. Asymmetrical.

  else if (k === 15) {

    var aS = 0.26 + 0.20 * v;

    var bS = 0.065 + 0.095 * v;

    var tiltS = -0.40 + 0.06 * v;

    var exS = (-0.46 + aS) + aS * c;

    var eyS = bS * s;

    x = exS * Math.cos(tiltS) -
      eyS * Math.sin(tiltS);

    y = exS * Math.sin(tiltS) +
      eyS * Math.cos(tiltS);

  }

  // 16 — AMOEBA BLOBS
  // Soft, irregular, organic outlines. Every layer
  // has its own slow wobble.

  else {

    var ph = j * 1.7;

    var br = (0.55 + 0.45 * v) * (
      1 +
      0.16 * Math.sin(2 * t + ph) +
      0.11 * Math.sin(3 * t + ph * 1.3 + 1.0) +
      0.05 * Math.sin(5 * t + ph * 0.7)
    );

    x = 0.44 * br * c;

    y = 0.40 * br * s;

  }

  return { x: x, y: y };

}

// =========================================
// TRANSLATE LEARNING INTO GEOMETRY
// =========================================

function bpPoint(t, j) {

  // The state counts up and down without limit,
  // the list of shapes is a loop.

  var state = bpStates[j];

  var a = Math.floor(state);

  var blend = state - a;

  // While a layer changes shape it swirls
  // slightly around the centre.

  var v = j / Math.max(1, LAYER_COUNT - 1);

  var q = v * 2 - 1;

  var twist =
    Math.sin(blend * Math.PI) *
    q * TRANSITION_TWIST;

  var p = bpGeometry(bpShapeAt(a), t + twist, j);

  var r = bpGeometry(bpShapeAt(a + 1), t + twist, j);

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
// KEEP EVERYTHING INSIDE THE FRAME
// =========================================

// Space the outermost lines and circles need
// between their centre line and the frame edge:
// circle radius (including its breathing),
// circle outline and the glow.

function bpInset() {

  var unit = Math.min(width, height);

  var weight = Math.max(0.5, unit * STRING_WEIGHT);

  var glowHalf =
    (GLOW_STRENGTH > 0 ? weight * GLOW_WIDTH : weight) * 0.5;

  var circleHalf =
    unit * CIRCLE_SIZE * 0.5 * (1 + NODE_PULSE) +
    Math.max(0.8, unit * CIRCLE_STROKE) * 0.5;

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

  // Scale each axis independently so the
  // composition fills the frame. The space for
  // circles and glow is reserved as margin so
  // nothing is cut off.

  var inset = bpInset();

  var targetX =
    Math.max(1, width * FILL_WIDTH - 2 * inset) /
    Math.max(0.0001, maxX * 2);

  var targetY =
    Math.max(1, height * FILL_HEIGHT - 2 * inset) /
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

  // Safety net: measure the final lines and pull
  // them inside the frame if anything still
  // reaches over the edge.

  bpFitInside(inset);

}

function bpFitInside(inset) {

  var cx = width * 0.5;
  var cy = height * 0.5;

  var limitX = width * FILL_WIDTH * 0.5 - inset;
  var limitY = height * FILL_HEIGHT * 0.5 - inset;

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

  var fx = extentX > limitX ? limitX / extentX : 1;
  var fy = extentY > limitY ? limitY / extentY : 1;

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
// INDIVIDUAL NODE RHYTHM
// =========================================

// Each node has its own slow drift along the line
// (independent), plus one shared wave that runs
// through all layers (system). Both follow the
// motion clock, so they rest when nobody moves.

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

  var inset = bpInset();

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

      // The curve may not leave the frame.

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
// RESET LEARNING
// =========================================

function keyPressed() {

  if (key === "r" || key === "R") {

    bpInitialize();

  }



}

// =========================================
// SAVE PNG (press S)
// =========================================

function bpKeyDown(e) {

  // Ignore browser shortcuts such as Cmd + S.

  if (e.metaKey || e.ctrlKey || e.altKey) return;

  var k = (e.key || "").toLowerCase();

  if (e.code === "KeyS" || k === "s") {

    bpSaveRequested = true;

  }

}

// Downloads the canvas as a PNG file.

function bpDownloadPNG() {

  var cnv = drawingContext.canvas;

  cnv.toBlob(function (blob) {

    if (!blob) return;

    var a = document.createElement("a");

    a.href = URL.createObjectURL(blob);

    a.download = "interdependence_" + Date.now() + ".png";

    document.body.appendChild(a);

    a.click();

    document.body.removeChild(a);

    setTimeout(function () {

      URL.revokeObjectURL(a.href);

    }, 2000);

  }, "image/png");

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

// Returns the shape at a position in the endless
// order. The order is built from shuffled rounds of
// all shapes, so a shape only comes back after every
// other shape has been shown, and never twice in a row.

function bpShapeAt(n) {

  if (bpSequence.length === 0) {

    bpSequence.push(bpWrap(START_SHAPE));

  }

  while (bpSequence.length <= n + 1) {

    var deck = [];

    for (var i = 0; i < SHAPE_COUNT; i++) {

      deck.push(i);

    }

    // Shuffle.

    for (var i = deck.length - 1; i > 0; i--) {

      var r = Math.floor(Math.random() * (i + 1));

      var tmp = deck[i];

      deck[i] = deck[r];

      deck[r] = tmp;

    }

    var last = bpSequence[bpSequence.length - 1];

    // The first shape of a new round must differ
    // from the one before it.

    if (deck[0] === last) {

      var swap = 1 + Math.floor(Math.random() * (deck.length - 1));

      var tmp2 = deck[0];

      deck[0] = deck[swap];

      deck[swap] = tmp2;

    }

    var firstRound = bpSequence.length === 1;

    for (var i = 0; i < deck.length; i++) {

      if (firstRound && deck[i] === bpSequence[0]) continue;

      bpSequence.push(deck[i]);

    }

  }

  return bpSequence[Math.max(0, n)];

}

// Wraps any number into the range of shapes.

function bpWrap(k) {

  return ((k % SHAPE_COUNT) + SHAPE_COUNT) % SHAPE_COUNT;

}

// Silas

function keyPressed() {
if (key === 's' || key === 'S') {
  saveCanvas('sketch_' + Date.now(), 'png');
}
}