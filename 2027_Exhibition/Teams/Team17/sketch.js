
// REACTIVE SIGNS 2026
// CHAIN PATTERN
// MIRRORED LINKS
//
// Circle chains on a grid
// Mirrored composition
// Contour lines of a noise field
// Cursor X: pattern morphing
// Cursor Y: density of the chains

// =========================================
// VISUAL SETTINGS
// =========================================

// Colours

var BACKGROUND_COLOR = "#1b231f";
var OUTLINE_COLOR = "#3d9a6d";
var FILL_COLOR = "#dccaf0";
var HOLE_COLOR = "#0b0b0b";

// Grid (use an odd number for a centred axis)

var GRID_COLUMNS = 17;

var MIRROR_X = true;
var MIRROR_Y = true;

// Shape of the nodes (relative to one grid cell)

var NODE_SIZE = 0.94;
var OUTLINE_SIZE = 0.15;
var HOLE_SIZE = 0.40;

// Some holes are smaller dots (0 = all equal)

var HOLE_VARIATION = 0.45;

// Connections between nodes

var CONNECT_DIAGONALS = true;

// Nodes weaker than this are not drawn

var MIN_VISIBLE = 0.12;

// =========================================
// MOVEMENT SETTINGS
// =========================================

var FLOW_SPEED = 0.035;

var INPUT_SMOOTHING = 2.0;

// How far the cursor (horizontal) travels
// through the noise field

var MORPH_RANGE = 3.0;

// Pattern size

var NOISE_SCALE = 0.30;
var NOISE_OCTAVES = 2;
var PATTERN_SEED = 7;

// Cursor (vertical) changes the thickness
// of the chains: top = thin, bottom = dense

var BAND_MIN = 0.035;
var BAND_MAX = 0.20;

// =========================================
// GLOBAL VARIABLES
// =========================================

var chTime = 0;
var chLastTime = 0;

var chTargetX = 0.5;
var chTargetY = 0.5;

var chInputX = 0.5;
var chInputY = 0.5;

var chCols = 1;
var chRows = 1;

var chCell = 1;

var chOffsetX = 0;
var chOffsetY = 0;

var chStrength = [];

// =========================================
// SETUP
// =========================================

function setup() {

  if (typeof createPosterCanvas === "function") {

    createPosterCanvas();

  } else {

    createCanvas(windowWidth, windowHeight);

  }

  noiseSeed(PATTERN_SEED);

  noiseDetail(NOISE_OCTAVES, 0.5);

  chLastTime = millis();

}

// =========================================
// MAIN LOOP
// =========================================

