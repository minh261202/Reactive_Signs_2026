
// Reactive Signs 2026
// INTERDEPENDENCE
// A living network of connected systems

// ==========================================
// SETTINGS
// ==========================================

var RS = {

  columns: 5,
  rows: 16,

  // Visual appearance

  inverted: true,
  nodeSize: 0.027,
  lineWeight: 0.0018,

  showNumbers: true,
  showArrows: true,
  showDashedLines: true,
  showFeedbackLoops: true,
  showSignals: true,
  showEdgeLabels: true,

  // Network density

  crossConnections: 45,
  longConnections: 18,
  satellites: 32,

  // Motion

  breathing: 0.014,
  interactionStrength: 0.15,
  signalSpeed: 0.24,
  propagation: 3.5,

  // Internal variables

  nodes: [],
  edges: [],
  links: {},

  time: 0,
  viewerX: 0.5,
  viewerY: 0.5,
  previousX: 0.5,
  previousY: 0.5,
  movement: 0,
  ready: false

};


// ==========================================
// ORIGINAL POSTER FRAMEWORK
// ==========================================

function setup() {

  createPosterCanvas();

}


function draw() {

  background(RS.inverted ? 0 : 255);

  if (width <= 0 || height <= 0) {
    return;
  }

  if (!RS.ready) {

    rsBuildNetwork();
    RS.ready = true;

  }

  var dt = constrain(
    deltaTime / 1000,
    0.001,
    0.05
  );

  RS.time += dt;

  rsUpdateTracking(dt);
  rsUpdateEnergy(dt);
  rsUpdateNodes(dt);

  rsDrawEdges();

  if (RS.showFeedbackLoops) {
    rsDrawFeedbackLoops();
  }

  if (RS.showSignals) {
    rsDrawSignals();
  }

  rsDrawNodes();

}


// ==========================================
// CREATE THE NETWORK
// ==========================================

function rsBuildNetwork() {

  RS.nodes = [];
  RS.edges = [];
  RS.links = {};

  // Main systematic grid

  for (var r = 0; r < RS.rows; r++) {

    for (var c = 0; c < RS.columns; c++) {

      var x = map(
        c,
        0, RS.columns - 1,
        0.075, 0.925
      );

      var y = map(
        r,
        0, RS.rows - 1,
        0.025, 0.975
      );

      // Slight irregularity within
      // the systematic structure.

      x += random(-0.025, 0.025);
      y += random(-0.006, 0.006);

      rsAddNode(x, y, false);

    }

  }

  var mainCount = RS.nodes.length;

  // Vertical and diagonal pathways

  for (var r = 0; r < RS.rows - 1; r++) {

    for (var c = 0; c < RS.columns; c++) {

      var a = r * RS.columns + c;

      var b =
        (r + 1) * RS.columns + c;

      rsAddEdge(a, b, 0);

      // Connections between columns

      var nextColumn = constrain(
        c + (random() < 0.5 ? -1 : 1),
        0,
        RS.columns - 1
      );

      var diagonal =
        (r + 1) * RS.columns +
        nextColumn;

      rsAddEdge(a, diagonal, 1);

    }

  }

  // Horizontal relationships

  for (var r = 0; r < RS.rows; r++) {

    for (var c = 0; c < RS.columns - 1; c++) {

      if (random() < 0.55) {

        var a = r * RS.columns + c;

        rsAddEdge(a, a + 1, 0);

      }

    }

  }

  // Cross-connections between nearby rows

  for (var i = 0; i < RS.crossConnections; i++) {

    var a = floor(random(mainCount));

    var row = floor(a / RS.columns);

    var targetRow = constrain(
      row + floor(random(-3, 4)),
      0,
      RS.rows - 1
    );

    var b =
      targetRow * RS.columns +
      floor(random(RS.columns));

    rsAddEdge(a, b, 1);

  }

  // Long organic strings

  for (var i = 0; i < RS.longConnections; i++) {

    var a = floor(random(mainCount));
    var b = floor(random(mainCount));

    if (abs(a - b) > RS.columns * 3) {

      rsAddEdge(a, b, 2);

    }

  }

  // Small satellite particles

  for (var i = 0; i < RS.satellites; i++) {

    var parent = floor(random(mainCount));

    var p = RS.nodes[parent];

    var angle = random(TWO_PI);
    var radius = random(0.025, 0.065);

    var x = constrain(
      p.homeX + cos(angle) * radius,
      0.025, 0.975
    );

    var y = constrain(
      p.homeY + sin(angle) * radius * 0.4,
      0.015, 0.985
    );

    var index = RS.nodes.length;

    rsAddNode(x, y, true);

    rsAddEdge(parent, index, 0);

    // Satellites also communicate with
    // another nearby part of the network.

    var nearest = -1;
    var nearestDistance = 100;

    for (var j = 0; j < mainCount; j++) {

      if (j === parent) continue;

      var q = RS.nodes[j];

      var d = dist(
        x, y,
        q.homeX, q.homeY
      );

      if (d < nearestDistance) {

        nearestDistance = d;
        nearest = j;

      }

    }

    if (nearest >= 0) {

      rsAddEdge(index, nearest, 1);

    }

  }

  // Make highly connected nodes into hubs.

  for (var i = 0; i < RS.nodes.length; i++) {

    var n = RS.nodes[i];

    if (!n.satellite && n.neighbors.length >= 7) {

      n.type = 1;
      n.size *= 1.3;

    }

  }

}


