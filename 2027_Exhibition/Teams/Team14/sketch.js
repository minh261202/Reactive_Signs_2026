
// Reactive Signs 2026
// LIVING STRINGS — ORGANIC INTERDEPENDENCE

// ==========================================
// SETTINGS
// ==========================================

var strandCount = 7;
var particlesPerStrand = 100;

var rotationSpeed = 0.65;
var flowSpeed = 0.24;

var systemWidth = 0.92;
var systemHeight = 0.98;

var dotSize = 0.007;
var twistAmount = 0.85;
var interactionStrength = 2.5;

// PARTICLE CONTRAST

var accentFrequency = 0.10;
var accentSize = 8.5;

// ORGANIC OUTLINES

var showMembranes = true;
var membraneWidth = 0.032;
var membraneOpacity = 220;
var membraneBreathing = 0.35;
var membraneFrequency = 0.45;

// TRAILS

var trailLength = 22;
var trailOpacity = 24;

// ORBITAL PARTICLES

var orbitFrequency = 0.45;
var orbitGap = 0.35;
var orbitBreathing = 0.18;

// CONNECTIONS

var connectionDistance = 0.13;
var connectionOpacity = 150;

// ANNOTATIONS

var showNumbers = true;
var numberSize = 0.013;

var inverted = true;

// ==========================================
// SYSTEM VARIABLES
// ==========================================

var particles = [];
var livingStrands = [];
var membranes = [];

var phase = 0;
var flowPhase = 0;

var viewerX = 0.5;
var viewerY = 0.5;

var previousX = 0.5;
var previousY = 0.5;

var viewerSpeed = 0;
var trackingReady = false;

var currentTwist = 0.85;
var currentTilt = 0;
var currentRotation = 0;

// ==========================================
// ORIGINAL POSTER FRAMEWORK
// ==========================================

function setup() {
  createPosterCanvas();
}

function draw() {

  background(inverted ? 0 : 255);

  if (particles.length === 0) {
    buildParticles();
  }

  var dt = constrain(
    deltaTime / 1000,
    0.001,
    0.05
  );

  var t = millis() / 1000;

  updateTracking(dt);
  updateMotion(dt);
  updateParticles(dt, t);

  drawTrails();
  drawConnections();

  if (showMembranes) {
    drawOrganicMembranes(dt, t);
  }

  drawParticles(t);

  if (showNumbers) {
    drawNumbers();
  }

}

// ==========================================
// CREATE PARTICLES
// ==========================================

function buildParticles() {

  for (var s = 0; s < strandCount; s++) {

    var strand = [];

    for (var i = 0; i < particlesPerStrand; i++) {

      var p = {

        strand: s,
        position: i / particlesPerStrand,
        phase: s / strandCount * PI,

        number: floor(random(10, 99)),
        size: random(0.85, 1.15),

        accent: 0,
        accentPhase: random(TWO_PI),
        accentSpeed: random(0.3, 0.8),

        orbitSeed: random(),
        orbitPhase: random(TWO_PI),
        orbitSpeed: random(0.6, 1.4),
        orbitAmount: 0,
        doubleOrbit: random() < 0.22,

        x: 0,
        y: 0,
        z: 0,

        vertical: 0,
        diameter: 0,

        history: [],
        trailClock: 0

      };

      particles.push(p);
      strand.push(p);

    }

    livingStrands.push(strand);

    // Each string contains a few potential
    // organic growth zones.

    for (var m = 0; m < 3; m++) {

      membranes.push({

        strand: s,
        center: random(1),
        length: floor(random(7, 17)),
        seed: random(1000),
        speed: random(0.2, 0.55),
        strength: 0,
        width: random(0.65, 1.5)

      });

    }

  }

}

// ==========================================
// EXHIBITION TRACKING
// ==========================================

