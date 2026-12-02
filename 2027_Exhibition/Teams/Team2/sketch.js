// Reactive Signs 2026 — write your poster here.
// Gil Kaufmann, Natalie Rachoi, Sarah Müller
// Available from the poster library:
//   poster.position.x / .y   tracked position (mouse fallback), in pixels
//   poster.posNormal.x / .y  same, normalised 0..1
//   poster.vw / poster.vh    1% of viewport width / height

// ---------- Einstellungen zum Herumspielen ----------
const NUM = 650;             // Anzahl Striche («multitudes»)
const STROKE_SIZE = 0.36;    // Länge eines langen Strichs (Anteil der Breite)
const CORE_SIZE = 0.13;      // Grösse vom dichten Kern
const SMOOTHING = 0.05;      // wie träge alles der Person folgt
const IDLE_DELAY = 8000;     // ms ohne Bewegung → «niemand da»
const BRIGHTNESS = 170;      // Deckkraft eines Strichs (0–255)

// Strich-Atlas: 4 Spalten, jede Zelle 256 × 48 px, Strich-Anfang links
const ATLAS_COLS = 4, CELL_W = 256, CELL_H = 48, STROKE_COUNT = 73;

// Drei Formen (links / Mitte / rechts). Jede Form besteht aus «Bursts»:
//   x, y = Position (0..1)   r = Grösse
//   tail = Richtung, in die die Fäden fliessen (Grad, 90 = nach unten)
//   flow = wie stark sie dorthin fliessen (0 = rundherum)
const FORMS = [
  [{ x: 0.5, y: 0.22, r: 0.9, tail: 95, flow: 0.9 }],                 // links: Komet, Fäden fallen nach unten
  [{ x: 0.5, y: 0.45, r: 1.35, tail: 0, flow: 0 }],                   // Mitte: ein grosser, runder Burst
  [{ x: 0.38, y: 0.28, r: 1.0, tail: 60, flow: 0.35 },                // rechts: zwei Bursts wie in der Skizze
  { x: 0.8, y: 0.82, r: 0.75, tail: 240, flow: 0.35 }],
];
const ANCHORS = [1 / 6, 1 / 2, 5 / 6]; // wo im Raum welche Form «wohnt»

let atlas;
let particles = [];
let person = { x: 0.5, near: 0 };
let weights = [0, 1, 0];
let showDebug = false;
let lastMove = -IDLE_DELAY;  // Start: niemand da
let prevX = 0, prevY = 0;

// p5.js 2.0: Bilder werden mit async/await in setup() geladen (preload gibt es nicht mehr)
async function setup() {
  createPosterCanvas();
  prevX = poster.position.x;
  prevY = poster.position.y;
  atlas = await loadImage('strokes.png');
  for (let i = 0; i < NUM; i++) particles.push(new Strand(i));
}

function draw() {
  background(0);
  if (!atlas) return; // warten, bis strokes.png geladen ist
  readPerson();

  blendMode(ADD); // Überlagerungen werden heller → leuchtender Kern wie in der Skizze
  drawingContext.globalAlpha = BRIGHTNESS / 255; // (schneller als tint())
  for (let p of particles) {
    p.update(person.near);
    p.show();
  }
  drawingContext.globalAlpha = 1;
  blendMode(BLEND);

  if (showDebug) drawDebug();
}

// ---------- Person ----------
function readPerson() {
  // Position aus der Poster-Library (Kamera oder Maus), beide 0..1
  let px = poster.position.x;
  let py = poster.position.y;
  if (abs(px - prevX) > 5 || abs(py - prevY) > 5) lastMove = millis();
  prevX = px;
  prevY = py;
  let idle = millis() - lastMove > IDLE_DELAY;

  let rawX, rawNear;
  if (!idle) {
    rawX = poster.posNormal.x;
    rawNear = poster.posNormal.y; // 0 = weit weg, 1 = nah
  } else {
    rawX = 0.5 + 0.35 * sin(frameCount * 0.003); // niemand da
    rawNear = 0;
  }
  rawNear = constrain(map(rawNear, 0.15, 0.9, 0, 1), 0, 1);

  person.x = lerp(person.x, rawX, SMOOTHING);
  person.near = lerp(person.near, rawNear, SMOOTHING * 0.8);

  // fliessender Übergang zwischen den drei Formen
  let sum = 0;
  for (let s = 0; s < ANCHORS.length; s++) {
    let d = constrain(1 - abs(person.x - ANCHORS[s]) * 3, 0, 1);
    weights[s] = d * d * (3 - 2 * d);
    sum += weights[s];
  }
  for (let s = 0; s < weights.length; s++) weights[s] /= sum;
}

