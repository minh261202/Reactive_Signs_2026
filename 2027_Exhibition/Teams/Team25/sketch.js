// ============================================================
// REACTIVE SIGNS 2026
//
// INTERDEPENDENCE
// ERROR & CORRECTION
//
// Human movement
// Forward propagation
// Backpropagation
// Geometrical memory
// Continuous transformation
//
// Silas
// ============================================================


// ============================================================
// 01 — VISUAL SETTINGS
// ============================================================

var BACKGROUND_COLOR = 0;
var FOREGROUND_COLOR = 255;

var FILL_WIDTH = 0.94;
var FILL_HEIGHT = 0.94;

var LAYER_COUNT = 7;
var NODES_PER_LAYER = 7;

var PATH_RESOLUTION = 240;

// Single continuous lines.

var LINE_WEIGHT = 0.0022;
var MIN_LINE_WEIGHT = 1.5;

// Connections.

var CONNECTIONS = true;
var CONNECTION_COUNT = 2;

var CONNECTION_WEIGHT = 0.0018;

// Nodes.

var NODE_SIZE = 0.017;
var MIN_NODE_SIZE = 5;

var NODE_VARIATION = 0.65;

var HOLLOW_NODES = true;

// Graphical hierarchy.

var EMPHASIZE_PATHS = true;
var EMPHASIS_WEIGHT = 1.6;


// ============================================================
// 02 — INTERACTION SETTINGS
// ============================================================

// Smooth incoming tracking data.

var TRACKING_SMOOTHING = 14.0;

// Ignore small tracking fluctuations.

var MOVEMENT_DEADZONE = 0.012;

// Sensitivity of the movement.

var MOVEMENT_GAIN = 3.0;

// Smooth acceleration.

var ACCELERATION = 9.0;

// Smooth deceleration.
//
// Lower = longer, softer movement.
// Higher = quicker stopping.

var DECELERATION = 4.5;

// Maximum movement energy.

var MAX_ENERGY = 1.0;

// Ignore large tracking jumps.

var MAX_TRACKING_JUMP = 0.30;

// Use vertical movement as well.

var USE_VERTICAL_MOVEMENT = false;

// Mouse interaction for local testing.

var MOUSE_FALLBACK = true;


// ============================================================
// 03 — TRANSFORMATION SETTINGS
// ============================================================

// Node circulation.

var FLOW_SPEED = 0.32;

// Speed of transformation.

var TRANSFORMATION_SPEED = 5.5;

// Delay between layers.

var MEMORY_SPEED = 8.0;

// Additional smoothness.

var GEOMETRY_SMOOTHING = 6.0;

// Strength of geometrical deformation.

var DEFORMATION = 0.85;

// Number of configurations.

var SHAPE_COUNT = 6;

// Initial configuration.

var START_SHAPE = 0.0;


// ============================================================
// 04 — LEARNING SETTINGS
// ============================================================

var LEARNING_RATE = 0.45;

var TRAINING_STEPS = 3;

var TARGET_GAIN = 0.85;

var WEIGHT_LIMIT = 2.5;

var ERROR_GAIN = 0.85;


// ============================================================
// 05 — GLOBAL VARIABLES
// ============================================================

var rsTAU = Math.PI * 2;

var rsLastTime = 0;

var rsReady = false;

var rsTravel = 0;

var rsEnergy = 0;
var rsVelocity = 0;

var rsInput = 0;
var rsTarget = 0;

var rsShape = START_SHAPE;

var rsTrackValid = false;
var rsTrackSource = "";

var rsRawX = 0.5;
var rsRawY = 0.5;

var rsSmoothX = 0.5;
var rsSmoothY = 0.5;

var rsMouseSeen = false;

var rsStates = [];

var rsWeights = [];
var rsBiases = [];

var rsActivations = [];
var rsGradients = [];

var rsVisualWeights = [];
var rsVisualErrors = [];

var rsPaths = [];
var rsNodes = [];

var rsLoss = 0;


// ============================================================
// 06 — SETUP
// ============================================================

function setup() {

  if (typeof createPosterCanvas === "function") {

    createPosterCanvas();

  } else {

    createCanvas(windowWidth, windowHeight);

  }

  pixelDensity(1);

  strokeCap(ROUND);
  strokeJoin(ROUND);

  rsLastTime = millis();

}


// ============================================================
// 07 — DRAW
// ============================================================

