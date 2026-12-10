
// REACTIVE SIGNS 2026
// MORPHOGENESIS
// A living organism made of particles

// ==========================================
// SETTINGS
// ==========================================

var mgParticleCount = 3200;

var mgInvert = true;
var mgScale = 0.79;

var mgBreathing = 0.025;
var mgSensitivity = 1.0;
var mgTurbulence = 0.12;
var mgTransition = 0.035;

var mgParticles = [];

var mgTime = 0;
var mgX = 0.5;
var mgY = 0.5;

var mgLastX = 0.5;
var mgLastY = 0.5;

var mgMovement = 0;
var mgState = 0;
var mgLastTime = 0;

// ==========================================
// REQUIRED POSTER SETUP
// ==========================================

function setup() {
  createPosterCanvas();
}

// ==========================================
// MAIN DRAW
// ==========================================

function draw() {

  background(mgInvert ? 0 : 255);

  if (width <= 0 || height <= 0) return;

  if (mgParticles.length === 0) {
    mgInitialize();
  }

  mgTime = millis() * 0.001;

  var dt = mgLastTime === 0
    ? 1 / 60
    : Math.min(0.05, Math.max(
        0.001, mgTime - mgLastTime
      ));

  mgLastTime = mgTime;

  mgTracking(dt);
  mgOrganism(dt);

}

// ==========================================
// UTILITIES
// ==========================================

function mgRandom() {
  return Math.random();
}

function mgClamp(v, low, high) {
  return Math.max(low, Math.min(high, v));
}

function mgMix(a, b, t) {
  return a + (b - a) * t;
}

function mgSmooth(t) {

  t = mgClamp(t, 0, 1);

  return t * t * (3 - 2 * t);

}

function mgGaussian() {

  var a = Math.max(0.00001, mgRandom());
  var b = mgRandom();

  return Math.sqrt(-2 * Math.log(a)) *
    Math.cos(Math.PI * 2 * b);

}

// ==========================================
// PARTICLE CREATION
// ==========================================

function mgInitialize() {

  for (var i = 0; i < mgParticleCount; i++) {

    var angle = mgRandom() * Math.PI * 2;

    mgParticles.push({

      angle: angle,

      group: mgRandom(),

      radial: mgRandom(),

      grain: mgGaussian(),

      phase: mgRandom() * Math.PI * 2,

      speed: 0.4 + mgRandom() * 0.8,

      size: 0.35 + Math.pow(
        mgRandom(), 2
      ) * 1.6,

      opacity: 90 + mgRandom() * 165,

      x: 0,
      y: 0,

      vx: 0,
      vy: 0,

      ready: false

    });

  }

}

// ==========================================
// POSTER TRACKING
// ==========================================

function mgTracking(dt) {

  var tx = 0.5;
  var ty = 0.5;

  if (typeof mouseX === "number") {
    tx = mouseX / width;
  }

  if (typeof mouseY === "number") {
    ty = mouseY / height;
  }

  if (
    typeof poster !== "undefined" &&
    poster &&
    poster.posNormal
  ) {

    if (Number.isFinite(poster.posNormal.x)) {
      tx = poster.posNormal.x;
    }

    if (Number.isFinite(poster.posNormal.y)) {
      ty = poster.posNormal.y;
    }

  }

  tx = Number.isFinite(tx) ? tx : 0.5;
  ty = Number.isFinite(ty) ? ty : 0.5;

  tx = mgClamp(tx, 0, 1);
  ty = mgClamp(ty, 0, 1);

  var dx = tx - mgLastX;
  var dy = ty - mgLastY;

  var speed = Math.sqrt(
    dx * dx + dy * dy
  ) / dt;

  var excitation = mgClamp(
    speed * 0.35 * mgSensitivity,
    0, 1
  );

  var response = 1 - Math.exp(-dt * 7);

  mgMovement +=
    (excitation - mgMovement) * response;

  mgLastX = tx;
  mgLastY = ty;

  mgX += (tx - mgX) * response;
  mgY += (ty - mgY) * response;

  // Centre = normal circle.
  // Left = inner nucleus.
  // Right = expanded organic mutation.

  var targetState;

  if (mgX < 0.5) {

    targetState = mgMix(
      1, 0,
      mgSmooth(mgX * 2)
    );

  } else {

    targetState = mgMix(
      0, 3,
      mgSmooth((mgX - 0.5) * 2)
    );

  }

  var transition =
    1 - Math.pow(1 - mgTransition, dt * 60);

  mgState +=
    (targetState - mgState) * transition;

}

