
// REACTIVE SIGNS 2026
// INTERDEPENDENCE — BACKPROPAGATION
// MORPHING NETWORK

var bpNodes = [];
var bpEdges = [];
var bpLayers = [];

var bpTime = 0;

var bpX = 0.5;
var bpLastX = 0.5;
var bpMovement = 0;
var bpDirection = 1;

var bpMorph = 0;
var bpTargetMorph = 0;

// ==========================================
// SETTINGS
// ==========================================

var bpLayerCount = 7;
var bpNodesPerLayer = 8;

var bpNodeSize = 0.021;
var bpLineWeight = 0.001;

var bpMorphSpeed = 0.055;
var bpLayerDelay = 0.12;

var bpPulseSpeed = 0.22;
var bpPulseWidth = 0.12;

var bpBaseOpacity = 75;
var bpMotionIntensity = 0.16;

var bpShowSignals = true;
var bpShowNumbers = false;

// ==========================================
// GROUND SHAPES
// ==========================================

// Each number describes the width
// of one layer of the network.

var bpShapes = [

  // 01 — EXPANSION

  {
    widths: [
      0.18, 0.36, 0.60, 0.84,
      0.60, 0.36, 0.18
    ],

    offsets: [
      0, 0, 0, 0, 0, 0, 0
    ]
  },

  // 02 — COMPRESSION

  {
    widths: [
      0.84, 0.60, 0.36, 0.12,
      0.36, 0.60, 0.84
    ],

    offsets: [
      0, 0, 0, 0, 0, 0, 0
    ]
  },

  // 03 — FUNNEL

  {
    widths: [
      0.84, 0.72, 0.60, 0.48,
      0.36, 0.24, 0.12
    ],

    offsets: [
      0, 0, 0, 0, 0, 0, 0
    ]
  },

  // 04 — COLUMN

  {
    widths: [
      0.52, 0.52, 0.52, 0.52,
      0.52, 0.52, 0.52
    ],

    offsets: [
      0, 0, 0, 0, 0, 0, 0
    ]
  },

  // 05 — DOUBLE WAVE

  {
    widths: [
      0.24, 0.76, 0.76, 0.24,
      0.76, 0.76, 0.24
    ],

    offsets: [
      0, 0, 0, 0, 0, 0, 0
    ]
  },

  // 06 — DIAGONAL

  {
    widths: [
      0.32, 0.32, 0.32, 0.32,
      0.32, 0.32, 0.32
    ],

    offsets: [
      -0.25, -0.17, -0.08, 0,
      0.08, 0.17, 0.25
    ]
  }

];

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
  bpUpdateMorph();
  bpUpdateGeometry();

  var pulse = bpPropagation();

  bpDrawConnections(pulse);

  if (bpShowSignals) {

    bpDrawSignals(pulse);

  }

  bpDrawNodes(pulse);

}

// ==========================================
// NETWORK INITIALIZATION
// ==========================================

function bpInitialize() {

  for (var l = 0; l < bpLayerCount; l++) {

    var layer = [];

    var y = 0.10 +
      l / (bpLayerCount - 1) * 0.80;

    for (var j = 0; j < bpNodesPerLayer; j++) {

      var u = j / (bpNodesPerLayer - 1);

      var x = 0.5 +
        (u - 0.5) * bpShapes[0].widths[l];

      var id = bpNodes.length;

      bpNodes.push({

        id: id,

        layer: l,
        index: j,

        u: u,
        v: l / (bpLayerCount - 1),

        x: x * width,
        y: y * height,

        morph: 0,

        energy: 0,

        phase: id * 1.618

      });

      layer.push(id);

    }

    bpLayers.push(layer);

  }

  // Reduced connection structure.
  // Not every neuron connects to every neuron.

  for (var l = 0; l < bpLayerCount - 1; l++) {

    for (var a = 0; a < bpNodesPerLayer; a++) {

      for (var b = 0; b < bpNodesPerLayer; b++) {

        var distance = Math.abs(a - b);

        var mirrored =
          a + b === bpNodesPerLayer - 1;

        if (distance <= 2 || mirrored) {

          bpEdges.push({

            a: bpLayers[l][a],
            b: bpLayers[l + 1][b],

            layer: l,

            strength: 0.35 +
              0.65 / (1 + distance),

            phase: (a * 0.17 + b * 0.13) % 1

          });

        }

      }

    }

  }

}