function updateTracking(dt) {

  var tx = mouseX / max(1, width);
  var ty = mouseY / max(1, height);

  if (typeof poster !== "undefined") {

    if (poster.posNormal) {

      if (Number.isFinite(poster.posNormal.x)) {
        tx = poster.posNormal.x;
      }

      if (Number.isFinite(poster.posNormal.y)) {
        ty = poster.posNormal.y;
      }

    }

  }

  if (!Number.isFinite(tx)) tx = 0.5;
  if (!Number.isFinite(ty)) ty = 0.5;

  tx = constrain(tx, 0, 1);
  ty = constrain(ty, 0, 1);

  if (!trackingReady) {

    previousX = tx;
    previousY = ty;

    viewerX = tx;
    viewerY = ty;

    trackingReady = true;

  }

  var speed = dist(
    tx, ty,
    previousX, previousY
  ) / max(0.001, dt);

  viewerSpeed = lerp(
    viewerSpeed,
    constrain(speed * 0.4, 0, 1),
    1 - exp(-8 * dt)
  );

  previousX = tx;
  previousY = ty;

  viewerX = lerp(
    viewerX, tx,
    1 - exp(-9 * dt)
  );

  viewerY = lerp(
    viewerY, ty,
    1 - exp(-9 * dt)
  );

}

// ==========================================
// ORIGINAL THREE-DIMENSIONAL MOTION
// ==========================================

function updateMotion(dt) {

  phase += dt * rotationSpeed *
    (1 + viewerSpeed * 2.5);

  flowPhase += dt * flowSpeed *
    (1 + viewerSpeed * 3);

  var targetRotation =
    (viewerX - 0.5) *
    PI * interactionStrength;

  currentRotation = lerp(
    currentRotation,
    targetRotation,
    1 - exp(-4 * dt)
  );

  var targetTwist =
    twistAmount +
    (viewerY - 0.5) * 1.8 +
    viewerSpeed * 0.8;

  currentTwist = lerp(
    currentTwist,
    targetTwist,
    1 - exp(-3 * dt)
  );

  var targetTilt =
    sin(phase) * 0.25 +
    (viewerX - 0.5) * 0.20;

  currentTilt = lerp(
    currentTilt,
    targetTilt,
    1 - exp(-5 * dt)
  );

}

// ==========================================
// PARTICLE GEOMETRY
// ==========================================