function draw() {

  background(BACKGROUND_COLOR);

  if (width < 1 || height < 1) return;

  if (!rsReady) {

    rsInitialize();

    rsReady = true;

  }

  var now = millis();

  var elapsed = (now - rsLastTime) / 1000;

  var dt = rsClamp(elapsed, 0, 0.05);

  rsLastTime = now;

  if (elapsed > 0.3) {

    rsTrackValid = false;

  }


  // Human movement.

  rsInteraction(dt);


  // Movement energy gradually disappears.
  // There is no autonomous animation.

  if (rsEnergy > 0.0005) {

    rsUpdate(dt);

  }


  // Construct graphical system.

  rsGeneratePaths();

  rsGenerateNodes();


  // Draw connections first.

  if (CONNECTIONS) {

    rsDrawConnections();

  }


  // Draw trajectories.

  rsDrawPaths();


  // Draw graphical nodes.

  rsDrawNodes();

}


// ============================================================
// 08 — INITIALIZATION
// ============================================================

function rsInitialize() {

  rsStates = [];

  rsWeights = [];
  rsBiases = [];

  rsGradients = [];

  rsVisualWeights = [];
  rsVisualErrors = [];

  rsTravel = 0;

  rsEnergy = 0;
  rsVelocity = 0;

  rsShape = START_SHAPE;

  rsInput = 0;
  rsTarget = 0;

  rsTrackValid = false;

  rsLoss = 0;

  for (var j = 0; j < LAYER_COUNT; j++) {

    rsStates.push(START_SHAPE);

    rsWeights.push(0.92);

    rsBiases.push(0);

    rsGradients.push(0);

    rsVisualWeights.push(0.92);

    rsVisualErrors.push(0);

  }

}


// ============================================================
// 09 — GET TRACKING POSITION
// ============================================================

function rsGetPosition() {

  if (
    typeof poster !== "undefined" &&
    poster
  ) {

    if (
      poster.isTracking === false ||
      poster.personDetected === false
    ) {

      return null;

    }

    if (
      poster.posNormal &&
      Number.isFinite(poster.posNormal.x)
    ) {

      var x = poster.posNormal.x;

      var y = Number.isFinite(
        poster.posNormal.y
      )

        ? poster.posNormal.y

        : 0.5;

      if (
        x < 0 || x > 1 ||
        y < 0 || y > 1
      ) {

        return null;

      }

      return {

        x: x,

        y: y,

        source: "camera"

      };

    }

    return null;

  }


  // Mouse fallback.

  if (!MOUSE_FALLBACK) return null;

  if (
    mouseX !== pmouseX ||
    mouseY !== pmouseY
  ) {

    rsMouseSeen = true;

  }

  if (!rsMouseSeen) return null;

  if (
    mouseX < 0 ||
    mouseX > width ||
    mouseY < 0 ||
    mouseY > height
  ) {

    return null;

  }

  return {

    x: rsClamp(mouseX / width, 0, 1),

    y: rsClamp(mouseY / height, 0, 1),

    source: "mouse"

  };

}


// ============================================================
// 10 — SMOOTH HUMAN INTERACTION
//
// Continuous velocity estimation.
//
// No hard switching between movement
// and stillness.
// ============================================================