// ==========================================
// VIEWER TRACKING
// ==========================================

function bpTracking() {

  var tx = 0.5;

  if (typeof mouseX !== "undefined") {

    tx = mouseX / width;

  }

  if (typeof poster !== "undefined") {

    if (poster && poster.posNormal) {

      if (Number.isFinite(poster.posNormal.x)) {

        tx = poster.posNormal.x;

      }

    }

  }

  if (!Number.isFinite(tx)) tx = 0.5;

  tx = bpClamp(tx, 0, 1);

  var dx = tx - bpLastX;

  if (Math.abs(dx) > 0.0005) {

    bpDirection = dx > 0 ? 1 : -1;

  }

  var speed = Math.min(

    1,
    Math.abs(dx) * 40

  );

  bpMovement +=

    (speed - bpMovement) * 0.09;

  bpLastX = tx;

  bpX += (tx - bpX) * 0.12;

  // Horizontal movement controls the shape.

  bpTargetMorph = bpX * (bpShapes.length - 1);

}

// ==========================================
// MORPHING SYSTEM
// ==========================================

function bpUpdateMorph() {

  bpMorph +=

    (bpTargetMorph - bpMorph) * bpMorphSpeed;

  for (var i = 0; i < bpNodes.length; i++) {

    var n = bpNodes[i];

    // Different layers react at different speeds.
    // This creates a travelling deformation.

    var delay = bpDirection > 0 ?

      n.v :
      1 - n.v;

    var response =

      bpMorphSpeed /
      (1 + delay * bpLayerDelay * 12);

    n.morph +=

      (bpMorph - n.morph) * response;

  }

}

// ==========================================
// SHAPE INTERPOLATION
// ==========================================

function bpGetShape(morph, layer) {

  morph = bpClamp(

    morph,
    0,
    bpShapes.length - 1

  );

  var first = Math.floor(morph);

  var second = Math.min(

    first + 1,
    bpShapes.length - 1

  );

  var t = morph - first;

  // Smooth interpolation between ground shapes.

  t = t * t * (3 - 2 * t);

  var a = bpShapes[first];
  var b = bpShapes[second];

  return {

    width: bpMix(

      a.widths[layer],
      b.widths[layer],
      t

    ),

    offset: bpMix(

      a.offsets[layer],
      b.offsets[layer],
      t

    )

  };

}

// ==========================================
// GEOMETRY AND MOVEMENT
// ==========================================

function bpUpdateGeometry() {

  var unit = Math.min(width, height);

  for (var i = 0; i < bpNodes.length; i++) {

    var n = bpNodes[i];

    var shape = bpGetShape(

      n.morph,
      n.layer

    );

    var center = 0.5 + shape.offset;

    var x = center +
      (n.u - 0.5) * shape.width;

    var y = 0.10 + n.v * 0.80;

    // Travelling shear during transformation.

    var deformation =

      Math.sin(
        n.v * Math.PI * 2 -
        bpTime * 3
      ) *

      bpMovement *
      bpMotionIntensity *
      0.22 *
      bpDirection;

    x += deformation;

    // Small expansion and contraction.
    // Only visible while the viewer moves.

    var expansion =

      Math.sin(
        n.v * Math.PI -
        bpTime * 2
      ) *

      bpMovement *
      bpMotionIntensity;

    x +=

      (n.u - 0.5) *
      shape.width *
      expansion;

    var targetX = x * width;
    var targetY = y * height;

    n.x += (targetX - n.x) * 0.14;
    n.y += (targetY - n.y) * 0.14;

    var margin = unit * 0.025;

    n.x = bpClamp(

      n.x,
      margin,
      width - margin

    );

    // Energy records the amount of deformation.

    var energy = Math.min(

      1,
      Math.abs(bpTargetMorph - n.morph) * 0.6

    );

    n.energy +=

      (energy - n.energy) * 0.08;

  }

}

// ==========================================
// FORWARD / BACKWARD PROPAGATION
// ==========================================