function updateParticles(dt, t) {

  var base = min(width, height);

  for (var i = 0; i < particles.length; i++) {

    var p = particles[i];

    var u =
      p.position * TWO_PI + flowPhase;

    var y = cos(u);
    var loopRadius = sin(u);

    var strandOffset =
      p.strand - (strandCount - 1) / 2;

    strandOffset /= max(1, strandCount - 1);

    var angle =
      phase +
      currentRotation +
      y * currentTwist +
      p.phase * 0.18;

    var x3D =
      strandOffset * 0.72 +
      loopRadius * 0.25;

    var z3D =
      sin(p.phase) * 0.16 +
      loopRadius * 0.08;

    var rotatedX =
      x3D * cos(angle) -
      z3D * sin(angle);

    var rotatedZ =
      x3D * sin(angle) +
      z3D * cos(angle);

    rotatedX += y * currentTilt;

    var perspective =
      1 / (1 + rotatedZ * 0.16);

    p.x =
      width / 2 +
      rotatedX * width *
      systemWidth * perspective;

    p.y =
      height / 2 +
      y * height *
      systemHeight / 2;

    p.z = rotatedZ;
    p.vertical = y;

    // OCCASIONAL LARGE PARTICLES

    var activation = noise(
      p.position * 9,
      p.strand * 0.65,
      t * 0.22
    );

    var threshold =
      0.80 - accentFrequency * 0.8;

    var naturalAccent = constrain(
      (activation - threshold) / 0.16,
      0, 1
    );

    naturalAccent *=
      0.5 + 0.5 * sin(
        t * p.accentSpeed +
        p.accentPhase
      );

    // LOCAL VIEWER INFLUENCE

    var dx = p.x - viewerX * width;
    var dy = p.y - viewerY * height;

    var radius = max(1, base * 0.20);

    var influence = exp(
      -(dx * dx + dy * dy) /
      (radius * radius)
    );

    var selective = noise(
      p.position * 35,
      p.strand * 2,
      20
    );

    var mouseAccent =
      influence *
      viewerSpeed *
      constrain(
        (selective - 0.55) * 4,
        0, 1
      );

    p.accent = lerp(
      p.accent,
      max(naturalAccent, mouseAccent),
      1 - exp(-4 * dt)
    );

    // DEPTH

    var depth = constrain(
      map(p.z, -0.6, 0.6, 1.35, 0.65),
      0.6, 1.4
    );

    p.diameter =
      base *
      dotSize *
      p.size *
      depth *
      (1 + p.accent * accentSize);

    // ORBITAL PARTICLES

    var targetOrbit = 0;

    if (p.orbitSeed < orbitFrequency) {

      var orbitPulse =
        0.5 + 0.5 * sin(
          t * p.orbitSpeed +
          p.orbitPhase
        );

      targetOrbit = constrain(
        (p.accent - 0.08) * 4,
        0, 1
      ) * (0.55 + orbitPulse * 0.45);

    }

    p.orbitAmount = lerp(
      p.orbitAmount,
      targetOrbit,
      1 - exp(-3 * dt)
    );

    // MOTION HISTORY

    p.trailClock += dt;

    if (p.trailClock >= 1 / 60) {

      p.trailClock %= 1 / 60;

      if (p.accent > 0.10) {

        p.history.push({

          x: p.x / max(1, width),
          y: p.y / max(1, height),

          size: p.diameter / max(1, base),

          strength: p.accent

        });

        if (p.history.length > trailLength) {
          p.history.shift();
        }

      } else if (p.history.length > 0) {

        p.history.shift();

      }

    }

  }

}

// ==========================================
// NEW ORGANIC GROWTH SYSTEM
// ==========================================

