
// REACTIVE SIGNS 2026
// INTERDEPENDENCE — BACKPROPAGATION
// Geometric Neural Network

var bpNodes = [];
var bpEdges = [];
var bpLayers = [];

var bpTime = 0;
var bpX = 0.5;
var bpY = 0.5;
var bpLastX = 0.5;
var bpLastY = 0.5;
var bpMovement = 0;
var bpLoss = 0;

// ==========================================
// SETTINGS
// ==========================================

var bpLayerSizes = [4, 6, 8, 10, 8, 6, 4];

var bpLearningRate = 0.035;
var bpNodeSize = 0.034;
var bpLineWeight = 0.0012;

var bpShowNumbers = false;
var bpShowSignals = true;
var bpShowArrows = true;
var bpShowLabels = false;

var bpCycleDuration = 6;
var bpInteraction = 0.65;

// ==========================================
// POSTER SETUP
// ==========================================

function setup() {
  createPosterCanvas();
}

function draw() {

  background(0);

  if (width <= 0 || height <= 0) return;

  if (bpNodes.length === 0) {
    bpInitialize();
  }

  bpTime = millis() * 0.001;

  bpTracking();
  bpForward();
  bpBackward();
  bpGeometry();

  bpDrawConnections();

  if (bpShowSignals) {
    bpDrawSignals();
  }

  bpDrawNodes();

  if (bpShowLabels) {
    bpDrawLabels();
  }

}

// ==========================================
// NETWORK STRUCTURE
// ==========================================

function bpInitialize() {

  var layerCount = bpLayerSizes.length;

  for (var l = 0; l < layerCount; l++) {

    var count = bpLayerSizes[l];
    var layer = [];

    var y = 0.10 +
      l / (layerCount - 1) * 0.80;

    var spacing = 0.085;

    for (var j = 0; j < count; j++) {

      var x = 0.5 +
        (j - (count - 1) / 2) * spacing;

      var id = bpNodes.length;

      bpNodes.push({

        id: id,
        layer: l,
        index: j,

        hx: x,
        hy: y,

        x: x * width,
        y: y * height,

        activation: 0.5,
        error: 0,
        bias: 0,

        visual: 0,
        memory: 0,

        incoming: [],
        outgoing: []

      });

      layer.push(id);

    }

    bpLayers.push(layer);

  }

  // Fully connected adjacent layers.

  for (var l = 0; l < layerCount - 1; l++) {

    var current = bpLayers[l];
    var next = bpLayers[l + 1];

    for (var a = 0; a < current.length; a++) {

      for (var b = 0; b < next.length; b++) {

        bpAddEdge(current[a], next[b], l);

      }

    }

  }

}

function bpAddEdge(a, b, layer) {

  var id = bpEdges.length;

  bpEdges.push({

    a: a,
    b: b,
    layer: layer,

    weight: Math.sin(id * 2.399) * 0.65,

    gradient: 0,
    visual: 0,

    phase: (id * 0.137) % 1

  });

  bpNodes[a].outgoing.push(id);
  bpNodes[b].incoming.push(id);

}

// ==========================================
// VIEWER TRACKING
// ==========================================