function rsInteraction(dt) {

  if (dt <= 0) return;

  var position = rsGetPosition();

  var targetEnergy = 0;

  var targetVelocity = 0;


  if (position) {

    var jump = Math.hypot(

      position.x - rsRawX,

      position.y - rsRawY

    );


    // First detection or tracking jump.

    if (
      !rsTrackValid ||
      position.source !== rsTrackSource ||
      jump > MAX_TRACKING_JUMP
    ) {

      rsRawX = position.x;
      rsRawY = position.y;

      rsSmoothX = position.x;
      rsSmoothY = position.y;

      rsTrackValid = true;

      rsTrackSource = position.source;

    } else {

      var oldX = rsSmoothX;
      var oldY = rsSmoothY;

      rsRawX = position.x;
      rsRawY = position.y;


      // Smooth tracking before calculating
      // velocity.

      var trackingBlend =

        1 - Math.exp(

          -dt * TRACKING_SMOOTHING

        );

      rsSmoothX +=

        (rsRawX - rsSmoothX) *
        trackingBlend;

      rsSmoothY +=

        (rsRawY - rsSmoothY) *
        trackingBlend;


      // Continuous velocity.

      var vx = (rsSmoothX - oldX) / dt;

      var vy = (rsSmoothY - oldY) / dt;

      if (!USE_VERTICAL_MOVEMENT) {

        vy = 0;

      }

      var speed = Math.hypot(vx, vy);


      // Soft dead zone.
      //
      // Instead of switching movement on/off,
      // gradually remove small velocities.

      var usableSpeed = Math.max(

        0,

        speed - MOVEMENT_DEADZONE

      );

      targetEnergy = rsClamp(

        usableSpeed * MOVEMENT_GAIN,

        0,

        MAX_ENERGY

      );


      // Signed velocity.

      var direction = vx;

      if (Math.abs(vy) > Math.abs(vx)) {

        direction = vy;

      }

      targetVelocity =

        Math.sign(direction) *
        targetEnergy;


      // Horizontal position is translated
      // into the neural network input.

      if (usableSpeed > 0) {

        rsTarget = rsSmoothX * 2 - 1;

      }

    }

  } else {

    rsTrackValid = false;

  }


  // ----------------------------------------------------------
  // Smooth acceleration and deceleration.
  // ----------------------------------------------------------

  var response =

    targetEnergy > rsEnergy

      ? ACCELERATION

      : DECELERATION;

  var blend =

    1 - Math.exp(-dt * response);

  rsEnergy +=

    (targetEnergy - rsEnergy) *
    blend;

  rsVelocity +=

    (targetVelocity - rsVelocity) *
    blend;


  // Eventually become completely still.

  if (
    targetEnergy === 0 &&
    rsEnergy < 0.0005
  ) {

    rsEnergy = 0;

    rsVelocity = 0;

  }

}


// ============================================================
// 11 — UPDATE SYSTEM
// ============================================================

function rsUpdate(dt) {

  var motionDt = dt * rsEnergy;


  // Movement-driven circulation.

  rsTravel +=

    rsVelocity *
    FLOW_SPEED *
    dt;


  // Smooth neural input.

  var inputBlend =

    1 - Math.exp(-dt * 7.0);

  rsInput +=

    (rsTarget - rsInput) *
    inputBlend;


  // Learning only occurs when the system
  // contains movement energy.

  for (var i = 0; i < TRAINING_STEPS; i++) {

    rsForward();

    rsBackward(

      motionDt / TRAINING_STEPS

    );

  }


  // Geometrical memory.

  rsUpdateGeometry(dt);

}


// ============================================================
// 12 — FORWARD PROPAGATION
// ============================================================

function rsForward() {

  rsActivations = [rsInput];

  for (var j = 0; j < LAYER_COUNT; j++) {

    var z =

      rsActivations[j] *
      rsWeights[j] +

      rsBiases[j];

    rsActivations.push(

      Math.tanh(z)

    );

  }

  var output = rsActivations[LAYER_COUNT];

  var desired = rsInput * TARGET_GAIN;

  var error = output - desired;

  rsLoss = 0.5 * error * error;

}


// ============================================================
// 13 — BACKPROPAGATION
// ============================================================

function rsBackward(dt) {

  var output = rsActivations[LAYER_COUNT];

  var desired = rsInput * TARGET_GAIN;

  var delta = output - desired;

  for (var j = LAYER_COUNT - 1; j >= 0; j--) {

    var activation = rsActivations[j + 1];

    delta *= 1 - activation * activation;

    var weightGradient =

      delta * rsActivations[j];

    var biasGradient = delta;

    rsGradients[j] = delta;

    var oldWeight = rsWeights[j];

    rsWeights[j] -=

      LEARNING_RATE *
      weightGradient *
      dt;

    rsBiases[j] -=

      LEARNING_RATE *
      biasGradient *
      dt;

    rsWeights[j] = rsClamp(

      rsWeights[j],

      -WEIGHT_LIMIT,

      WEIGHT_LIMIT

    );

    rsBiases[j] = rsClamp(

      rsBiases[j],

      -WEIGHT_LIMIT,

      WEIGHT_LIMIT

    );

    delta *= oldWeight;

  }

}


// ============================================================
// 14 — GEOMETRICAL MEMORY
//
// Each layer follows the previous layer
// with a continuous delay.
//
// Movement becomes a wave of transformation.
// ============================================================