// ==========================================
// INDIVIDUAL NODES
// ==========================================

function rsAddNode(x, y, satellite) {

  var choice = random();
  var type = 0;

  if (choice > 0.86) {
    type = 1; // Double circle
  }

  if (choice > 0.94) {
    type = 2; // Diamond
  }

  if (choice > 0.98) {
    type = 3; // Square
  }

  if (satellite) {
    type = 4;
  }

  RS.nodes.push({

    id: RS.nodes.length,

    homeX: x,
    homeY: y,

    x: x,
    y: y,

    px: 0,
    py: 0,

    diameter: 1,

    type: type,
    satellite: satellite,

    size: satellite
      ? random(0.2, 0.45)
      : random(0.75, 1.15),

    seed: random(1000),
    phase: random(TWO_PI),
    speed: random(0.4, 1.2),

    energy: random(0.05, 0.2),
    nextEnergy: 0,

    neighbors: [],

    feedback: !satellite && random() < 0.13

  });

}


// ==========================================
// CREATE CONNECTIONS
// ==========================================

function rsAddEdge(a, b, type) {

  if (a === b) return;

  if (!RS.nodes[a] || !RS.nodes[b]) {
    return;
  }

  var key =
    min(a, b) + "_" + max(a, b);

  // Prevent duplicate connections.

  if (RS.links[key]) return;

  RS.links[key] = true;

  RS.nodes[a].neighbors.push(b);
  RS.nodes[b].neighbors.push(a);

  RS.edges.push({

    a: a,
    b: b,

    type: type,

    dashed: random() < 0.32,
    arrow: random() < 0.40,
    label: random() < 0.18,

    bend: random(-1, 1),

    signal: random(1),
    speed: random(0.5, 1.5),

    seed: random(1000),

    binary: random() < 0.5
      ? "0/1"
      : "1/0"

  });

}


// ==========================================
// ORIGINAL EXHIBITION TRACKING
// ==========================================

function rsUpdateTracking(dt) {

  var tx = mouseX / max(1, width);
  var ty = mouseY / max(1, height);

  // Use the exhibition's tracking data
  // whenever it is available.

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

  var speed = dist(
    tx, ty,
    RS.previousX, RS.previousY
  ) / max(dt, 0.001);

  RS.movement = lerp(
    RS.movement,
    constrain(speed * 0.35, 0, 1),
    1 - Math.exp(-6 * dt)
  );

  RS.previousX = tx;
  RS.previousY = ty;

  RS.viewerX = lerp(
    RS.viewerX,
    tx,
    1 - Math.exp(-8 * dt)
  );

  RS.viewerY = lerp(
    RS.viewerY,
    ty,
    1 - Math.exp(-8 * dt)
  );

}


// ==========================================
// INTERDEPENDENCE
// Energy propagates between connected nodes.
// ==========================================

