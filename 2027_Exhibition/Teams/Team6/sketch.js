
// Reactive Signs 2026
// MYCELIUM — GROWTH, SIGNALS, TOUCH
//
// A fungal network grows out of a single fruiting body at the top,
// fans out into thick trunks and splits into finer and finer hyphae.
// Light signals travel through the network. The viewer pulls the
// threads towards them and sends ripples through the hyphae they touch.

// ==========================================
// SETTINGS
// ==========================================

var seed = 11;                 // change for a different organism

// STRUCTURE

var trunkCount = 7;            // main trunks leaving the stalk
var fanSpread = 1.0;           // fan angle (radians, each side)
var stalkLength = 0.05;
var rootY = 0.10;              // vertical position of the root point
var trunkLength = 0.55;
var maxDepth = 6;              // branching levels
var maxPoints = 14000;         // performance limit (lower = faster)
var stepLength = 0.0065;
var branchChance = 0.085;      // chance of a side branch per step
var splitMin = 0.35;
var splitMax = 1.05;
var childLengthMin = 0.30;
var childLengthMax = 0.62;
var wander = 0.22;             // how crooked the threads are
var gravity = 0.035;           // how strongly threads hang down
var tuftFrequency = 0.18;      // feather-like dense plumes
var hairCount = 110;           // long thin hanging threads
var hairLength = 0.55;

// LINES

var trunkWidth = 0.0085;
var thinWidth = 0.0008;
var lineOpacity = 170;

// GROWTH

var growDuration = 16;         // seconds until fully grown
var growReact = 2.0;           // viewer movement speeds up growth
var loopGrowth = true;
var holdDuration = 90;         // seconds fully grown before restart

// MOTION

var swayAmount = 0.006;
var swaySpeed = 0.5;

// SIGNALS

var pulseInterval = 5;         // seconds between signals from the root
var pulseSpeed = 0.18;
var pulseWidth = 0.05;
var pulseStrength = 0.9;
var rippleThreshold = 0.08;    // viewer speed needed to make a ripple
var rippleStrength = 1.0;

// VIEWER

var viewerRadius = 0.18;
var viewerPull = 0.22;         // negative = threads move away
var viewerSwirl = 1.2;
var viewerGlow = 0.35;

// NODES / SPORES

var showNodes = true;
var nodeDepth = 3;
var nodeChance = 0.55;
var dotSize = 0.006;
var accentFrequency = 0.12;
var accentSize = 4.5;
var orbitGap = 0.55;
var orbitBreathing = 0.18;

var showMushroom = true;
var mushroomSize = 0.05;

// ANNOTATIONS

var showNumbers = true;
var numberSize = 0.011;

var inverted = true;

// ==========================================
// SYSTEM VARIABLES
// ==========================================

var branches = [];
var nodes = [];
var queue = [];
var waves = [];

var totalPoints = 0;
var maxDist = 1;

var growth = 0;
var holdTimer = 0;
var networkFade = 1;
var front = 0;

var nextPulse = 0;
var nextRipple = 0;
var nearestD = 0;
var nearestDist = 1e9;

var wFront = [];
var wOrigin = [];
var wStr = [];
var waveCount = 0;

var viewerX = 0.5;
var viewerY = 0.5;

var previousX = 0.5;
var previousY = 0.5;

var viewerSpeed = 0;
var trackingReady = false;

// ==========================================
// ORIGINAL POSTER FRAMEWORK
// ==========================================

function setup() {
  createPosterCanvas();
}

function draw() {

  background(inverted ? 0 : 255);

  if (branches.length === 0) {
    buildNetwork();
  }

  var dt = constrain(
    deltaTime / 1000,
    0.001,
    0.05
  );

  var t = millis() / 1000;

  updateTracking(dt);
  updateGrowth(dt);
  updateWaves(t);
  updateNetwork(t);

  drawNetwork();

  if (showNodes) {
    drawNodes(t);
  }

  if (showMushroom) {
    drawMushroom(t);
  }

}

// ==========================================
// BUILD THE NETWORK
// ==========================================