function rsUpdateGeometry(dt) {

  var targetShape =

    (rsInput + 1) *
    0.5 *
    (SHAPE_COUNT - 1);


  // Transformation of the leading layer.

  var shapeBlend =

    1 - Math.exp(

      -dt *
      TRANSFORMATION_SPEED *
      rsEnergy

    );

  rsShape +=

    (targetShape - rsShape) *
    shapeBlend;


  // Smooth propagation through the layers.

  var memoryBlend =

    1 - Math.exp(

      -dt * MEMORY_SPEED

    );

  rsStates[0] +=

    (rsShape - rsStates[0]) *
    memoryBlend;

  for (var j = 1; j < LAYER_COUNT; j++) {

    rsStates[j] +=

      (rsStates[j - 1] - rsStates[j]) *
      memoryBlend;

  }


  // Neural learning influences geometry.

  var geometryBlend =

    1 - Math.exp(

      -dt * GEOMETRY_SMOOTHING

    );

  for (var j = 0; j < LAYER_COUNT; j++) {

    rsVisualWeights[j] +=

      (rsWeights[j] - rsVisualWeights[j]) *
      geometryBlend;

    rsVisualErrors[j] +=

      (rsGradients[j] - rsVisualErrors[j]) *
      geometryBlend;

  }

}


// ============================================================
// 15 — SIX GRAPHICAL CONFIGURATIONS
//
// Inspired by scientific diagrams,
// mathematical projections,
// information networks,
// experimental graphic design.
// ============================================================

function rsGeometry(k, t, j) {

  var v = j / Math.max(1, LAYER_COUNT - 1);

  var q = v * 2 - 1;

  var c = Math.cos(t);

  var s = Math.sin(t);

  var x = 0;
  var y = 0;


  // ----------------------------------------------------------
  // 01 — COMPRESSION
  //
  // Stacked elliptical planes.
  // Different levels of spatial compression.
  // ----------------------------------------------------------

  if (k === 0) {

    var compression =

      0.025 + 0.085 * q * q;

    x =

      (0.44 - 0.025 * (1 - q * q)) * c;

    y =

      q * 0.36 +

      compression * s;

  }


  // ----------------------------------------------------------
  // 02 — PROPAGATION
  //
  // Vertical trajectories.
  // A continuous wave through the layers.
  // ----------------------------------------------------------

  else if (k === 1) {

    x =

      q * 0.36 +

      0.075 * c +

      0.12 * Math.sin(t + q * 1.7);

    y =

      0.45 * s;

  }


  // ----------------------------------------------------------
  // 03 — INTERSECTION
  //
  // Rotating elliptical planes.
  // Inspired by learning-cycle diagrams.
  // ----------------------------------------------------------

  else if (k === 2) {

    var angle = q * 1.15;

    var px = 0.13 * c;

    var py = 0.44 * s;

    x =

      px * Math.cos(angle) -

      py * Math.sin(angle);

    y =

      px * Math.sin(angle) +

      py * Math.cos(angle);

    x += q * 0.06;

  }


  // ----------------------------------------------------------
  // 04 — NETWORK
  //
  // Distributed asymmetrical orbits.
  // ----------------------------------------------------------

  else if (k === 3) {

    var radius =

      0.12 + 0.065 * Math.cos(j * 1.7);

    var centerX =

      0.25 * Math.sin(j * 2.1);

    var centerY =

      q * 0.34;

    x =

      centerX +

      radius * c +

      0.045 * Math.sin(2 * t + j);

    y =

      centerY +

      0.10 * s;

  }


  // ----------------------------------------------------------
  // 05 — OPTICAL FOLD
  //
  // Continuous curved structures.
  // No sharp corners.
  // ----------------------------------------------------------

  else if (k === 4) {

    x =

      0.33 * c +

      q * 0.10 * Math.sin(2 * t);

    y =

      0.40 * s +

      q * 0.07 * Math.cos(t);

    x +=

      0.045 * Math.sin(3 * t + j * 0.3);

  }


  // ----------------------------------------------------------
  // 06 — ORGANIZATION
  //
  // Rounded rectangular circuits.
  // Inspired by technical network diagrams.
  // ----------------------------------------------------------

  else {

    var exponent = 0.45;

    var roundedX =

      Math.sign(c) *

      Math.pow(Math.abs(c), exponent);

    var roundedY =

      Math.sign(s) *

      Math.pow(Math.abs(s), exponent);

    var radiusX =

      0.43 - v * 0.25;

    var radiusY =

      0.42 - v * 0.19;

    x =

      radiusX * roundedX +

      q * 0.045;

    y =

      radiusY * roundedY -

      q * 0.055;

  }

  return {

    x: x,

    y: y

  };

}


// ============================================================
// 16 — CONTINUOUS SHAPE INTERPOLATION
// ============================================================