function rsUpdateEnergy(dt) {

  var base = min(width, height);

  var mx = RS.viewerX * width;
  var my = RS.viewerY * height;

  for (var i = 0; i < RS.nodes.length; i++) {

    var n = RS.nodes[i];

    var d = dist(
      n.x * width,
      n.y * height,
      mx, my
    );

    var radius = max(1, base * 0.45);

    var localInfluence = Math.exp(
      -(d * d) / (radius * radius)
    );

    // Autonomous heartbeat

    var heartbeat = pow(
      0.5 + 0.5 * sin(
        RS.time * n.speed + n.phase
      ),
      6
    ) * 0.28;

    // Receive energy from connected nodes.

    var incoming = 0;

    for (var j = 0; j < n.neighbors.length; j++) {

      incoming +=
        RS.nodes[n.neighbors[j]].energy;

    }

    incoming /= max(
      1,
      n.neighbors.length
    );

    var target =

      heartbeat +

      incoming * 0.82 +

      localInfluence *
      (0.15 + RS.movement * 0.85);

    target = constrain(target, 0, 1);

    n.nextEnergy = lerp(

      n.energy,

      target,

      1 - Math.exp(-RS.propagation * dt)

    );

  }

  // Update simultaneously, so the energy
  // spreads naturally through the network.

  for (var i = 0; i < RS.nodes.length; i++) {

    RS.nodes[i].energy =
      RS.nodes[i].nextEnergy;

  }

}


// ==========================================
// BREATHING GEOMETRY
// ==========================================

function rsUpdateNodes(dt) {

  var base = min(width, height);

  for (var i = 0; i < RS.nodes.length; i++) {

    var n = RS.nodes[i];

    var breathX =
      sin(RS.time * 0.7 + n.phase) *
      RS.breathing;

    var breathY =
      cos(RS.time * 0.5 + n.phase) *
      RS.breathing * 0.3;

    // Nodes gently influence the positions
    // of their connected neighbors.

    var pullX = 0;
    var pullY = 0;

    for (var j = 0; j < n.neighbors.length; j++) {

      var q = RS.nodes[n.neighbors[j]];

      pullX +=
        (q.x - q.homeX) * q.energy;

      pullY +=
        (q.y - q.homeY) * q.energy;

    }

    pullX /= max(1, n.neighbors.length);
    pullY /= max(1, n.neighbors.length);

    // Viewer influence

    var dx =
      n.homeX * width -
      RS.viewerX * width;

    var dy =
      n.homeY * height -
      RS.viewerY * height;

    var d = sqrt(dx * dx + dy * dy);

    var influence = Math.exp(
      -pow(d / max(1, base * 0.5), 2)
    );

    var displacement =
      base *
      RS.interactionStrength *
      influence *
      (0.3 + RS.movement);

    var moveX =
      dx / max(1, d) *
      displacement / max(1, width);

    var moveY =
      dy / max(1, d) *
      displacement / max(1, height);

    var targetX =
      n.homeX +
      breathX +
      moveX +
      pullX * 0.65;

    var targetY =
      n.homeY +
      breathY +
      moveY +
      pullY * 0.65;

    n.x = lerp(
      n.x,
      constrain(targetX, 0.025, 0.975),
      1 - Math.exp(-4 * dt)
    );

    n.y = lerp(
      n.y,
      constrain(targetY, 0.015, 0.985),
      1 - Math.exp(-4 * dt)
    );

    n.px = n.x * width;
    n.py = n.y * height;

    // Nodes expand when receiving energy.

    n.diameter =
      base *
      RS.nodeSize *
      n.size *
      (1 + n.energy * 1.6);

  }

}


// ==========================================
// CALCULATE ORGANIC STRINGS
// ==========================================

function rsCurve(edge) {

  var a = RS.nodes[edge.a];
  var b = RS.nodes[edge.b];

  var dx = b.px - a.px;
  var dy = b.py - a.py;

  var length = max(
    1,
    sqrt(dx * dx + dy * dy)
  );

  var nx = -dy / length;
  var ny = dx / length;

  var energy =
    (a.energy + b.energy) * 0.5;

  var bend = 0;

  if (edge.type === 1) {

    bend =
      edge.bend * length * 0.15;

  }

  if (edge.type === 2) {

    bend =
      edge.bend *
      min(width * 0.4, length * 0.55);

  }

  bend *=
    1 +
    sin(RS.time * 0.7 + edge.seed) * 0.2 +
    energy * 0.6;

  return {

    x1: a.px,
    y1: a.py,

    x2: a.px + dx * 0.30 + nx * bend,
    y2: a.py + dy * 0.30 + ny * bend,

    x3: a.px + dx * 0.70 + nx * bend,
    y3: a.py + dy * 0.70 + ny * bend,

    x4: b.px,
    y4: b.py

  };

}