// ==========================================
// OUTER MEMBRANE
// ==========================================

function mgOuterRadius(a, state) {

  var opening = mgClamp(state, 0, 1);

  var expansion = mgClamp(
    state - 1, 0, 1
  );

  var mutation = mgClamp(
    state - 2, 0, 1
  );

  var r = 1;

  // Very subtle irregularities.

  r += opening * 0.025 *
    Math.sin(a * 5 + mgTime * 0.3);

  // A cellular, lobed membrane.

  r += expansion * (

    Math.sin(a * 6 + 0.8) * 0.065 +

    Math.cos(a * 3 - 0.5) * 0.045

  );

  // Stronger asymmetrical mutation.

  r += mutation * (

    Math.sin(a * 3 + 1.2) * 0.15 +

    Math.cos(a * 5 - 0.7) * 0.12 +

    Math.sin(a * 8 + 0.4) * 0.065 +

    Math.cos(a * 2) * 0.06

  );

  // Continuous organic breathing.

  r += mgBreathing *
    Math.sin(mgTime * 1.1);

  r += (0.008 + mutation * 0.025) *
    Math.sin(a * 4 - mgTime * 0.55);

  return r;

}

// ==========================================
// INNER MEMBRANE
// ==========================================

function mgInnerRadius(a, state) {

  var r;

  if (state < 1) {

    r = mgMix(
      0.025,
      0.19,
      mgSmooth(state)
    );

  } else if (state < 2) {

    r = mgMix(
      0.19,
      0.66,
      mgSmooth(state - 1)
    );

  } else {

    r = mgMix(
      0.66,
      0.84,
      mgSmooth(state - 2)
    );

  }

  var irregularity = mgClamp(
    state - 0.8, 0, 2.2
  ) / 2.2;

  r += irregularity * (

    Math.sin(a * 6 + 1.1) * 0.055 +

    Math.cos(a * 3 - 0.4) * 0.06 +

    Math.sin(a * 8 + mgTime * 0.3) *
    0.035

  );

  return Math.max(0.015, r);

}

// ==========================================
// PARTICLE ORGANISM
// ==========================================