function buildNetwork() {

  randomSeed(seed);
  noiseSeed(seed);

  branches = [];
  nodes = [];
  queue = [];
  totalPoints = 0;

  var rootX = 0.5;

  // Short shared stalk below the fruiting body

  makeBranch({
    x: rootX,
    y: rootY,
    angle: HALF_PI,
    length: stalkLength,
    depth: 0,
    d: 0,
    stalk: true,
    noChildren: true,
    parent: null
  });

  // Main trunks fanning out from the end of the stalk

  for (var i = 0; i < trunkCount; i++) {

    var f = trunkCount === 1 ? 0.5 : i / (trunkCount - 1);

    queue.push({
      x: rootX,
      y: rootY + stalkLength,
      angle: HALF_PI + (f - 0.5) * 2 * fanSpread + random(-0.08, 0.08),
      length: trunkLength * random(0.8, 1.15),
      depth: 0,
      d: stalkLength,
      tuft: false,
      parent: null
    });

  }

  // Breadth-first growth so every level gets finished
  // before the next, finer level begins.

  for (var q = 0; q < queue.length; q++) {

    var job = queue[q];

    if (totalPoints > maxPoints && job.depth > 0) {
      break;
    }

    makeBranch(job);

    if (
      job.parent &&
      job.depth <= nodeDepth &&
      random() < nodeChance
    ) {

      nodes.push({
        b: job.parent,
        i: job.pi,
        depth: job.depth,
        num: floor(random(10, 99)),
        big: random() < accentFrequency,
        label: random() < 0.5,
        phase: random(TWO_PI),
        speed: random(0.6, 1.4),
        dbl: random() < 0.25
      });

    }

  }

  // Long thin hanging threads

  var made = 0;
  var tries = 0;

  while (made < hairCount && tries < hairCount * 10) {

    tries++;

    var pb = branches[floor(random(branches.length))];

    if (pb.hair || pb.stalk || pb.depth < 2) continue;

    var pi = floor(random(pb.bx.length * 0.2, pb.bx.length));

    makeBranch({
      x: pb.bx[pi],
      y: pb.by[pi],
      angle: HALF_PI + random(-0.7, 0.7),
      length: hairLength * random(0.25, 1),
      depth: maxDepth + 1,
      d: pb.bd[pi],
      hair: true,
      parent: null
    });

    made++;

  }

  maxDist = 0.001;

  for (var k = 0; k < branches.length; k++) {

    var br = branches[k];
    maxDist = max(maxDist, br.bd[br.bd.length - 1]);

  }

  growth = 0;
  holdTimer = 0;
  networkFade = 1;
  waves = [];

}