// ---------- ein Faden ----------
class Strand {
  constructor(i) {
    this.sprite = floor(random(STROKE_COUNT));
    this.theta = random(TWO_PI);           // Richtung im Burst
    this.f = pow(random(), 1.8);           // meist nah am Zentrum → dichter Kern
    this.follow = random();                // wie stark er dem «tail» folgt
    this.burstPick = random();             // in welchen Burst er gehört
    this.scale = random(0.3, 0.6) + this.f * 0.6; // aussen längere Fäden
    this.seed = random(1000);
    this.scatter = p5.Vector.random2D().mult(random(0.05, 1));
    this.spin = random(-0.02, 0.02);       // eigene Drehung, wenn er frei ist
    this.free = random(TWO_PI);
    this.pos = createVector(random(width), random(height));
    this.vel = createVector(0, 0);
    this.ang = this.theta;
  }

  // Wurzel-Position und Winkel in einer Form
  homeIn(form) {
    let b = form[min(floor(this.burstPick * form.length), form.length - 1)];
    let tail = radians(b.tail);
    // Winkel zum «tail» hinbiegen
    let diff = atan2(sin(tail - this.theta), cos(tail - this.theta));
    let a = this.theta + diff * b.flow * this.follow;
    let reach = 1 + b.flow * this.follow * this.follow * 6; // Fäden im Strom reichen weiter
    let r = this.f * CORE_SIZE * width * b.r * reach;
    return { x: b.x * width + cos(a) * r, y: b.y * height + sin(a) * r, a: a };
  }

  update(near) {
    // Ziel = Mischung aus allen drei Formen
    let tx = 0, ty = 0, ax = 0, ay = 0;
    for (let s = 0; s < FORMS.length; s++) {
      if (weights[s] === 0) continue;
      let h = this.homeIn(FORMS[s]);
      tx += h.x * weights[s];
      ty += h.y * weights[s];
      ax += cos(h.a) * weights[s];
      ay += sin(h.a) * weights[s];
    }
    let homeAng = atan2(ay, ax);

    // nah dran → Fäden lösen sich und treiben einzeln
    let spread = near * near * width * 0.8;
    tx += this.scatter.x * spread;
    ty += this.scatter.y * spread * 1.8;

    let t = frameCount * 0.008;
    let wander = 3 + near * 35;
    tx += (noise(this.seed, t) - 0.5) * 2 * wander;
    ty += (noise(this.seed + 99, t) - 0.5) * 2 * wander;

    this.vel.x += (tx - this.pos.x) * 0.02;
    this.vel.y += (ty - this.pos.y) * 0.02;
    this.vel.mult(0.85);
    this.pos.add(this.vel);

    // Winkel: in der Form strahlenförmig, frei → dreht sich selbst
    this.free += this.spin;
    let sway = sin(frameCount * 0.02 + this.seed) * 0.12; // leichtes Wehen
    let target = homeAng + sway + near * near * this.free;
    let d = atan2(sin(target - this.ang), cos(target - this.ang));
    this.ang += d * 0.1;
  }

  show() {
    let sx = (this.sprite % ATLAS_COLS) * CELL_W;
    let sy = floor(this.sprite / ATLAS_COLS) * CELL_H;
    let len = width * STROKE_SIZE * this.scale * (1 + person.near * 0.5);
    let h = len * (CELL_H / CELL_W);
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.ang);
    image(atlas, 0, -h / 2, len, h, sx, sy, CELL_W, CELL_H);
    pop();
  }
}

// ---------- Hilfen ----------
function drawDebug() {
  stroke(255, 60);
  for (let i = 1; i < 3; i++) line((width * i) / 3, 0, (width * i) / 3, height);
  noStroke();
  fill(255);
  textSize(12);
  text(`x: ${person.x.toFixed(2)}   nah: ${person.near.toFixed(2)}   ${millis() - lastMove > IDLE_DELAY ? 'idle' : 'aktiv'}`, 10, 20);
  text(`Formen: ${weights.map((w) => w.toFixed(2)).join(' / ')}`, 10, 36);
  text(`fps: ${floor(frameRate())}`, 10, 52);
}

function keyPressed() {
  if (key === 'd') showDebug = !showDebug;
  if (key === 's') saveCanvas('multitudes', 'png');
}

function windowResized() {
  resizeCanvas(...posterCanvasSize());
}