// ==========================================
// POSITION ALONG A STRING
// ==========================================

function rsPointOnCurve(c, t) {

  return {

    x: bezierPoint(
      c.x1, c.x2, c.x3, c.x4, t
    ),

    y: bezierPoint(
      c.y1, c.y2, c.y3, c.y4, t
    )

  };

}


// ==========================================
// DRAW THE NETWORK
// ==========================================

function rsDrawEdges() {

  var ink = RS.inverted ? 255 : 0;
  var base = min(width, height);

  for (var i = 0; i < RS.edges.length; i++) {

    var e = RS.edges[i];

    var a = RS.nodes[e.a];
    var b = RS.nodes[e.b];

    var energy =
      (a.energy + b.energy) * 0.5;

    var c = rsCurve(e);

    var opacity =
      55 + energy * 190;

    stroke(ink, opacity);

    strokeWeight(
      max(
        0.45,
        base * RS.lineWeight *
        (0.7 + energy * 1.8)
      )
    );

    noFill();

    // Dashed and continuous strings

    if (e.dashed && RS.showDashedLines) {

      var length = dist(
        c.x1, c.y1,
        c.x4, c.y4
      );

      var segments = max(
        4,
        floor(length / max(3, base * 0.012))
      );

      segments = min(160, segments);

      for (var j = 0; j < segments; j += 2) {

        var p1 = rsPointOnCurve(
          c, j / segments
        );

        var p2 = rsPointOnCurve(
          c,
          min(1, (j + 1) / segments)
        );

        line(
          p1.x, p1.y,
          p2.x, p2.y
        );

      }

    } else {

      bezier(
        c.x1, c.y1,
        c.x2, c.y2,
        c.x3, c.y3,
        c.x4, c.y4
      );

    }

    // Directional arrows

    if (RS.showArrows && e.arrow) {

      rsDrawArrow(c, 0.72, energy);

    }

    // Binary relationship labels

    if (RS.showEdgeLabels && e.label) {

      var p = rsPointOnCurve(c, 0.42);

      noStroke();
      fill(ink, 90 + energy * 140);

      textFont("monospace");
      textAlign(CENTER, CENTER);
      textSize(max(5, base * 0.014));

      text(
        e.binary,
        p.x + base * 0.012,
        p.y - base * 0.012
      );

    }

  }

}


// ==========================================
// DIRECTIONAL ARROWS
// ==========================================

function rsDrawArrow(c, t, energy) {

  var ink = RS.inverted ? 255 : 0;
  var base = min(width, height);

  var p = rsPointOnCurve(c, t);
  var q = rsPointOnCurve(c, t - 0.015);

  var angle = atan2(
    p.y - q.y,
    p.x - q.x
  );

  var size =
    base * 0.011 *
    (0.7 + energy);

  noStroke();
  fill(ink, 110 + energy * 145);

  triangle(

    p.x,
    p.y,

    p.x - cos(angle - 0.45) * size,
    p.y - sin(angle - 0.45) * size,

    p.x - cos(angle + 0.45) * size,
    p.y - sin(angle + 0.45) * size

  );

}


// ==========================================
// FEEDBACK LOOPS
// ==========================================

function rsDrawFeedbackLoops() {

  var ink = RS.inverted ? 255 : 0;
  var base = min(width, height);

  for (var i = 0; i < RS.nodes.length; i++) {

    var n = RS.nodes[i];

    if (!n.feedback) continue;

    var radius =
      n.diameter *
      (1.8 + n.energy * 0.8);

    var angle =
      n.phase +
      sin(RS.time * 0.4 + n.seed) * 0.4;

    var dx = cos(angle) * radius;
    var dy = sin(angle) * radius;

    noFill();

    stroke(
      ink,
      100 + n.energy * 155
    );

    strokeWeight(
      max(0.5, base * 0.0018)
    );

    bezier(

      n.px,
      n.py,

      n.px + dx - dy,
      n.py + dy + dx,

      n.px + dx + dy,
      n.py + dy - dx,

      n.px,
      n.py

    );

    // Small secondary feedback particle

    noStroke();
    fill(ink, 180);

    var d = max(1.5, base * 0.006);

    ellipse(
      n.px + dx * 0.75,
      n.py + dy * 0.75,
      d, d
    );

  }

}