function bpTracking() {

  var tx = mouseX / width;
  var ty = mouseY / height;

  if (typeof poster !== "undefined") {

    if (poster && poster.posNormal) {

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

  tx = bpClamp(tx, 0, 1);
  ty = bpClamp(ty, 0, 1);

  var dx = tx - bpLastX;
  var dy = ty - bpLastY;

  var speed = Math.sqrt(dx * dx + dy * dy);

  var movement = Math.min(1, speed * 30);

  bpMovement +=
    (movement - bpMovement) * 0.10;

  bpLastX = tx;
  bpLastY = ty;

  bpX += (tx - bpX) * 0.08;
  bpY += (ty - bpY) * 0.08;

}

// ==========================================
// FORWARD PROPAGATION
// ==========================================

function bpForward() {

  var input = bpLayers[0];

  // Viewer position determines input values.

  for (var i = 0; i < input.length; i++) {

    var n = bpNodes[input[i]];

    var dx = n.hx - bpX;

    var influence = Math.exp(
      -dx * dx / 0.025
    );

    n.activation = bpClamp(

      0.08 +
      influence * bpInteraction +
      bpMovement * 0.20 +
      Math.sin(bpTime * 0.8 + i) * 0.08,

      0,
      1

    );

  }

  // Forward pass through the hidden layers.

  for (var l = 1; l < bpLayers.length; l++) {

    var layer = bpLayers[l];

    for (var j = 0; j < layer.length; j++) {

      var n = bpNodes[layer[j]];

      var sum = n.bias;

      for (var k = 0; k < n.incoming.length; k++) {

        var e = bpEdges[n.incoming[k]];

        sum +=
          bpNodes[e.a].activation *
          e.weight;

      }

      n.activation = bpSigmoid(sum);

    }

  }

}

// ==========================================
// BACKPROPAGATION
// ==========================================

function bpBackward() {

  var last = bpLayers.length - 1;
  var output = bpLayers[last];

  bpLoss = 0;

  // Compare output against viewer-driven target.

  for (var i = 0; i < output.length; i++) {

    var n = bpNodes[output[i]];

    var dx = n.hx - bpX;

    var target = bpClamp(

      0.10 +
      Math.exp(-dx * dx / 0.035) * 0.8 +
      (bpY - 0.5) * 0.2,

      0.05,
      0.95

    );

    var difference = target - n.activation;

    n.error =

      difference *
      n.activation *
      (1 - n.activation);

    bpLoss += difference * difference * 0.5;

  }

  bpLoss /= output.length;

  // Propagate errors backwards.

  for (var l = last - 1; l >= 1; l--) {

    var layer = bpLayers[l];

    for (var j = 0; j < layer.length; j++) {

      var n = bpNodes[layer[j]];

      var sum = 0;

      for (var k = 0; k < n.outgoing.length; k++) {

        var e = bpEdges[n.outgoing[k]];

        sum +=
          e.weight *
          bpNodes[e.b].error;

      }

      n.error =

        sum *
        n.activation *
        (1 - n.activation);

    }

  }

  // Update connection weights.

  for (var i = 0; i < bpEdges.length; i++) {

    var e = bpEdges[i];

    var a = bpNodes[e.a];
    var b = bpNodes[e.b];

    e.gradient = a.activation * b.error;

    e.weight +=

      bpLearningRate *
      e.gradient *
      (1 + bpMovement);

    e.weight = bpClamp(e.weight, -2, 2);

  }

  // Update biases.

  for (var i = 0; i < bpNodes.length; i++) {

    var n = bpNodes[i];

    if (n.layer > 0) {

      n.bias += bpLearningRate * n.error;

      n.bias = bpClamp(n.bias, -3, 3);

    }

  }

}

// ==========================================
// GEOMETRIC MOVEMENT
// ==========================================

function bpGeometry() {

  var unit = Math.min(width, height);

  for (var i = 0; i < bpNodes.length; i++) {

    var n = bpNodes[i];

    var dx = n.hx - bpX;
    var dy = n.hy - bpY;

    var influence = Math.exp(
      -(dx * dx + dy * dy) / 0.06
    );

    // The grid expands horizontally.
    // Vertical alignment remains precise.

    var expansion =

      1 +
      Math.sin(bpTime * 0.65) * 0.035 +
      influence * bpMovement * 0.16;

    var targetX =

      width * 0.5 +
      (n.hx - 0.5) * width * expansion;

    var targetY = n.hy * height;

    n.x += (targetX - n.x) * 0.06;
    n.y += (targetY - n.y) * 0.06;

    var energy = bpClamp(

      Math.abs(n.error) * 8 +
      influence * bpMovement * 0.7,

      0,
      1

    );

    n.visual +=
      (energy - n.visual) * 0.08;

    n.memory = Math.max(
      n.memory * 0.985,
      n.visual
    );

  }

}

// ==========================================
// PROPAGATION CYCLE
// ==========================================

function bpCycle() {

  var phase =
    (bpTime % bpCycleDuration) /
    bpCycleDuration;

  var reverse = phase >= 0.5;

  var progress = reverse ?

    (phase - 0.5) * 2 :
    phase * 2;

  return {

    reverse: reverse,

    position: reverse ?
      1 - progress :
      progress

  };

}

function bpWave(position, center, spread) {

  var d = position - center;

  return Math.exp(
    -d * d / (spread * spread)
  );

}

// ==========================================
// CONNECTIONS
// ==========================================

function bpDrawConnections() {

  var unit = Math.min(width, height);
  var cycle = bpCycle();

  var layerCount = bpLayers.length - 1;

  for (var i = 0; i < bpEdges.length; i++) {

    var e = bpEdges[i];

    var a = bpNodes[e.a];
    var b = bpNodes[e.b];

    var position =
      (e.layer + 0.5) / layerCount;

    var wave = bpWave(
      position,
      cycle.position,
      0.13
    );

    var strength = Math.min(
      1,
      Math.abs(e.weight)
    );

    var activity = cycle.reverse ?

      Math.min(1, Math.abs(e.gradient) * 25) :

      a.activation;

    var targetVisual =

      wave *
      (0.25 + activity * 0.75);

    e.visual +=
      (targetVisual - e.visual) * 0.12;

    var brightness =

      25 +
      strength * 65 +
      e.visual * 165;

    stroke(
      255,
      Math.min(255, brightness)
    );

    strokeWeight(

      Math.max(
        0.45,
        unit * bpLineWeight *
        (0.6 + strength + e.visual * 1.4)
      )

    );

    // Backward transmission becomes dashed.

    if (cycle.reverse && e.visual > 0.20) {

      bpDashedLine(
        a.x,
        a.y,
        b.x,
        b.y,
        unit * 0.012
      );

    } else {

      line(a.x, a.y, b.x, b.y);

    }

    // Restrained directional arrowheads.

    if (
      bpShowArrows &&
      i % 11 === 0 &&
      e.visual > 0.35
    ) {

      bpArrow(
        a,
        b,
        cycle.reverse,
        e.visual
      );

    }

    // Optional scientific annotations.

    if (bpShowNumbers && i % 19 === 0) {

      var x = a.x + (b.x - a.x) * 0.43;
      var y = a.y + (b.y - a.y) * 0.43;

      noStroke();

      fill(255, 100 + e.visual * 155);

      textSize(
        Math.max(7, unit * 0.012)
      );

      text(
        e.weight.toFixed(2),
        x + unit * 0.008,
        y
      );

    }

  }

}

// ==========================================
// DASHED CONNECTIONS
// ==========================================

function bpDashedLine(x1, y1, x2, y2, size) {

  var dx = x2 - x1;
  var dy = y2 - y1;

  var distance = Math.sqrt(dx * dx + dy * dy);

  var count = Math.max(
    1,
    Math.ceil(distance / size)
  );

  for (var i = 0; i < count; i += 2) {

    var t1 = i / count;
    var t2 = Math.min(1, (i + 1) / count);

    line(

      x1 + dx * t1,
      y1 + dy * t1,

      x1 + dx * t2,
      y1 + dy * t2

    );

  }

}

// ==========================================
// ARROWHEADS
// ==========================================

function bpArrow(a, b, reverse, intensity) {

  var unit = Math.min(width, height);

  var dx = b.x - a.x;
  var dy = b.y - a.y;

  var d = Math.max(
    1,
    Math.sqrt(dx * dx + dy * dy)
  );

  dx /= d;
  dy /= d;

  if (reverse) {

    dx *= -1;
    dy *= -1;

  }

  var x = (a.x + b.x) * 0.5;
  var y = (a.y + b.y) * 0.5;

  var size = unit * 0.009;

  stroke(255, intensity * 255);

  strokeWeight(
    Math.max(0.7, unit * 0.0015)
  );

  line(

    x,
    y,

    x - dx * size - dy * size * 0.5,
    y - dy * size + dx * size * 0.5

  );

  line(

    x,
    y,

    x - dx * size + dy * size * 0.5,
    y - dy * size - dx * size * 0.5

  );

}

// ==========================================
// SIGNAL TRANSMISSION
// ==========================================

function bpDrawSignals() {

  var unit = Math.min(width, height);
  var cycle = bpCycle();

  var layerCount = bpLayers.length - 1;

  for (var i = 0; i < bpEdges.length; i++) {

    var e = bpEdges[i];

    if (i % 3 !== 0) continue;

    var local =

      cycle.position * layerCount -
      e.layer;

    if (local < 0 || local > 1) continue;

    var a = bpNodes[e.a];
    var b = bpNodes[e.b];

    var x = a.x + (b.x - a.x) * local;
    var y = a.y + (b.y - a.y) * local;

    var size = unit * 0.009;

    if (cycle.reverse) {

      // Hollow feedback particles.

      fill(0);

      stroke(255);

      strokeWeight(
        Math.max(0.8, unit * 0.0015)
      );

    } else {

      // Solid forward particles.

      noStroke();
      fill(255);

    }

    circle(x, y, size);

  }

}

// ==========================================
// NEURONS
// ==========================================

function bpDrawNodes() {

  var unit = Math.min(width, height);
  var cycle = bpCycle();

  for (var i = 0; i < bpNodes.length; i++) {

    var n = bpNodes[i];

    var position =
      n.layer / (bpLayers.length - 1);

    var wave = bpWave(
      position,
      cycle.position,
      0.09
    );

    var diameter = unit * bpNodeSize;

    var activation = cycle.reverse ?

      Math.min(1, Math.abs(n.error) * 12) :

      n.activation;

    var brightness =

      12 +
      activation * 65 +
      wave * 170;

    // All neurons have identical dimensions.

    stroke(
      255,
      145 + wave * 110
    );

    strokeWeight(

      Math.max(
        0.8,
        unit * 0.0018
      )

    );

    if (cycle.reverse) {

      // Hollow nodes during backpropagation.

      fill(0);

    } else {

      fill(
        Math.min(255, brightness)
      );

    }

    circle(
      n.x,
      n.y,
      diameter
    );

    // Small internal indicator during feedback.

    if (cycle.reverse && wave > 0.3) {

      noStroke();

      fill(
        255,
        wave * 255
      );

      circle(
        n.x,
        n.y,
        diameter * 0.24
      );

    }

    // Optional node identifiers.

    if (bpShowNumbers) {

      noStroke();
      fill(255, 180);

      textSize(
        Math.max(7, unit * 0.012)
      );

      text(

        (n.layer + 1) + "." + (n.index + 1),

        n.x + diameter * 0.7,
        n.y - diameter * 0.6

      );

    }

  }

}

// ==========================================
// OPTIONAL TYPOGRAPHY
// ==========================================

function bpDrawLabels() {

  var unit = Math.min(width, height);
  var cycle = bpCycle();

  noStroke();
  fill(255);

  textSize(
    Math.max(8, unit * 0.017)
  );

  text(
    "INPUT",
    width * 0.075,
    height * 0.045
  );

  text(
    "OUTPUT",
    width * 0.075,
    height * 0.965
  );

  textSize(
    Math.max(7, unit * 0.013)
  );

  text(

    cycle.reverse ?
      "02 / BACKPROPAGATION" :
      "01 / FORWARD PROPAGATION",

    width * 0.075,
    height * 0.985

  );

  text(

    "LOSS " + bpLoss.toFixed(5),

    width * 0.70,
    height * 0.045

  );

}

// ==========================================
// UTILITIES
// ==========================================

function bpSigmoid(x) {

  return 1 / (1 + Math.exp(-x));

}

function bpClamp(x, minimum, maximum) {

  return Math.max(
    minimum,
    Math.min(maximum, x)
  );

}

function keyPressed() {
if (key === 's' || key === 'S') {
  saveCanvas('sketch_' + Date.now(), 'png');
}
}