function rsPoint(t, j) {

  var state = rsClamp(

    rsStates[j],

    0,

    SHAPE_COUNT - 1

  );

  var a = Math.floor(state);

  var b = Math.min(

    SHAPE_COUNT - 1,

    a + 1

  );


  // Smootherstep interpolation.
  //
  // Continuous first and second derivatives
  // at the transition boundaries.

  var blend = rsEase(state - a);

  var p = rsGeometry(a, t, j);

  var q = rsGeometry(b, t, j);

  var x = rsMix(p.x, q.x, blend);

  var y = rsMix(p.y, q.y, blend);


  // Learning-induced deformation.

  var weight = rsVisualWeights[j] - 0.92;

  var error = rsVisualErrors[j];

  x +=

    weight *
    DEFORMATION *
    0.045 *
    Math.sin(2 * t);

  y +=

    weight *
    DEFORMATION *
    0.035 *
    Math.cos(t);


  // Error is expressed as tension
  // in the graphical structure.

  x +=

    error *
    ERROR_GAIN *
    0.16 *
    Math.sin(2 * t);

  y +=

    error *
    ERROR_GAIN *
    0.12 *
    Math.cos(t);

  return {

    x: x,

    y: y

  };

}


// ============================================================
// 17 — GENERATE PATHS
//
// Fixed composition scale.
//
// Prevents the artwork from jumping in size
// during a transformation.
// ============================================================

function rsGeneratePaths() {

  rsPaths = [];

  var sx = width * FILL_WIDTH;

  var sy = height * FILL_HEIGHT;

  for (var j = 0; j < LAYER_COUNT; j++) {

    var path = [];

    for (var i = 0; i < PATH_RESOLUTION; i++) {

      var t =

        i / PATH_RESOLUTION *
        rsTAU;

      var p = rsPoint(t, j);

      path.push({

        x: width * 0.5 + p.x * sx,

        y: height * 0.5 + p.y * sy

      });

    }

    rsPaths.push(

      rsResample(path)

    );

  }

}


// ============================================================
// 18 — ARC-LENGTH RESAMPLING
//
// Smooth and evenly distributed movement
// along every trajectory.
// ============================================================

function rsResample(path) {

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

    var target =

      i / count * total;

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

      x: rsMix(a.x, b.x, f),

      y: rsMix(a.y, b.y, f)

    });

  }

  return result;

}


// ============================================================
// 19 — SAMPLE PATH
// ============================================================

function rsSample(j, phase) {

  var path = rsPaths[j];

  phase = ((phase % 1) + 1) % 1;

  var u = phase * path.length;

  var a = Math.floor(u);

  var b = (a + 1) % path.length;

  var f = u - a;

  return {

    x: rsMix(path[a].x, path[b].x, f),

    y: rsMix(path[a].y, path[b].y, f)

  };

}


// ============================================================
// 20 — GENERATE NODES
//
// Each node has a permanent identity.
//
// No random repositioning.
// No flickering.
// No autonomous movement.
// ============================================================

function rsGenerateNodes() {

  rsNodes = [];

  for (var j = 0; j < LAYER_COUNT; j++) {

    var row = [];

    var direction =

      j % 2 === 0 ? 1 : -1;

    for (var i = 0; i < NODES_PER_LAYER; i++) {

      var phase =

        i / NODES_PER_LAYER +

        rsTravel * direction +

        j * 0.037;

      var p = rsSample(j, phase);

      p.phase = phase;

      p.index = i;

      p.layer = j;

      row.push(p);

    }

    rsNodes.push(row);

  }

}


// ============================================================
// 21 — DRAW TRAJECTORIES
//
// Single clean lines.
// Controlled graphical hierarchy.
// ============================================================