function mgOrganism(dt) {

  var unit = Math.min(width, height);

  var radius = unit * mgScale * 0.5;

  // One large central organism.

  var cx = width * 0.5;
  var cy = height * 0.5;

  var mutation = mgClamp(
    mgState - 2, 0, 1
  );

  var opening = mgClamp(
    mgState, 0, 1
  );

  var verticalStretch =
    1 + mutation * 0.20;

  var horizontalStretch =
    1 - mutation * 0.08;

  // Vertical viewer movement controls
  // the intensity of the breathing.

  var breathIntensity =
    0.5 + mgY * 1.2;

  var breath = 1 +

    Math.sin(mgTime * 0.95) *
    mgBreathing *
    breathIntensity;

  noStroke();

  for (var i = 0; i < mgParticles.length; i++) {

    var p = mgParticles[i];

    // Slow internal circulation.

    var a = p.angle +

      Math.sin(
        mgTime * 0.16 + p.phase
      ) * 0.025 +

      Math.sin(
        p.angle * 3 + mgTime * 0.3
      ) * mutation * 0.055;

    var outer = mgOuterRadius(a, mgState);
    var inner = mgInnerRadius(a, mgState);

    // Prevent the two membranes crossing.

    inner = Math.min(
      inner, outer - 0.035
    );

    var r;

    // ======================================
    // OUTER PARTICLE ACCUMULATION
    // ======================================

    if (p.group < 0.58) {

      r = outer +

        p.grain *
        (0.018 + mutation * 0.009);

    }

    // ======================================
    // FORMATION OF THE INNER MEMBRANE
    // ======================================

    else if (p.group < 0.86) {

      // In the resting state these particles
      // belong to the outer membrane.

      var originalRadius =
        outer - 0.035 +
        p.grain * 0.035;

      var innerRadius =
        inner + p.grain * 0.018;

      r = mgMix(
        originalRadius,
        innerRadius,
        mgSmooth(opening)
      );

    }

    // ======================================
    // FLOATING INTERNAL PARTICLES
    // ======================================

    else {

      var initial = Math.sqrt(p.radial);

      var band = mgMix(
        inner,
        outer,
        p.radial
      );

      r = mgMix(
        initial,
        band,
        opening
      );

      r += p.grain * 0.012;

    }

    // ======================================
    // ORGANIC PARTICLE CLUSTERING
    // ======================================

    var clustering = Math.sin(
      a * 9 +
      Math.sin(a * 3) * 2 +
      mgTime * 0.15
    );

    r += clustering *
      p.grain *
      (0.006 + mutation * 0.015);

    // ======================================
    // MOVEMENT-DRIVEN TURBULENCE
    // ======================================

    var turbulence =
      mgMovement * mgTurbulence;

    var jitterX = Math.sin(

      mgTime * (2 + p.speed) +
      p.phase +
      a * 6

    ) * radius * turbulence;

    var jitterY = Math.cos(

      mgTime * (2.3 + p.speed) +
      p.phase +
      a * 4

    ) * radius * turbulence;

    // Small autonomous movement.

    var driftX = Math.sin(
      mgTime * p.speed + p.phase
    ) * radius * 0.006;

    var driftY = Math.cos(
      mgTime * p.speed + p.phase
    ) * radius * 0.006;

    // ======================================
    // TARGET POSITION
    // ======================================

    var targetX = cx +

      Math.cos(a) *
      r * radius *
      horizontalStretch *
      breath +

      jitterX +
      driftX;

    var targetY = cy +

      Math.sin(a) *
      r * radius *
      verticalStretch *
      breath +

      jitterY +
      driftY;

    // Local viewer influence.

    var dx = targetX - mgX * width;
    var dy = targetY - mgY * height;

    var distance = Math.sqrt(
      dx * dx + dy * dy
    );

    var influence = Math.exp(

      -distance * distance /
      Math.pow(unit * 0.24, 2)

    );

    var force =
      influence *
      mgMovement *
      unit * 0.08;

    targetX +=
      dx / Math.max(1, distance) * force;

    targetY +=
      dy / Math.max(1, distance) * force;

    // ======================================
    // SOFT PARTICLE PHYSICS
    // ======================================

    if (!p.ready) {

      p.x = targetX;
      p.y = targetY;
      p.ready = true;

    }

    var step = dt * 60;

    p.vx +=
      (targetX - p.x) * 0.025 * step;

    p.vy +=
      (targetY - p.y) * 0.025 * step;

    p.vx *= Math.pow(0.84, step);
    p.vy *= Math.pow(0.84, step);

    p.x += p.vx * step;
    p.y += p.vy * step;

    // ======================================
    // STIPPLE TEXTURE
    // ======================================

    var size =

      p.size *
      Math.max(0.65, unit / 420);

    var flicker = 0.85 +

      Math.sin(
        mgTime * p.speed + p.phase
      ) * 0.15;

    var opacity = p.opacity * flicker;

    // Interior particles are more subtle.

    if (p.group >= 0.86) {

      opacity *= 0.48;
      size *= 0.75;

    }

    // Occasional brighter concentrations.

    if (i % 13 === 0) {

      size *= 1.25;

      opacity = Math.min(
        255,
        opacity * 1.3
      );

    }

    // Selective motion trails.

    if (
      i % 17 === 0 &&
      mgMovement > 0.08
    ) {

      for (var j = 4; j >= 1; j--) {

        fill(
          mgInvert ? 255 : 0,
          opacity *
          mgMovement *
          0.12 *
          (1 - j / 5)
        );

        circle(

          p.x - p.vx * j * 1.4,

          p.y - p.vy * j * 1.4,

          size * (1 + j * 0.15)

        );

      }

    }

    // Main particle.

    fill(
      mgInvert ? 255 : 0,
      mgClamp(opacity, 0, 255)
    );

    circle(p.x, p.y, size);

  }

}

function keyPressed() {
if (key === 's' || key === 'S') {
  saveCanvas('sketch_' + Date.now(), 'png');
}
}