function drawOrganicMembranes(dt, t) {

  var base = min(width, height);
  var ink = inverted ? 255 : 0;

  for (var m = 0; m < membranes.length; m++) {

    var membrane = membranes[m];

    var strand = livingStrands[membrane.strand];

    var count = strand.length;

    // The membrane slowly travels along
    // its original particle string.

    var center =
      membrane.center +
      sin(t * 0.12 + membrane.seed) * 0.12;

    center = ((center % 1) + 1) % 1;

    var centerIndex = floor(center * count);

    var middle = strand[centerIndex];

    // Growth and disappearance happen
    // gradually and independently.

    var life =
      0.5 + 0.5 * sin(
        t * membrane.speed + membrane.seed
      );

    var threshold = 1 - membraneFrequency;

    var target = constrain(
      (life - threshold) /
      max(0.01, membraneFrequency),
      0, 1
    );

    target = pow(target, 2);

    // The viewer can stimulate growth.

    var d = dist(
      middle.x, middle.y,
      viewerX * width,
      viewerY * height
    );

    var influence = exp(
      -pow(d / max(1, base * 0.25), 2)
    );

    target = constrain(
      target + influence * viewerSpeed * 0.5,
      0, 1
    );

    membrane.strength = lerp(
      membrane.strength,
      target,
      1 - exp(-2 * dt)
    );

    if (membrane.strength < 0.04) {
      continue;
    }

    var left = [];
    var right = [];

    var samples = membrane.length;

    for (var j = 0; j <= samples; j++) {

      var index =
        centerIndex -
        floor(samples / 2) + j;

      index = ((index % count) + count) % count;

      var p = strand[index];

      var before = strand[
        (index - 1 + count) % count
      ];

      var after = strand[
        (index + 1) % count
      ];

      var dx = after.x - before.x;
      var dy = after.y - before.y;

      var tangentLength =
        sqrt(dx * dx + dy * dy);

      if (tangentLength < 0.001) {

        dx = 0;
        dy = 1;
        tangentLength = 1;

      }

      var nx = -dy / tangentLength;
      var ny = dx / tangentLength;

      var progress = j / samples;

      // Tapered ends create the impression
      // of tissue merging into the string.

      var taper = pow(
        max(0, sin(progress * PI)),
        0.65
      );

      // Alternating swollen areas
      // and narrow organic necks.

      var lobes =
        0.60 +
        0.40 * sin(
          progress * TWO_PI * 2 +
          membrane.seed +
          t * 0.45
        );

      var breath =
        1 + sin(
          t * 1.2 +
          progress * 7 +
          membrane.seed
        ) * membraneBreathing;

      var irregularity =
        0.6 + noise(
          progress * 5,
          membrane.seed,
          t * 0.25
        ) * 0.8;

      var r =
        base *
        membraneWidth *
        membrane.width *
        taper *
        breath *
        irregularity *
        lobes *
        membrane.strength *
        (1 + influence * viewerSpeed);

      // Larger particles locally swell
      // the surrounding organic skin.

      r += p.diameter *
        0.35 *
        taper *
        membrane.strength;

      var asymmetry = noise(
        progress * 4,
        membrane.seed + 20,
        t * 0.3
      );

      var leftRadius =
        r * (0.7 + asymmetry * 0.6);

      var rightRadius =
        r * (1.3 - asymmetry * 0.6);

      left.push({

        x: p.x + nx * leftRadius,
        y: p.y + ny * leftRadius

      });

      right.push({

        x: p.x - nx * rightRadius,
        y: p.y - ny * rightRadius

      });

    }

    var outline = left.concat(right.reverse());

    // Smooth the contour without changing
    // the underlying particle geometry.

    outline = smoothOrganicOutline(outline);
    outline = smoothOrganicOutline(outline);

    fill(ink, membrane.strength * 7);

    stroke(
      ink,
      membraneOpacity * membrane.strength
    );

    strokeWeight(
      max(0.6, base * 0.002)
    );

    beginShape();

    for (var k = 0; k < outline.length; k++) {

      vertex(outline[k].x, outline[k].y);

    }

    endShape(CLOSE);

  }

}

// ==========================================
// ORGANIC CONTOUR SMOOTHING
// ==========================================

function smoothOrganicOutline(points) {

  var result = [];

  for (var i = 0; i < points.length; i++) {

    var a = points[i];

    var b = points[
      (i + 1) % points.length
    ];

    result.push({

      x: a.x * 0.75 + b.x * 0.25,
      y: a.y * 0.75 + b.y * 0.25

    });

    result.push({

      x: a.x * 0.25 + b.x * 0.75,
      y: a.y * 0.25 + b.y * 0.75

    });

  }

  return result;

}

// ==========================================
// SOFT MOTION TRAILS
// ==========================================

function drawTrails() {

  var ink = inverted ? 255 : 0;
  var base = min(width, height);

  noStroke();

  for (var i = 0; i < particles.length; i++) {

    var p = particles[i];

    for (var j = 0; j < p.history.length; j++) {

      var h = p.history[j];

      var age =
        (j + 1) / p.history.length;

      var alpha =
        pow(age, 2) *
        trailOpacity *
        h.strength *
        p.accent;

      var d =
        h.size * base *
        (1.1 + (1 - age) * 0.6);

      fill(ink, alpha);

      ellipse(
        h.x * width,
        h.y * height,
        d, d
      );

    }

  }

}

// ==========================================
// TEMPORARY CONNECTIONS
// ==========================================

