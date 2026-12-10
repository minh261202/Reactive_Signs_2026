
// REACTIVE SIGNS 2026
// INTERDEPENDENCE
// RESIDUAL GEOMETRY V2
//
// Smooth optical interference
// Continuous geometrical transformation
// Delayed geometrical memory

// =========================================
// SETTINGS
// =========================================

// Composition

var FILL_WIDTH = 0.94;
var FILL_HEIGHT = 0.95;

// Optical structure

var PATH_COUNT = 24;
var PATH_RESOLUTION = 300;

var LINE_WEIGHT = 0.0009;

// Circles

var POINTS_PER_PATH = 7;
var NODE_PATH_INTERVAL = 4;

var CIRCLE_SIZE = 0.026;
var CIRCLE_STROKE = 0.0018;

// Circulation

var FLOW_SPEED = 0.035;

// Interaction

var INTERACTION_STRENGTH = 6.28;

// Smoothness

var INPUT_SMOOTHING = 2.0;
var MORPH_SMOOTHING = 1.8;

// Geometrical memory

var MEMORY_SPEED = 18.0;

// Optical variation

var OPTICAL_SPREAD = 0.65;
var FOLD_AMOUNT = 0.45;

// Subtle breathing

var BREATH_AMOUNT = 0.003;
var BREATH_SPEED = 0.3;

// Fullscreen normalization

var FRAME_SMOOTHING = 2.5;

// =========================================
// GLOBAL VARIABLES
// =========================================

var rgTime = 0;
var rgTravel = 0;
var rgLastTime = 0;

var rgTarget = 0;
var rgInput = 0;
var rgPosition = 0;

var rgStates = [];
var rgPaths = [];

var rgCenterX = 0;
var rgCenterY = 0;

var rgExtentX = 1;
var rgExtentY = 1;

var rgFrameReady = false;
var rgReady = false;

var rgTAU = Math.PI * 2;

// =========================================
// SETUP
// =========================================

function setup() {

  if (typeof createPosterCanvas === "function") {

    createPosterCanvas();

  } else {

    createCanvas(windowWidth, windowHeight);

  }

  rgLastTime = millis();

}

// =========================================
// MAIN LOOP
// =========================================

function draw() {

  background(255);

  if (width < 1 || height < 1) return;

  if (!rgReady) {

    rgInitialize();

    rgReady = true;

  }

  var now = millis();

  var dt = Math.min(

    0.05,

    Math.max(0, (now - rgLastTime) / 1000)

  );

  rgLastTime = now;

  rgTime += dt;

  rgTravel += dt * FLOW_SPEED;

  rgInteraction();

  rgUpdateMotion(dt);

  rgGeneratePaths(dt);

  rgDrawStrings();

  rgDrawCircles();

}

// =========================================
// INITIALIZATION
// =========================================