function rsDrawPaths() {

  var unit = Math.min(width, height);

  noFill();

  stroke(FOREGROUND_COLOR);

  strokeCap(ROUND);

  strokeJoin(ROUND);

  for (var j = 0; j < LAYER_COUNT; j++) {

    var emphasis = 1;

    if (
      EMPHASIZE_PATHS &&
      j % 3 === 0
    ) {

      emphasis = EMPHASIS_WEIGHT;

    }

    strokeWeight(

      Math.max(

        MIN_LINE_WEIGHT,

        unit * LINE_WEIGHT * emphasis

      )

    );

    var path = rsPaths[j];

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


// ============================================================
// 22 — DRAW NETWORK CONNECTIONS
//
// Stable topology.
//
// Connections do not randomly appear
// or disappear.
//
// Their curvature changes continuously.
// ============================================================

function rsDrawConnections() {

  var unit = Math.min(width, height);

  noFill();

  stroke(FOREGROUND_COLOR);

  strokeWeight(

    Math.max(

      1.2,

      unit * CONNECTION_WEIGHT

    )

  );

  for (var j = 0; j < LAYER_COUNT - 1; j++) {

    for (var i = 0; i < CONNECTION_COUNT; i++) {

      var index = Math.floor(

        i * NODES_PER_LAYER /
        CONNECTION_COUNT

      );

      var a = rsNodes[j][

        (index + j) % NODES_PER_LAYER

      ];

      var b = rsNodes[j + 1][

        (index + j + 2) % NODES_PER_LAYER

      ];


      // Connection vector.

      var dx = b.x - a.x;

      var dy = b.y - a.y;

      var length = Math.max(

        0.00001,

        Math.hypot(dx, dy)

      );


      // Perpendicular direction.

      var nx = -dy / length;

      var ny = dx / length;


      // Error influences curvature.

      var error = rsVisualErrors[j];

      var tension =

        length *
        (0.08 + error * 0.35);

      var sign =

        (j + i) % 2 === 0 ? 1 : -1;

      var c1x =

        a.x + dx * 0.33 +

        nx * tension * sign;

      var c1y =

        a.y + dy * 0.33 +

        ny * tension * sign;

      var c2x =

        a.x + dx * 0.66 +

        nx * tension * sign;

      var c2y =

        a.y + dy * 0.66 +

        ny * tension * sign;

      bezier(

        a.x, a.y,

        c1x, c1y,

        c2x, c2y,

        b.x, b.y

      );

    }

  }

}


// ============================================================
// 23 — DRAW GRAPHICAL NODES
//
// Solid and hollow circles.
//
// Size expresses neural activation.
//
// Inspired by information diagrams,
// eye-tracking maps and network notation.
// ============================================================

function rsDrawNodes() {

  var unit = Math.min(width, height);

  var baseSize = Math.max(

    MIN_NODE_SIZE,

    unit * NODE_SIZE

  );

  for (var j = 0; j < LAYER_COUNT; j++) {

    for (var i = 0; i < NODES_PER_LAYER; i++) {

      var p = rsNodes[j][i];

      var activation = Math.abs(

        rsActivations[j + 1] || 0

      );

      var hierarchy =

        (i + j * 2) % 5 === 0;

      var size =

        baseSize *

        (1 + activation * NODE_VARIATION);

      if (hierarchy) {

        size *= 1.55;

      }


      // Selected nodes become hollow.
      // Their background interrupts the line.

      var hollow =

        HOLLOW_NODES &&

        (i + j) % 4 === 0;

      if (hollow) {

        fill(BACKGROUND_COLOR);

        stroke(FOREGROUND_COLOR);

        strokeWeight(

          Math.max(

            1.5,

            unit * LINE_WEIGHT

          )

        );

      } else {

        noStroke();

        fill(FOREGROUND_COLOR);

      }

      ellipse(

        p.x,

        p.y,

        size,

        size

      );

    }

  }

}


// ============================================================
// 24 — KEYBOARD CONTROLS
// ============================================================

function keyPressed() {

  // Reset.

  if (key === "r" || key === "R") {

    rsInitialize();

  }


  // Invert.

  if (key === "i" || key === "I") {

    var previous = BACKGROUND_COLOR;

    BACKGROUND_COLOR = FOREGROUND_COLOR;

    FOREGROUND_COLOR = previous;

  }


  // Connections.

  if (key === "c" || key === "C") {

    CONNECTIONS = !CONNECTIONS;

  }


  // Hollow nodes.

  if (key === "n" || key === "N") {

    HOLLOW_NODES = !HOLLOW_NODES;

  }


  // Line hierarchy.

  if (key === "v" || key === "V") {

    EMPHASIZE_PATHS = !EMPHASIZE_PATHS;

  }

}


// ============================================================
// 25 — RESIZING
// ============================================================

function windowResized() {

  if (typeof createPosterCanvas !== "function") {

    resizeCanvas(windowWidth, windowHeight);

  }

  rsTrackValid = false;

}


// ============================================================
// 26 — UTILITIES
// ============================================================

function rsMix(a, b, t) {

  return a + (b - a) * t;

}


function rsClamp(x, a, b) {

  return Math.max(a, Math.min(b, x));

}


function rsEase(t) {

  t = rsClamp(t, 0, 1);

  return t * t * t *

    (t * (t * 6 - 15) + 10);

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