function makeBranch(job) {

  var aspect = width / max(1, height);

  var b = {
    depth: job.depth,
    hair: !!job.hair,
    stalk: !!job.stalk,
    vis: 0,
    sw: 0,
    alpha: 0,
    bx: [], by: [], bd: [],
    px: [], py: [], gl: []
  };

  if (b.hair) {

    b.sw = thinWidth * 0.8;
    b.alpha = lineOpacity * 0.4;

  } else if (b.stalk) {

    b.sw = trunkWidth * 1.6;
    b.alpha = lineOpacity;

  } else {

    b.sw = max(thinWidth, trunkWidth * pow(0.58, job.depth));
    b.alpha = lineOpacity * constrain(1.1 - job.depth * 0.12, 0.4, 1);

  }

  var x = job.x;
  var y = job.y;
  var a = job.angle;
  var d = job.d;

  var step = job.hair ?
    stepLength * 1.6 :
    stepLength * pow(0.92, job.depth);

  var steps = max(3, floor(job.length / step));

  var curve = job.stalk ? 0 : random(-0.012, 0.012);
  var nseed = random(1000);

  var g = job.depth === 0 ? gravity * 0.4 : gravity;
  var wob = job.hair ? wander * 0.6 : wander;

  if (job.stalk) {
    g = 0;
    wob = 0;
  }

  var canSpawn =
    !job.hair &&
    !job.stalk &&
    !job.noChildren &&
    job.depth < maxDepth;

  b.bx.push(x);
  b.by.push(y);
  b.bd.push(d);
  totalPoints++;

  for (var i = 1; i <= steps; i++) {

    a += (noise(nseed, i * 0.08) - 0.5) * wob + curve;

    var diff = atan2(sin(HALF_PI - a), cos(HALF_PI - a));
    a += diff * g;

    x += cos(a) * step / aspect;
    y += sin(a) * step;
    d += step;

    b.bx.push(x);
    b.by.push(y);
    b.bd.push(d);
    totalPoints++;

    if (x < -0.04 || x > 1.04 || y > 1.04 || y < -0.04) {
      break;
    }

    if (canSpawn && totalPoints < maxPoints) {

      var chance =
        branchChance *
        (job.tuft ? 3.2 : 1) *
        (job.depth === 0 ? 0.7 : 1);

      if (random() < chance) {

        var side = job.tuft ?
          (i % 2 === 0 ? 1 : -1) :
          (random() < 0.5 ? -1 : 1);

        var split = job.tuft ?
          random(0.3, 0.6) :
          random(splitMin, splitMax);

        var remain = 1 - i / steps;

        var cl = job.length *
          random(childLengthMin, childLengthMax) *
          (job.tuft ? 0.35 + remain * 0.9 : 0.6 + remain * 0.6);

        var tuft =
          job.depth >= 1 &&
          job.depth <= 3 &&
          random() < tuftFrequency;

        if (tuft) cl *= 1.3;

        if (cl > step * 4) {

          queue.push({
            x: x,
            y: y,
            angle: a + side * split,
            length: cl,
            depth: job.depth + 1,
            d: d,
            tuft: tuft,
            parent: b,
            pi: b.bx.length - 1
          });

        }

      }

    }

  }

  branches.push(b);

  return b;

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
// GROWTH
// ==========================================

function updateGrowth(dt) {

  if (growth < 1) {

    growth += dt / growDuration * (1 + viewerSpeed * growReact);
    growth = min(growth, 1);

  } else if (loopGrowth) {

    holdTimer += dt;

    if (holdTimer > holdDuration) {

      networkFade -= dt / 3;

      if (networkFade <= 0) {

        growth = 0;
        holdTimer = 0;
        networkFade = 1;
        waves = [];

      }

    }

  }

  // Fast start, slow finish at the tips

  front = sin(growth * HALF_PI) * maxDist * 1.02;

}

// ==========================================
// SIGNALS
// ==========================================

function updateWaves(t) {

  // Regular signals from the fruiting body

  if (growth > 0.15 && t >= nextPulse) {

    waves.push({
      birth: t,
      origin: 0,
      strength: pulseStrength,
      life: maxDist * 1.05 / pulseSpeed,
      speed: pulseSpeed
    });

    nextPulse = t + pulseInterval * random(0.7, 1.3);

  }

  // Ripples where the viewer touches the network

  if (
    viewerSpeed > rippleThreshold &&
    t >= nextRipple &&
    nearestDist < min(width, height) * viewerRadius * 1.5
  ) {

    waves.push({
      birth: t,
      origin: nearestD,
      strength: rippleStrength,
      life: 2.4,
      speed: pulseSpeed * 1.6
    });

    nextRipple = t + 0.35;

  }

  for (var k = waves.length - 1; k >= 0; k--) {

    if (t - waves[k].birth > waves[k].life) {
      waves.splice(k, 1);
    }

  }

  waveCount = waves.length;

  for (var j = 0; j < waveCount; j++) {

    var w = waves[j];
    var age = t - w.birth;

    wFront[j] = age * w.speed;
    wOrigin[j] = w.origin;
    wStr[j] = w.strength * (1 - age / w.life);

  }

}

// ==========================================
// NETWORK GEOMETRY, SWAY, VIEWER, LIGHT
// ==========================================

function updateNetwork(t) {

  var base = min(width, height);

  var vx = viewerX * width;
  var vy = viewerY * height;

  var R = max(1, base * viewerRadius);
  var R2 = R * R;

  var sw = swayAmount * base;
  var growing = growth < 1;

  nearestDist = 1e9;
  nearestD = 0;

  for (var m = 0; m < branches.length; m++) {

    var b = branches[m];
    var n = b.bx.length;

    for (var i = 0; i < n; i++) {

      var d = b.bd[i];

      // Roots stay anchored, tips move most.
      // Sway depends only on position and distance,
      // so children stay attached to their parents.

      var k = d / maxDist;
      var w = k * (0.35 + 0.65 * k);

      var x = b.bx[i] * width;
      var y = b.by[i] * height;

      x += sin(t * swaySpeed + d * 11 + b.bx[i] * 5) * sw * w;
      y += cos(t * swaySpeed * 0.83 + d * 8 + b.by[i] * 5) * sw * 0.55 * w;

      var dx = vx - x;
      var dy = vy - y;
      var q = dx * dx + dy * dy;

      var g = 0;

      if (q < R2 * 9) {

        var dd = sqrt(q);
        var u = dd / R;

        var f = u * exp(0.5 - 0.5 * u * u);
        var mag = f * R * viewerPull * w;

        if (dd > 0.001) {

          var nx = dx / dd;
          var ny = dy / dd;

          x += nx * mag;
          y += ny * mag;

          x += -ny * mag * viewerSwirl * viewerSpeed;
          y += nx * mag * viewerSwirl * viewerSpeed;

        }

        g += exp(-u * u) * (viewerGlow + viewerSpeed);

        if (dd < nearestDist && d <= front) {
          nearestDist = dd;
          nearestD = d;
        }

      }

      // Travelling signals

      for (var c = 0; c < waveCount; c++) {

        var e = (abs(d - wOrigin[c]) - wFront[c]) / pulseWidth;

        if (e > -3 && e < 3) {
          g += exp(-e * e) * wStr[c];
        }

      }

      // Glowing growth tips

      if (growing) {

        var te = (front - d) / 0.03;

        if (te > 0 && te < 3) {
          g += exp(-te * te) * 0.9;
        }

      }

      b.px[i] = x;
      b.py[i] = y;
      b.gl[i] = g;

    }

  }

}

// ==========================================
// DRAW HYPHAE
// ==========================================

function visibleCount(b) {

  var lo = 0;
  var hi = b.bd.length;

  while (lo < hi) {

    var mid = (lo + hi) >> 1;

    if (b.bd[mid] <= front) {
      lo = mid + 1;
    } else {
      hi = mid;
    }

  }

  return lo;

}

function drawNetwork() {

  var ink = inverted ? 255 : 0;
  var base = min(width, height);

  noFill();
  strokeCap(ROUND);
  strokeJoin(ROUND);

  // Structure

  for (var m = 0; m < branches.length; m++) {

    var b = branches[m];

    b.vis = visibleCount(b);

    if (b.vis < 2) continue;

    stroke(ink, b.alpha * networkFade);
    strokeWeight(max(0.4, b.sw * base));

    beginShape();

    for (var i = 0; i < b.vis; i++) {
      vertex(b.px[i], b.py[i]);
    }

    endShape();

  }

  // Light travelling through the threads

  for (var s = 0; s < branches.length; s++) {

    var br = branches[s];

    if (br.vis < 2) continue;

    for (var j = 1; j < br.vis; j++) {

      var g = max(br.gl[j], br.gl[j - 1]);

      if (g < 0.05) continue;

      g = min(g, 1);

      stroke(ink, 255 * g * networkFade);

      strokeWeight(
        max(0.5, br.sw * base * (1 + g * 0.9) + base * 0.0004)
      );

      line(
        br.px[j - 1], br.py[j - 1],
        br.px[j], br.py[j]
      );

    }

  }

}

// ==========================================
// NODES, SPORES AND ANNOTATIONS
// ==========================================

function drawNodes(t) {

  var ink = inverted ? 255 : 0;
  var base = min(width, height);

  textFont("monospace");
  textSize(max(5, base * numberSize));
  textAlign(CENTER, CENTER);

  for (var n = 0; n < nodes.length; n++) {

    var nd = nodes[n];
    var b = nd.b;

    if (nd.i >= b.vis) continue;

    var d = b.bd[nd.i];
    var appear = constrain((front - d) / 0.05, 0, 1);

    if (appear <= 0) continue;

    var g = constrain(b.gl[nd.i], 0, 1.5);

    var x = b.px[nd.i];
    var y = b.py[nd.i];

    var pulse = sin(t * nd.speed + nd.phase);

    var diam = base * dotSize * appear * (1 + g * 1.2);

    if (nd.big) {
      diam *= accentSize * (0.75 + 0.25 * pulse);
    }

    diam = max(1, diam);

    noStroke();
    fill(ink, constrain(150 + g * 105, 0, 255) * networkFade);
    ellipse(x, y, diam, diam);

    if (nd.big) {

      var amount = constrain(0.45 + g, 0, 1);

      var ringD =
        diam * (1 + orbitGap + pulse * orbitBreathing) +
        base * 0.004;

      noFill();
      stroke(ink, 255 * amount * networkFade);
      strokeWeight(max(0.5, base * 0.0018));
      ellipse(x, y, ringD, ringD);

      if (nd.dbl) {

        var outerD = ringD * (1.35 + sin(t * nd.speed * 0.65 + nd.phase + PI) * 0.12);

        stroke(ink, 120 * amount * networkFade);
        strokeWeight(max(0.4, base * 0.0011));
        ellipse(x, y, outerD, outerD);

      }

    } else if (
      showNumbers &&
      nd.label &&
      g < 0.3 &&
      appear > 0.99
    ) {

      noStroke();
      fill(ink, 135 * networkFade);

      text(
        nd.num,
        x + sin(nd.phase * 3) * base * 0.03,
        y + cos(nd.phase * 2) * base * 0.015
      );

    }

  }

}

// ==========================================
// FRUITING BODY
// ==========================================

function drawMushroom(t) {

  var ink = inverted ? 255 : 0;
  var base = min(width, height);

  var s = base * mushroomSize;

  var rx = width * 0.5;
  var ry = height * rootY;

  var breathe = 1 + sin(t * 0.8) * 0.03;

  noStroke();
  fill(ink, 255 * networkFade);

  // stem

  beginShape();
  vertex(rx - s * 0.07, ry - s * 0.45);
  vertex(rx + s * 0.07, ry - s * 0.45);
  vertex(rx + s * 0.025, ry + s * 0.05);
  vertex(rx - s * 0.025, ry + s * 0.05);
  endShape(CLOSE);

  // cap

  arc(
    rx, ry - s * 0.45,
    s * breathe, s * 0.7 * breathe,
    PI, TWO_PI,
    CHORD
  );

}
function keyPressed() {
if (key === 's' || key === 'S') {
  saveCanvas('sketch_' + Date.now(), 'png');
}
}
