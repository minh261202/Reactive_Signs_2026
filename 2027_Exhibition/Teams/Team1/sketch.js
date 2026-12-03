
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

var FILL_WIDTH = 0.93;
var FILL_HEIGHT = 0.95;

var LAYER_COUNT = 9;
var NODES_PER_LAYER = 12;

var STRING_COUNT = 3;
var STRING_WEIGHT = 0.00085;
var STRING_SPREAD = 0.0035;

var CIRCLE_SIZE = 0.019;
var CIRCLE_STROKE = 0.0016;

var PATH_RESOLUTION = 240;

// Connections between layers

var CROSS_CONNECTIONS = true;
var CONNECTION_COUNT = 3;
var CONNECTION_WEIGHT = 0.0007;

// =========================================
// MOVEMENT SETTINGS
// =========================================

var FLOW_SPEED = 0.035;

var INPUT_SMOOTHING = 2.0;
var GEOMETRY_SMOOTHING = 1.5;

var MEMORY_SPEED = 14.0;

var ERROR_DEFORMATION = 0.65;

var SHAPE_RANGE = 5.0;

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

  background(255);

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

function bpInitialize() {

  bpWeights = [];
  bpBiases = [];

  bpVisualWeights = [];
  bpVisualErrors = [];

  bpGradients = [];
  bpStates = [];

  for (var j = 0; j < LAYER_COUNT; j++) {

    bpWeights.push(0.92);

    bpBiases.push(0);

    bpGradients.push(0);

    bpVisualWeights.push(0.92);

    bpVisualErrors.push(0);

    bpStates.push(0);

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

  var x = mouseX / width;

  // Poster tracking compatibility.

  if (

    typeof poster !== "undefined" &&
    poster &&
    poster.posNormal &&
    Number.isFinite(poster.posNormal.x)

  ) {

    x = poster.posNormal.x;

  }

  if (!Number.isFinite(x)) return;

  x = bpClamp(x, 0, 1);

  bpTarget = x * 2 - 1;

  // Smooth the incoming information.

  var blend =

    1 - Math.exp(-dt * INPUT_SMOOTHING);

  bpInput +=

    (bpTarget - bpInput) * blend;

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

  var targetShape =

    (bpInput + 1) * 0.5 * SHAPE_RANGE;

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
// SIX GEOMETRICAL CONFIGURATIONS
// =========================================

function bpGeometry(k, t, j) {

  var v = j / Math.max(1, LAYER_COUNT - 1);

  var q = v * 2 - 1;

  var c = Math.cos(t);
  var s = Math.sin(t);

  var x = 0;
  var y = 0;

  // 01 — COMPRESSION
  // Horizontal geometrical planes.

  if (k === 0) {

    x = 0.46 * c;

    y = q * 0.40 +

      (0.012 + 0.065 * q * q) * s;

  }

  // 02 — SPHERICAL PROJECTION

  else if (k === 1) {

    var latitude = q * 1.35;

    x = 0.46 * Math.cos(latitude) * c;

    y = 0.43 * Math.sin(latitude) +

      0.085 * Math.cos(latitude) * s;

  }

  // 03 — SHARED AXIS

  else if (k === 2) {

    x = q * 0.20 * (1 - c) +

      0.025 * c;

    y = 0.46 * s;

  }

  // 04 — INTERSECTING PLANES

  else if (k === 3) {

    var angle = q * 1.2;

    var px = 0.12 * c;
    var py = 0.46 * s;

    x = px * Math.cos(angle) -

      py * Math.sin(angle);

    y = px * Math.sin(angle) +

      py * Math.cos(angle);

  }

  // 05 — OPTICAL FOLD

  else if (k === 4) {

    x = 0.32 * c +

      q * 0.12 * Math.sin(2 * t);

    y = 0.46 * s +

      q * 0.025 * c;

  }

  // 06 — ASYMMETRICAL ORBITS

  else {

    var r = 1 - v * 0.55;

    x = 0.32 * r * c + q * 0.14;

    y = 0.34 * r * s + q * 0.14;

  }

  return { x: x, y: y };

}

// =========================================
// TRANSLATE LEARNING INTO GEOMETRY
// =========================================

function bpPoint(t, j) {

  var state = bpClamp(bpStates[j], 0, 5);

  var a = Math.floor(state);

  var b = Math.min(5, a + 1);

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

  // Keep a stable composition.
  // Only reduce scale when necessary.

  var sx =

    width * FILL_WIDTH /

    Math.max(1, maxX * 2);

  var sy =

    height * FILL_HEIGHT /

    Math.max(1, maxY * 2);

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

var FILL_WIDTH = 0.93;
var FILL_HEIGHT = 0.95;

var LAYER_COUNT = 9;
var NODES_PER_LAYER = 12;

var STRING_COUNT = 3;
var STRING_WEIGHT = 0.00085;
var STRING_SPREAD = 0.0035;

var CIRCLE_SIZE = 0.019;
var CIRCLE_STROKE = 0.0016;

var PATH_RESOLUTION = 240;

// Connections between layers

var CROSS_CONNECTIONS = true;
var CONNECTION_COUNT = 3;
var CONNECTION_WEIGHT = 0.0007;

// =========================================
// MOVEMENT SETTINGS
// =========================================

var FLOW_SPEED = 0.035;

var INPUT_SMOOTHING = 2.0;
var GEOMETRY_SMOOTHING = 1.5;

var MEMORY_SPEED = 14.0;

var ERROR_DEFORMATION = 0.65;

var SHAPE_RANGE = 5.0;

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

  background(255);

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

function bpInitialize() {

  bpWeights = [];
  bpBiases = [];

  bpVisualWeights = [];
  bpVisualErrors = [];

  bpGradients = [];
  bpStates = [];

  for (var j = 0; j < LAYER_COUNT; j++) {

    bpWeights.push(0.92);

    bpBiases.push(0);

    bpGradients.push(0);

    bpVisualWeights.push(0.92);

    bpVisualErrors.push(0);

    bpStates.push(0);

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

  var x = mouseX / width;

  // Poster tracking compatibility.

  if (

    typeof poster !== "undefined" &&
    poster &&
    poster.posNormal &&
    Number.isFinite(poster.posNormal.x)

  ) {

    x = poster.posNormal.x;

  }

  if (!Number.isFinite(x)) return;

  x = bpClamp(x, 0, 1);

  bpTarget = x * 2 - 1;

  // Smooth the incoming information.

  var blend =

    1 - Math.exp(-dt * INPUT_SMOOTHING);

  bpInput +=

    (bpTarget - bpInput) * blend;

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

  var targetShape =

    (bpInput + 1) * 0.5 * SHAPE_RANGE;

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
// SIX GEOMETRICAL CONFIGURATIONS
// =========================================

function bpGeometry(k, t, j) {

  var v = j / Math.max(1, LAYER_COUNT - 1);

  var q = v * 2 - 1;

  var c = Math.cos(t);
  var s = Math.sin(t);

  var x = 0;
  var y = 0;

  // 01 — COMPRESSION
  // Horizontal geometrical planes.

  if (k === 0) {

    x = 0.46 * c;

    y = q * 0.40 +

      (0.012 + 0.065 * q * q) * s;

  }

  // 02 — SPHERICAL PROJECTION

  else if (k === 1) {

    var latitude = q * 1.35;

    x = 0.46 * Math.cos(latitude) * c;

    y = 0.43 * Math.sin(latitude) +

      0.085 * Math.cos(latitude) * s;

  }

  // 03 — SHARED AXIS

  else if (k === 2) {

    x = q * 0.20 * (1 - c) +

      0.025 * c;

    y = 0.46 * s;

  }

  // 04 — INTERSECTING PLANES

  else if (k === 3) {

    var angle = q * 1.2;

    var px = 0.12 * c;
    var py = 0.46 * s;

    x = px * Math.cos(angle) -

      py * Math.sin(angle);

    y = px * Math.sin(angle) +

      py * Math.cos(angle);

  }

  // 05 — OPTICAL FOLD

  else if (k === 4) {

    x = 0.32 * c +

      q * 0.12 * Math.sin(2 * t);

    y = 0.46 * s +

      q * 0.025 * c;

  }

  // 06 — ASYMMETRICAL ORBITS

  else {

    var r = 1 - v * 0.55;

    x = 0.32 * r * c + q * 0.14;

    y = 0.34 * r * s + q * 0.14;

  }

  return { x: x, y: y };

}

// =========================================
// TRANSLATE LEARNING INTO GEOMETRY
// =========================================

function bpPoint(t, j) {

  var state = bpClamp(bpStates[j], 0, 5);

  var a = Math.floor(state);

  var b = Math.min(5, a + 1);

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

  // Keep a stable composition.
  // Only reduce scale when necessary.

  var sx =

    width * FILL_WIDTH /

    Math.max(1, maxX * 2);

  var sy =

    height * FILL_HEIGHT /

    Math.max(1, maxY * 2);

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
// DRAW FINE OPTICAL STRINGS
// =========================================

function bpDrawStrings() {

  var unit = Math.min(width, height);

  noFill();

  stroke(0);

  strokeWeight(

    Math.max(0.4, unit * STRING_WEIGHT)

  );

  for (var j = 0; j < LAYER_COUNT; j++) {

    var row = bpNodes[j];

    for (var i = 0; i < row.length; i++) {

      var start = row[i].phase;

      var end = start + 1 / NODES_PER_LAYER;

      for (var f = 0; f < STRING_COUNT; f++) {

        var offset =

          f - (STRING_COUNT - 1) * 0.5;

        beginShape();

        for (var k = 0; k <= 24; k++) {

          var t = k / 24;

          var phase = bpMix(start, end, t);

          var p = bpSample(j, phase);

          var next = bpSample(j, phase + 0.001);

          var dx = next.x - p.x;

          var dy = next.y - p.y;

          var length = Math.max(

            0.00001,

            Math.hypot(dx, dy)

          );

          // Error influences string tension.

          var tension = 1 +

            Math.abs(bpVisualErrors[j]) * 3;

          var spread =

            offset *

            unit *

            STRING_SPREAD *

            Math.sin(t * Math.PI) *

            tension;

          vertex(

            p.x - dy / length * spread,

            p.y + dx / length * spread

          );

        }

        endShape();

      }

    }

  }

}

// =========================================
// DRAW INTERDEPENDENT CONNECTIONS
// =========================================

function bpDrawConnections() {

  var unit = Math.min(width, height);

  noFill();

  stroke(0);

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
// DRAW HOLLOW CIRCLES
// =========================================

function bpDrawCircles() {

  var unit = Math.min(width, height);

  var diameter = unit * CIRCLE_SIZE;

  fill(255);

  stroke(0);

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
// DRAW FINE OPTICAL STRINGS
// =========================================

function bpDrawStrings() {

  var unit = Math.min(width, height);

  noFill();

  stroke(0);

  strokeWeight(

    Math.max(0.4, unit * STRING_WEIGHT)

  );

  for (var j = 0; j < LAYER_COUNT; j++) {

    var row = bpNodes[j];

    for (var i = 0; i < row.length; i++) {

      var start = row[i].phase;

      var end = start + 1 / NODES_PER_LAYER;

      for (var f = 0; f < STRING_COUNT; f++) {

        var offset =

          f - (STRING_COUNT - 1) * 0.5;

        beginShape();

        for (var k = 0; k <= 24; k++) {

          var t = k / 24;

          var phase = bpMix(start, end, t);

          var p = bpSample(j, phase);

          var next = bpSample(j, phase + 0.001);

          var dx = next.x - p.x;

          var dy = next.y - p.y;

          var length = Math.max(

            0.00001,

            Math.hypot(dx, dy)

          );

          // Error influences string tension.

          var tension = 1 +

            Math.abs(bpVisualErrors[j]) * 3;

          var spread =

            offset *

            unit *

            STRING_SPREAD *

            Math.sin(t * Math.PI) *

            tension;

          vertex(

            p.x - dy / length * spread,

            p.y + dx / length * spread

          );

        }

        endShape();

      }

    }

  }

}

// =========================================
// DRAW INTERDEPENDENT CONNECTIONS
// =========================================

function bpDrawConnections() {

  var unit = Math.min(width, height);

  noFill();

  stroke(0);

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
// DRAW HOLLOW CIRCLES
// =========================================

function bpDrawCircles() {

  var unit = Math.min(width, height);

  var diameter = unit * CIRCLE_SIZE;

  fill(255);

  stroke(0);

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

