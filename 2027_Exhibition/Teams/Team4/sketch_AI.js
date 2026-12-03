// Reactive Signs 2026
// Interactive Forest Poster – Grayscale

// Global variables
let img;
let particles = [];
let cellSize = 6;

let trackedX = 0.5;
let trackedY = 1;

let reverseY = false;
let previousWidth = 0;
let previousHeight = 0;

async function setup() {
  createPosterCanvas();
  noStroke();

  // Load image
  img = await loadImage("forest.png");

  // Convert image to grayscale
  img.filter(GRAY);

  // Create particles
  createParticles();
}

function createParticles() {
  particles = [];

  // Scale image without distortion
  let scaleFactor = max(
    width / img.width,
    height / img.height
  );

  let imageWidth = img.width * scaleFactor;
  let imageHeight = img.height * scaleFactor;

  let offsetX = (width - imageWidth) / 2;
  let offsetY = (height - imageHeight) / 2;

  // Create particle grid
  for (let y = cellSize / 2; y < height; y += cellSize) {
    for (let x = cellSize / 2; x < width; x += cellSize) {

      let imageX = floor((x - offsetX) / scaleFactor);
      let imageY = floor((y - offsetY) / scaleFactor);

      let pixelColor = img.get(imageX, imageY);

      particles.push({
        x: x,
        y: y,
        originX: x,
        originY: y,
        diameter: cellSize * 0.85,
        col: pixelColor
      });
    }
  }

  previousWidth = width;
  previousHeight = height;
}

function draw() {
  background(0);

  if (!img || particles.length === 0) {
    return;
  }

  // Rebuild grid when canvas changes size
  if (width !== previousWidth ||
      height !== previousHeight) {
    createParticles();
  }

  // Read camera tracking data
  let targetTrackedX = constrain(
    poster.posNormal.x, 0, 1
  );

  let targetTrackedY = constrain(
    poster.posNormal.y, 0, 1
  );

  // Smooth camera tracking
  trackedX = lerp(trackedX, targetTrackedX, 0.08);
  trackedY = lerp(trackedY, targetTrackedY, 0.08);

  // Convert tracking data into canvas position
  let interactionX = trackedX * width;
  let interactionY = height / 2;

  // Distance from poster
  let proximity = 1 - trackedY;

  if (reverseY) {
    proximity = trackedY;
  }

  // Dynamic interaction radius
  let interactionRadius = map(
    proximity, 0, 1,
    width * 0.15, width * 0.85
  );

  // Dynamic displacement
  let maxForce = map(
    proximity, 0, 1,
    0, width * 0.4
  );

  // Draw particles
  for (let p of particles) {

    let d = dist(
      interactionX,
      interactionY,
      p.originX,
      p.originY
    );

    let targetX = p.originX;
    let targetY = p.originY;
    let targetDiameter = cellSize * 0.85;

    if (d < interactionRadius) {

      let angle = atan2(
        p.originY - interactionY,
        p.originX - interactionX
      );

      let force = map(
        d, 0, interactionRadius,
        maxForce, 0
      );

      // Displace particles
      targetX += cos(angle) * force;
      targetY += sin(angle) * force;

      // Increase particle size
      targetDiameter += map(
        d, 0, interactionRadius,
        cellSize * 2 * proximity, 0
      );
    }

    // Smooth animation
    p.x = lerp(p.x, targetX, 0.08);
    p.y = lerp(p.y, targetY, 0.08);

    p.diameter = lerp(
      p.diameter,
      targetDiameter,
      0.08
    );

    fill(p.col);
    circle(p.x, p.y, p.diameter);
  }
}