function rgInitialize() {

  rgStates = [];

  for (var j = 0; j < PATH_COUNT; j++) {

    rgStates.push(0);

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
// CURSOR INTERACTION
// =========================================

function rgInteraction() {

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

  x = rgClamp(x, 0, 1);

  // Continuous interaction.
  // No sudden shape changes.

  rgTarget = x * INTERACTION_STRENGTH;

}

// =========================================
// DOUBLE-DAMPENED MOVEMENT
// =========================================

function rgUpdateMotion(dt) {

  // First smoothing stage:
  // filter the cursor movement.

  var inputBlend =

    1 - Math.exp(-dt * INPUT_SMOOTHING);

  rgInput +=

    (rgTarget - rgInput) * inputBlend;

  // Second smoothing stage:
  // soften the geometrical response.

  var morphBlend =

    1 - Math.exp(-dt * MORPH_SMOOTHING);

  rgPosition +=

    (rgInput - rgPosition) * morphBlend;

  // Geometrical memory.

  var memoryBlend =

    1 - Math.exp(-dt * MEMORY_SPEED);

  rgStates[0] +=

    (rgPosition - rgStates[0]) *

    memoryBlend;

  // Each string follows the preceding
  // string with a small delay.

  for (var j = 1; j < PATH_COUNT; j++) {

    rgStates[j] +=

      (rgStates[j - 1] - rgStates[j]) *

      memoryBlend;

  }

}

// =========================================
// CONTINUOUS GEOMETRY
// =========================================

function rgGeometry(t, layer, state) {

  var v =

    layer / Math.max(1, PATH_COUNT - 1);

  var q = v * 2 - 1;

  var c = Math.cos(t);
  var s = Math.sin(t);

  // Slowly changing geometrical phase.

  var a = state + q * OPTICAL_SPREAD;

  // Continuous folding coefficients.

  var fold = Math.sin(a);

  var expansion = Math.cos(a);

  var twist = Math.sin(a * 0.5);

  // Optical structure.

  var x =

    c * (0.78 + 0.18 * expansion) +

    Math.sin(2 * t) *

    fold * FOLD_AMOUNT;

  var y =

    s * (0.92 + 0.06 * expansion) +

    Math.cos(2 * t) *

    q * 0.10 * twist;

  // Gradual separation of the layers.

  x += q * 0.10;

  x +=

    q * Math.sin(t + state * 0.5) *

    0.12;

  y +=

    q * Math.cos(t + state * 0.3) *

    0.06;

  // Slowly changing inclination.

  var angle =

    Math.sin(state * 0.5) * 0.18 +

    q * Math.sin(state) * 0.12;

  var rx =

    x * Math.cos(angle) -

    y * Math.sin(angle);

  var ry =

    x * Math.sin(angle) +

    y * Math.cos(angle);

  // Almost imperceptible breathing.

  var breath = 1 +

    Math.sin(

      rgTime * BREATH_SPEED +

      v * Math.PI

    ) * BREATH_AMOUNT;

  return {

    x: rx * breath,

    y: ry * breath

  };

}

// =========================================
// GENERATE ALL PATHS
// =========================================

function rgGeneratePaths(dt) {

  rgPaths = [];

  var minX = Infinity;
  var maxX = -Infinity;

  var minY = Infinity;
  var maxY = -Infinity;

  for (var j = 0; j < PATH_COUNT; j++) {

    var path = [];

    for (var i = 0; i < PATH_RESOLUTION; i++) {

      var t =

        i / PATH_RESOLUTION * rgTAU;

      var p = rgGeometry(

        t,

        j,

        rgStates[j]

      );

      minX = Math.min(minX, p.x);
      maxX = Math.max(maxX, p.x);

      minY = Math.min(minY, p.y);
      maxY = Math.max(maxY, p.y);

      path.push(p);

    }

    rgPaths.push(path);

  }

  // =====================================
  // SMOOTH FULLSCREEN NORMALIZATION
  // =====================================

  var targetCX = (minX + maxX) * 0.5;
  var targetCY = (minY + maxY) * 0.5;

  var targetEX = Math.max(

    0.001,

    maxX - minX

  );

  var targetEY = Math.max(

    0.001,

    maxY - minY

  );

  if (!rgFrameReady) {

    rgCenterX = targetCX;
    rgCenterY = targetCY;

    rgExtentX = targetEX;
    rgExtentY = targetEY;

    rgFrameReady = true;

  }

  var frameBlend =

    1 - Math.exp(-dt * FRAME_SMOOTHING);

  rgCenterX +=

    (targetCX - rgCenterX) * frameBlend;

  rgCenterY +=

    (targetCY - rgCenterY) * frameBlend;

  rgExtentX +=

    (targetEX - rgExtentX) * frameBlend;

  rgExtentY +=

    (targetEY - rgExtentY) * frameBlend;

  // Keep the geometry inside the format
  // while avoiding sudden enlargement.

  var safeExtentX = Math.max(

    rgExtentX,

    2 * Math.abs(maxX - rgCenterX),

    2 * Math.abs(minX - rgCenterX)

  );

  var safeExtentY = Math.max(

    rgExtentY,

    2 * Math.abs(maxY - rgCenterY),

    2 * Math.abs(minY - rgCenterY)

  );

  var sx =

    width * FILL_WIDTH / safeExtentX;

  var sy =

    height * FILL_HEIGHT / safeExtentY;

  for (var j = 0; j < rgPaths.length; j++) {

    var path = rgPaths[j];

    for (var i = 0; i < path.length; i++) {

      var p = path[i];

      p.x = width * 0.5 +

        (p.x - rgCenterX) * sx;

      p.y = height * 0.5 +

        (p.y - rgCenterY) * sy;

    }

    rgPaths[j] = rgResample(path);

  }

}

// =========================================
// ARC-LENGTH RESAMPLING
// =========================================

function rgResample(path) {

  var count = path.length;

  var distances = [0];

  var total = 0;

  for (var i = 0; i < count; i++) {

    var a = path[i];

    var b = path[(i + 1) % count];

    var dx = b.x - a.x;

    var dy = b.y - a.y;

    total += Math.sqrt(dx * dx + dy * dy);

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

    var length = Math.max(

      0.000001,

      distances[index + 1] -

      distances[index]

    );

    var f =

      (target - distances[index]) / length;

    var a = path[index];

    var b = path[(index + 1) % count];

    result.push({

      x: rgMix(a.x, b.x, f),

      y: rgMix(a.y, b.y, f)

    });

  }

  return result;

}

// =========================================
// DRAW THE OPTICAL STRINGS
// =========================================

function rgDrawStrings() {

  var unit = Math.min(width, height);

  noFill();

  stroke(0);

  strokeWeight(

    Math.max(0.4, unit * LINE_WEIGHT)

  );

  for (var j = 0; j < rgPaths.length; j++) {

    var path = rgPaths[j];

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

// =========================================
// SAMPLE A PATH
// =========================================

function rgSamplePath(path, phase) {

  phase = ((phase % 1) + 1) % 1;

  var u = phase * path.length;

  var a = Math.floor(u);

  var b = (a + 1) % path.length;

  var f = u - a;

  return {

    x: rgMix(path[a].x, path[b].x, f),

    y: rgMix(path[a].y, path[b].y, f)

  };

}

// =========================================
// CONTINUOUS CIRCULATION
// =========================================

function rgDrawCircles() {

  var unit = Math.min(width, height);

  var diameter = unit * CIRCLE_SIZE;

  fill(255);

  stroke(0);

  strokeWeight(

    Math.max(0.8, unit * CIRCLE_STROKE)

  );

  for (

    var j = 0;

    j < PATH_COUNT;

    j += NODE_PATH_INTERVAL

  ) {

    var path = rgPaths[j];

    var direction =

      Math.floor(j / NODE_PATH_INTERVAL)

      % 2 === 0 ? 1 : -1;

    for (var i = 0; i < POINTS_PER_PATH; i++) {

      var phase =

        i / POINTS_PER_PATH +

        rgTravel * direction +

        j * 0.023;

      var p = rgSamplePath(path, phase);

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
// UTILITIES
// =========================================

function rgMix(a, b, t) {

  return a + (b - a) * t;

}

function rgClamp(x, a, b) {

  return Math.max(

    a,

    Math.min(b, x)

  );

}

function keyPressed() {
if (key === 's' || key === 'S') {
  saveCanvas('sketch_' + Date.now(), 'png');
}
}