function bpPropagation() {

  // One continuous signal travels down
  // and then back up through the network.

  var phase =

    (bpTime * bpPulseSpeed) % 2;

  var reverse = phase > 1;

  var position = reverse ?

    2 - phase :
    phase;

  return {

    position: position,
    reverse: reverse

  };

}

function bpWave(position, center, spread) {

  var d = position - center;

  return Math.exp(

    -d * d / (spread * spread)

  );

}

// ==========================================
// GRAPHICAL CONNECTIONS
// ==========================================

function bpDrawConnections(pulse) {

  var unit = Math.min(width, height);

  for (var i = 0; i < bpEdges.length; i++) {

    var e = bpEdges[i];

    var a = bpNodes[e.a];
    var b = bpNodes[e.b];

    var position =

      (e.layer + 0.5) /
      (bpLayerCount - 1);

    var wave = bpWave(

      position,
      pulse.position,
      bpPulseWidth

    );

    var energy =

      (a.energy + b.energy) * 0.5;

    // Static lines are quiet.
    // The active layer becomes dominant.

    var brightness =

      bpBaseOpacity * e.strength +
      wave * 145 +
      energy * 30;

    stroke(

      255,
      Math.min(255, brightness)

    );

    strokeWeight(

      Math.max(

        0.45,

        unit * bpLineWeight *
        (1 + wave * 1.2)

      )

    );

    // Straight geometry only.

    line(

      a.x,
      a.y,
      b.x,
      b.y

    );

  }

}

// ==========================================
// PROPAGATION SIGNALS
// ==========================================

function bpDrawSignals(pulse) {

  var unit = Math.min(width, height);

  for (var i = 0; i < bpEdges.length; i++) {

    var e = bpEdges[i];

    // Keep the signal system reduced.

    if (i % 4 !== 0) continue;

    var local =

      pulse.position *
      (bpLayerCount - 1) -
      e.layer;

    if (local < 0 || local > 1) continue;

    var a = bpNodes[e.a];
    var b = bpNodes[e.b];

    var x = bpMix(a.x, b.x, local);
    var y = bpMix(a.y, b.y, local);

    var size = unit * 0.008;

    if (pulse.reverse) {

      // Backward signal:
      // a small negative circle.

      fill(0);
      stroke(255);

      strokeWeight(

        Math.max(0.7, unit * 0.0012)

      );

    } else {

      // Forward signal:
      // a small positive circle.

      noStroke();
      fill(255);

    }

    circle(x, y, size);

  }

}

// ==========================================
// REDUCED GRAPHICAL NODES
// ==========================================

function bpDrawNodes(pulse) {

  var unit = Math.min(width, height);

  for (var i = 0; i < bpNodes.length; i++) {

    var n = bpNodes[i];

    var wave = bpWave(

      n.v,
      pulse.position,
      0.075

    );

    // Uniform circle dimensions.

    var diameter = unit * bpNodeSize;

    // Prevent circles from overlapping
    // in compressed ground shapes.

    var shape = bpGetShape(

      n.morph,
      n.layer

    );

    var spacing =

      shape.width * width /
      (bpNodesPerLayer - 1);

    diameter = Math.min(

      diameter,
      spacing * 0.72

    );

    stroke(

      255,
      185 + wave * 70

    );

    strokeWeight(

      Math.max(0.65, unit * 0.0015)

    );

    if (!pulse.reverse && wave > 0.45) {

      // Forward propagation fills the nodes.

      fill(255);

    } else {

      fill(0);

    }

    circle(

      n.x,
      n.y,
      diameter

    );

    // Backpropagation inverts the graphic.

    if (pulse.reverse && wave > 0.45) {

      noStroke();

      fill(255, wave * 255);

      circle(

        n.x,
        n.y,
        diameter * 0.35

      );

    }

    if (bpShowNumbers) {

      noStroke();
      fill(255, 150);

      textSize(

        Math.max(7, unit * 0.012)

      );

      text(

        n.id,

        n.x + diameter * 0.8,
        n.y - diameter * 0.6

      );

    }

  }

}

// ==========================================
// UTILITIES
// ==========================================

function bpMix(a, b, t) {

  return a + (b - a) * t;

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