function draw() {

  background(BACKGROUND_COLOR);

  if (width < 1 || height < 1) return;

  var now = millis();

  var dt = Math.min(

    0.05,

    Math.max(0, (now - chLastTime) / 1000)

  );

  chLastTime = now;

  chTime += dt;

  // 01 — Detect viewer movement.

  chInteraction(dt);

  // 02 — Build the grid and the pattern.

  chBuildGrid();

  // 03 — Draw the chains.

  chDrawChains();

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

function chInteraction(dt) {

  var x = mouseX / width;
  var y = mouseY / height;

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

  chTargetX = chClamp(x, 0, 1);
  chTargetY = chClamp(y, 0, 1);

  // Smooth the incoming information.

  var blend =

    1 - Math.exp(-dt * INPUT_SMOOTHING);

  chInputX +=

    (chTargetX - chInputX) * blend;

  chInputY +=

    (chTargetY - chInputY) * blend;

}

// =========================================
// BUILD THE GRID AND THE PATTERN
// =========================================

function chBuildGrid() {

  chCols = Math.max(3, Math.round(GRID_COLUMNS));

  chCell = width / chCols;

  chRows = Math.max(3, Math.floor(height / chCell));

  // Keep an odd number of rows for a centred axis.

  if (chRows % 2 === 0) chRows -= 1;

  chOffsetX = 0;

  chOffsetY = (height - chRows * chCell) * 0.5;

  chStrength = [];

  for (var j = 0; j < chRows; j++) {

    var row = [];

    for (var i = 0; i < chCols; i++) {

      row.push(chField(i, j));

    }

    chStrength.push(row);

  }

}

// =========================================
// PATTERN FIELD
// =========================================

function chMirrorX(i) {

  return MIRROR_X ? Math.min(i, chCols - 1 - i) : i;

}

function chMirrorY(j) {

  return MIRROR_Y ? Math.min(j, chRows - 1 - j) : j;

}

// Contour lines of a noise field become
// chains of circles. The cursor moves through
// the field (X) and changes the line
// thickness (Y).

function chField(i, j) {

  var ci = chMirrorX(i);
  var cj = chMirrorY(j);

  var z =

    chInputX * MORPH_RANGE +

    chTime * FLOW_SPEED;

  var n = noise(

    ci * NOISE_SCALE + 11.3,

    cj * NOISE_SCALE + 4.7,

    z

  );

  var band = chMix(BAND_MIN, BAND_MAX, chInputY);

  var r = Math.abs(n - 0.5);

  var s = 1 - r / band;

  return chEase(s);

}

// Stable pseudo-random value per mirrored cell.

function chHash(i, j) {

  var h = Math.sin(

    chMirrorX(i) * 127.1 +

    chMirrorY(j) * 311.7

  ) * 43758.5453;

  return h - Math.floor(h);

}

function chVisible(i, j) {

  if (i < 0 || j < 0) return false;
  if (i >= chCols || j >= chRows) return false;

  return chStrength[j][i] > MIN_VISIBLE;

}

// =========================================
// DRAW THE CHAINS
// =========================================

function chDrawChains() {

  var outline = chCell * OUTLINE_SIZE * 2;

  // 01 — Green outline.

  chDrawPass(OUTLINE_COLOR, outline);

  // 02 — Light fill.

  chDrawPass(FILL_COLOR, 0);

  // 03 — Black holes.

  chDrawHoles();

}

function chCenterX(i) {

  return chOffsetX + (i + 0.5) * chCell;

}

function chCenterY(j) {

  return chOffsetY + (j + 0.5) * chCell;

}

function chDrawPass(col, extra) {

  strokeCap(ROUND);

  // Connections.

  stroke(col);

  for (var j = 0; j < chRows; j++) {

    for (var i = 0; i < chCols; i++) {

      if (!chVisible(i, j)) continue;

      // Right and down neighbours.

      chConnect(i, j, i + 1, j, extra);

      chConnect(i, j, i, j + 1, extra);

      // Diagonals, only when the cells
      // between them are empty.

      if (CONNECT_DIAGONALS) {

        if (

          !chVisible(i + 1, j) &&
          !chVisible(i, j + 1)

        ) {

          chConnect(i, j, i + 1, j + 1, extra);

        }

        if (

          !chVisible(i - 1, j) &&
          !chVisible(i, j + 1)

        ) {

          chConnect(i, j, i - 1, j + 1, extra);

        }

      }

    }

  }

  // Nodes.

  noStroke();

  fill(col);

  for (var j = 0; j < chRows; j++) {

    for (var i = 0; i < chCols; i++) {

      if (!chVisible(i, j)) continue;

      var s = chStrength[j][i];

      var d = chCell * NODE_SIZE * s + extra * s;

      ellipse(chCenterX(i), chCenterY(j), d, d);

    }

  }

}

function chConnect(i1, j1, i2, j2, extra) {

  if (!chVisible(i2, j2)) return;

  var s = Math.min(

    chStrength[j1][i1],

    chStrength[j2][i2]

  );

  strokeWeight(

    Math.max(0.5, chCell * NODE_SIZE * s + extra * s)

  );

  line(

    chCenterX(i1), chCenterY(j1),

    chCenterX(i2), chCenterY(j2)

  );

}

function chDrawHoles() {

  noStroke();

  fill(HOLE_COLOR);

  for (var j = 0; j < chRows; j++) {

    for (var i = 0; i < chCols; i++) {

      if (!chVisible(i, j)) continue;

      var s = chStrength[j][i];

      var variation =

        1 - HOLE_VARIATION * chHash(i, j);

      var d = chCell * HOLE_SIZE * variation * s;

      ellipse(chCenterX(i), chCenterY(j), d, d);

    }

  }

}

// =========================================
// NEW PATTERN
// =========================================

function keyPressed() {

  // R = restart the time, N = new random pattern.

  if (key === "r" || key === "R") {

    chTime = 0;

  }

  if (key === "n" || key === "N") {

    noiseSeed(Math.floor(Math.random() * 100000));

  }

}

// =========================================
// UTILITIES
// =========================================

function chMix(a, b, t) {

  return a + (b - a) * t;

}

function chClamp(x, a, b) {

  return Math.max(a, Math.min(b, x));

}

function chEase(t) {

  t = chClamp(t, 0, 1);

  return t * t * (3 - 2 * t);

}
// Silas

function keyPressed() {
if (key === 's' || key === 'S') {
  saveCanvas('sketch_' + Date.now(), 'png');
}
}