function drawConnections() {

  var ink = inverted ? 255 : 0;
  var base = min(width, height);

  var maxDistance =
    base * connectionDistance;

  var active = [];

  for (var i = 0; i < particles.length; i++) {

    if (particles[i].accent > 0.25) {
      active.push(particles[i]);
    }

  }

  for (var a = 0; a < active.length; a++) {

    var p1 = active[a];

    for (var b = a + 1; b < active.length; b++) {

      var p2 = active[b];

      var d = dist(
        p1.x, p1.y,
        p2.x, p2.y
      );

      if (d < maxDistance) {

        var proximity = 1 - d / maxDistance;

        var strength =
          min(p1.accent, p2.accent);

        stroke(
          ink,
          proximity *
          strength *
          connectionOpacity
        );

        strokeWeight(
          max(0.5, base * 0.0015)
        );

        line(
          p1.x, p1.y,
          p2.x, p2.y
        );

      }

    }

  }

}

// ==========================================
// PARTICLES AND CONCENTRIC RINGS
// ==========================================

function drawParticles(t) {

  var ink = inverted ? 255 : 0;
  var base = min(width, height);

  var ordered = particles.slice();

  ordered.sort(function(a, b) {
    return a.diameter - b.diameter;
  });

  for (var i = 0; i < ordered.length; i++) {

    var p = ordered[i];

    var d = max(1, p.diameter);

    noStroke();

    fill(
      ink,
      lerp(
        160, 255,
        constrain(p.accent * 3, 0, 1)
      )
    );

    ellipse(p.x, p.y, d, d);

    if (p.orbitAmount > 0.025) {

      var breathing = sin(
        t * p.orbitSpeed +
        p.orbitPhase
      ) * orbitBreathing;

      var ringDiameter =
        d * (1 + orbitGap + breathing) +
        base * 0.004;

      ringDiameter = max(
        d + base * 0.004,
        ringDiameter
      );

      noFill();

      stroke(
        ink,
        255 * p.orbitAmount
      );

      strokeWeight(
        max(0.5, base * 0.0018)
      );

      ellipse(
        p.x, p.y,
        ringDiameter,
        ringDiameter
      );

      if (p.doubleOrbit) {

        var outerPulse = sin(
          t * p.orbitSpeed * 0.65 +
          p.orbitPhase + PI
        ) * 0.12;

        var outerDiameter =
          ringDiameter * (1.35 + outerPulse);

        stroke(
          ink,
          120 * p.orbitAmount
        );

        strokeWeight(
          max(0.4, base * 0.0011)
        );

        ellipse(
          p.x, p.y,
          outerDiameter,
          outerDiameter
        );

      }

    }

    // MICROSCOPIC OUTLINED PARTICLES

    if (
      p.accent < 0.10 &&
      p.orbitSeed < 0.08
    ) {

      noFill();

      stroke(ink, 100);

      strokeWeight(
        max(0.4, base * 0.0008)
      );

      ellipse(
        p.x, p.y,
        d * 1.9,
        d * 1.9
      );

    }

  }

}

// ==========================================
// SCIENTIFIC ANNOTATIONS
// ==========================================

function drawNumbers() {

  var ink = inverted ? 255 : 0;
  var base = min(width, height);

  noStroke();

  fill(ink, 135);

  textFont("monospace");

  textSize(
    max(5, base * numberSize)
  );

  textAlign(CENTER, CENTER);

  for (var i = 0; i < particles.length; i++) {

    var p = particles[i];

    if (p.accent > 0.15) continue;
    if (p.orbitAmount > 0.10) continue;
    if (abs(p.vertical) > 0.70) continue;

    if (
      round(
        p.position * particlesPerStrand
      ) % 7 !== 0
    ) continue;

    var offsetX =
      sin(p.position * 35 + p.strand) *
      base * 0.045;

    var offsetY =
      cos(p.position * 24 + p.strand) *
      base * 0.018;

    text(
      p.number,
      p.x + offsetX,
      p.y + offsetY
    );

  }

}

function keyPressed() {
if (key === 's' || key === 'S') {
  saveCanvas('sketch_' + Date.now(), 'png');
}
}