// ==========================================
// SIGNALS TRAVEL THROUGH THE STRINGS
// ==========================================

function rsDrawSignals() {

  var ink = RS.inverted ? 255 : 0;
  var base = min(width, height);

  for (var i = 0; i < RS.edges.length; i++) {

    var e = RS.edges[i];

    var a = RS.nodes[e.a];
    var b = RS.nodes[e.b];

    var energy =
      (a.energy + b.energy) * 0.5;

    // Only selected pathways carry
    // visible pulses at a given moment.

    if (energy < 0.22) continue;

    if (
      sin(RS.time * 0.6 + e.seed) < -0.2
    ) continue;

    var t = (

      e.signal +
      RS.time *
      RS.signalSpeed *
      e.speed

    ) % 1;

    var c = rsCurve(e);

    // Short fading signal trails

    for (var j = 5; j >= 0; j--) {

      var progress = t - j * 0.012;

      if (progress < 0) continue;

      var p = rsPointOnCurve(
        c, progress
      );

      var alpha =
        (1 - j / 6) *
        energy * 255;

      var d =
        base * 0.008 *
        (1 + energy);

      noStroke();
      fill(ink, alpha);

      ellipse(
        p.x, p.y,
        d, d
      );

    }

  }

}


// ==========================================
// DRAW ALL NODES
// ==========================================

function rsDrawNodes() {

  var ink = RS.inverted ? 255 : 0;
  var paper = RS.inverted ? 0 : 255;

  var base = min(width, height);

  for (var i = 0; i < RS.nodes.length; i++) {

    var n = RS.nodes[i];

    var d = max(2, n.diameter);

    var x = n.px;
    var y = n.py;

    var active = n.energy > 0.58;

    stroke(ink, 220);

    strokeWeight(
      max(
        0.55,
        base * 0.002 *
        (1 + n.energy * 0.6)
      )
    );

    // Activated nodes become solid white.

    fill(active ? ink : paper);

    // Standard numbered circles

    if (n.type === 0) {

      ellipse(x, y, d, d);

    }

    // Large communication hubs

    if (n.type === 1) {

      ellipse(x, y, d, d);

      noFill();

      ellipse(
        x, y,
        d * 1.38,
        d * 1.38
      );

      // Additional breathing orbit

      if (n.energy > 0.4) {

        var orbit =
          d * (
            1.7 +
            sin(RS.time + n.phase) * 0.15
          );

        stroke(ink, n.energy * 140);

        ellipse(
          x, y,
          orbit, orbit
        );

      }

    }

    // Diamond-shaped nodes

    if (n.type === 2) {

      quad(
        x, y - d * 0.7,
        x + d * 0.48, y,
        x, y + d * 0.7,
        x - d * 0.48, y
      );

    }

    // Square nodes

    if (n.type === 3) {

      rect(
        x - d * 0.45,
        y - d * 0.45,
        d * 0.9,
        d * 0.9
      );

    }

    // Small satellite nodes

    if (n.type === 4) {

      noStroke();

      fill(
        ink,
        100 + n.energy * 155
      );

      ellipse(x, y, d, d);

    }

    // Numerical identifiers

    if (
      RS.showNumbers &&
      !n.satellite
    ) {

      noStroke();

      fill(active ? paper : ink);

      textFont("monospace");

      textAlign(CENTER, CENTER);

      textSize(
        max(4.5, d * 0.43)
      );

      var label =
        n.id < 10
          ? "0" + n.id
          : String(n.id);

      text(label, x, y);

      

    }

  }

}
function keyPressed() {
if (key === 's' || key === 'S') {
  saveCanvas('sketch_' + Date.now(), 'png');
}
}
