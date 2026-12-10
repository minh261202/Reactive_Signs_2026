// REACTIVE SIGNS 2026
// MYCELIUM POINT CLOUD
// black & white 
// the roots drawn only as clouds of points


// =========================================
// SETTINGS
// =========================================

const BREATH_BASE = 0.2;   
const BREATH_MOUSE = 0.004; 
const CAM_YAW = 0.32;       
const CAM_PITCH = 0.2;      
const FOCAL = 900;          
const FOCAL_NEAR = 1500;    
const FOCAL_FAR = 550;      
const GROW_UP = 1;          
const GROW_BACK = 6;        
const GROW_START = 0.15;    
const GROW_END = 2.5;       
const GROW_RAMP = 70;       
const GROW_CURVE = 2;       
const ZOOM_TOP = 1.6;       
const ZOOM_BOTTOM = 0.7;    
const CAM_BREATH_RATE = 0.035;
const CAM_BREATH_DOLLY = 70;
const CAM_BREATH_SWAY = 0.035;
const CAM_BREATH_ROLL = 0.025;
const CAM_BREATH_WAKE = 6;  
const GROW_SPEED = 0.5;     
const START_X = 0.5;        
const START_Y = 0.5;        
const START_HYPHAE = 7;     
const RADIAL = 0.035;       
const AVOID = 1.2;          
const BRANCH_MIN = 0.55;    
const BRANCH_MAX = 1.15;    
const CORD_THICKEN = 1.2;   
const CORD_TIME = 40;       
const ROOT_LIFETIME = 45;   
const CORD_LIFE = 2;        
const ROOT_FADE = 6;        
const REGROW_DELAY = 4;     
const REGROW_RATE = 1.2;    
const REGROW_SPOTS = 0.25;  
const REGROW_TIPS = 150;    
const MAX_TIPS = 500;       
const MAP_STEER = 0.9;      
const FEATHER = 0.18;       
const ROOT_INSET = 0.96;    
const ROOT_BREATH = 14;     
const ROOT_THICK = 2;       
const POINT_SIZE = 3.2;     
const POINT_DENSITY = 0.6;  
const POINT_MAX = 6;        
const POINT_SPREAD = 1.2;   
const CORE_WIDTH = 0.3;     
const CORE_BRIGHT = 0.55;   
const NEW_GLOW = 5;         
const INWARD_SHARE = 0.25;  
const INWARD_PULL = 0.08;   
const RETURN_AFTER = 60;    
const RETURN_FOR = 20;      
const MAX_DOTS = 50000;     
const TARGET_FPS = 50;      
const MAX_SEGS = 60000;     
const TRAIL_CALM = 255;     
const TRAIL_FAST = 150;     
const BG = [0, 0, 0];       
const IDLE_AFTER = 12000;   
const DWELL_START = 700;    
const DWELL_RADIUS = 25;    
const DWELL_MAX_W = 12;     
const IDLE_DRIFT = 0.75;    
const MAP_SOURCE = 'photo';
const BOLTS = 3;            
const LIFE_TIME = Infinity; 
const ROOT_DISSOLVE = 2.5;  
const SPORE_COUNT = 1800;   
const SPORE_TIME = 9;       
const SPORE_PULL = 0.35;    
const SPORE_SIZE = 2.2;     
const SECOND_HOLD = 600;    
const SECOND_REARM = 2000;  
const NEAR_IS_TOP = true;   
const FLIP_X = false;       
const FLIP_Y = false;       
const WALK_COLUMN = 90;     
const WALK_SPROUT = 0.6;    
const WALK_FULL = 10;       
const EYE_Y = 0.35;         
const ROOM_DEPTH = 10000;   
const HALL_END = 70;        
const HALL_FADE = 1.1;      
const HALL_STEPS = 48;      

let mapImg;                  
let gmap;                    
let breathPhase = 0;
let mouseSpeed = 0;
let px = 0, py = 0;          
let lastMove = 0;            
let idleBlend = 0;           
let isIdle = false;
let people = [];             
let U = 1;                   
let zoom = 1;                
let focal = FOCAL;           
let growBoost = 1;           
let cosY = 1, sinY = 0, cosP = 1, sinP = 0, cosR = 1, sinR = 0;
let camPhase = 0;            
let camLife = 0;             
let dolly = 0;              
const P = { x: 0, y: 0, s: 1 }; 
let sheet;                   

let bw = 0, bh = 0;          
const M = 300;               
const R_RIM = 1.15;          
let segs = new Float32Array(MAX_SEGS * 7); 
let segCount = 0;
const segBorn = new Float64Array(MAX_SEGS); 
const segDie = new Float64Array(MAX_SEGS);  
const segGX = new Float32Array(MAX_SEGS);   
const segGY = new Float32Array(MAX_SEGS);
const segId = new Int32Array(MAX_SEGS);     
const segSeed = new Float32Array(MAX_SEGS); 
let lastCull = 0;            
let gaps = [];               
let dotScale = 1;            
let perfScale = 1;           
let returning = false;       
let retractMax = 0;          
let crowdSince = 0;          
let loneSince = 0;           
let crowdArmed = true;       
let rootAlpha = 1;           
let ox = 0, oy = 0;          
const CELL = 5;
let grid, cols, rows;
let tips = [];
let anchors = [];            
let totalSteps = 0;
let nextId = 1;
let idleFrames = 0;
let lifeStart = 0;           
let sporing = false;         
let sporeStart = 0;          
let spores = [];
let startFrame = 0;


async function setup() {
  createPosterCanvas();
  build();
}

function build() {
  U = height / 1200;
  noiseSeed(floor(random(100000)));
  updateCamera();
  startMycelium();
  background(...BG);
}

function windowResized() {
  resizeCanvas(...posterCanvasSize());
  if (gmap) build();
}

function keyPressed() {
  if (key === 'r' || key === 'R') build();
  if (key === 's' || key === 'S') saveCanvas('mycelium', 'png');
}

function mousePressed() {
  if (!gmap) return;
  // the nearest roots branch toward where you click
  const b = toSheet(mouseX, mouseY);
  idleFrames = 0;
  for (let k = 0; k < 3; k++) branchToward(b.x, b.y, 6);
}

function draw() {
  if (!gmap) return;

  updatePeople();
  checkCrowd();

  let v = 0, sumX = 0, closest = 0;
  for (const p of people) {
    v = max(v, p.speed);
    sumX += p.x;
    closest = max(closest, p.close);
  }
  mouseSpeed = lerp(mouseSpeed, min(v * 3, 80), 0.06);
  breathPhase += BREATH_BASE + mouseSpeed * BREATH_MOUSE;

  //
  if (v > 1.5) lastMove = millis();
  const idle = isIdle = millis() - lastMove > IDLE_AFTER;
  idleBlend = lerp(idleBlend, idle ? 1 : 0, idle ? 0.005 : 0.05); 
  const tt = millis() * 0.0001;
  const driftX = (noise(tt, 11) - 0.5) * 2 * IDLE_DRIFT + 0.25 * sin(tt * 3.1);
  const driftY = (noise(tt, 77) - 0.5) * 2 * IDLE_DRIFT + 0.25 * sin(tt * 2.3);

  
  
  const vx = constrain((sumX / people.length - width / 2) / (width / 2), -1, 1);
  const vy = 1 - 2 * closest;
  px = lerp(px, lerp(vx, constrain(driftX, -1, 1), idleBlend), 0.06);
  py = lerp(py, lerp(vy, constrain(driftY, -1, 1), idleBlend), 0.06);
  breatheCamera();
  updateCamera();

  
  noStroke();
  fill(...BG, map(mouseSpeed, 0, 30, TRAIL_CALM, TRAIL_FAST, true));
  rect(0, 0, width, height);

  walkGrow();            
  growMycelium();        
  drawRoots();
  drawSpores();
}

// ─────────────────────────────────────────────
// 3D CAMERA
// World: origin at the centre of the screen, y down, z toward the viewer.
// The roots lie around z = 0, inside the room.
// ─────────────────────────────────────────────




function breatheCamera() {
  const awake = constrain(mouseSpeed / CAM_BREATH_WAKE, 0, 1);
  
  camLife = lerp(camLife, awake, awake > camLife ? 0.05 : 0.02);
  
  camPhase += CAM_BREATH_RATE * camLife;
}

function updateCamera() {
  
  const irregular = 0.85 + 0.3 * noise(camPhase * 0.3, 500);
  const br = sin(camPhase + 0.4 * sin(camPhase)) * irregular;  
  const sway = noise(camPhase * 0.5, 900) - 0.5;                
  const life = camLife;

  
  
  
  const yaw = -px * CAM_YAW + life * CAM_BREATH_SWAY * 2 * sway;
  const pitch = 0;                                 
  const roll = 0;                                  
  dolly = life * CAM_BREATH_DOLLY * U * (0.5 + 0.5 * br);
  zoom = map(py, -1, 1, ZOOM_TOP, ZOOM_BOTTOM);
  
  focal = map(py, -1, 1, FOCAL_NEAR, FOCAL_FAR);
  growBoost = map(py, -1, 1, GROW_UP, GROW_BACK);
  cosY = cos(yaw); sinY = sin(yaw);
  cosP = cos(pitch); sinP = sin(pitch);
  cosR = cos(roll); sinR = sin(roll);

  
  project(0, 0, 0);
  const e = P.x, f = P.y;
  project(100, 0, 0);
  const a = (P.x - e) / 100, b = (P.y - f) / 100;
  project(0, 100, 0);
  const c = (P.x - e) / 100, d = (P.y - f) / 100;
  const det = a * d - b * c;
  sheet = { a, b, c, d, e, f, ia: d / det, ib: -b / det, ic: -c / det, id: a / det };
}


function project(x, y, z) {
  const x1 = x * cosY + z * sinY;
  const z1 = -x * sinY + z * cosY;
  const y1 = y * cosP - z1 * sinP;
  const z2 = y * sinP + z1 * cosP;
  const f = focal * U;
  const s = (f / max(f - z2 - dolly, 1)) * zoom;   
  const sx = x1 * s, sy = y1 * s;
  P.x = width / 2 + sx * cosR - sy * sinR;           
  P.y = height / 2 + sx * sinR + sy * cosR;
  P.s = s;
}


function toSheet(sx, sy) {
  const dx = sx - sheet.e, dy = sy - sheet.f;
  const wx = sheet.ia * dx + sheet.ic * dy;
  const wy = sheet.ib * dx + sheet.id * dy;
  return { x: wx + width / 2 + M, y: wy + height / 2 + M };
}

// ─────────────────────────────────────────────
// MIDDLE LAYER — mycelium steered by the hidden photo
// ─────────────────────────────────────────────

function startMycelium() {
  bw = width + 2 * M;
  bh = height + 2 * M;
  segCount = 0;
  rootAlpha = 1;
  cols = ceil(bw / CELL);
  rows = ceil(bh / CELL);
  grid = new Int32Array(cols * rows).fill(0);
  tips = [];
  anchors = [];
  gaps = [];
  totalSteps = 0;
  idleFrames = 0;
  startFrame = frameCount;
  lifeStart = millis();
  sporing = false;
  spores = [];
  buildGrowthMap();



  ox = M + START_X * width;
  oy = M + START_Y * height;
  seedOrigin();
}

function seedOrigin() {
  const turn = random(TWO_PI);
  for (let k = 0; k < START_HYPHAE; k++) {
    const a = turn + (k / START_HYPHAE) * TWO_PI + random(-0.25, 0.25);
    addTip(ox, oy, a, random(5, 9));
  }
  anchors.push({ x: ox, y: oy, a: turn, w: 8, die: Infinity });
}

function branchToward(x, y, w) {
  let best = null, bd = Infinity;
  for (const an of anchors) {
    const d = (an.x - x) ** 2 + (an.y - y) ** 2;
    if (d < bd) { bd = d; best = an; }
  }
  if (!best) return;
  const a = atan2(y - best.y, x - best.x) + random(-0.3, 0.3);
  addTip(best.x, best.y, a, max(1.2, min(w, best.w * 0.9)), false, true);
}

function growInward(w) {
  if (anchors.length < 2) return;
  const an = random(anchors);
  if (Math.hypot(an.x - ox, an.y - oy) < 60) return;
  const a = atan2(oy - an.y, ox - an.x) + random(-0.4, 0.4);
  addTip(an.x, an.y, a, max(1.2, min(w, an.w * 0.9)));
  if (tips.length) tips[tips.length - 1].inward = true;
}

function buildGrowthMap() {
  const g = createGraphics(cols, rows);
  g.pixelDensity(1);
  g.background(0);
  if (MAP_SOURCE === 'photo' && mapImg) {
  
    const s = max(cols / mapImg.width, rows / mapImg.height);
    const w = mapImg.width * s, h = mapImg.height * s;
    g.image(mapImg, (cols - w) / 2, (rows - h) / 2, w, h);
  } else {
    drawLightning(g);
  }
  g.loadPixels();

  let m = new Float32Array(cols * rows);
  let lo = 1, hi = 0;
  for (let i = 0; i < cols * rows; i++) {
    const v = (g.pixels[i * 4] + g.pixels[i * 4 + 1] + g.pixels[i * 4 + 2]) / 765;
    m[i] = v;
    lo = min(lo, v);
    hi = max(hi, v);
  }
  g.remove();


  for (let i = 0; i < m.length; i++) m[i] = constrain((m[i] - lo) / max(hi - lo, 0.001), 0, 1);
  for (let pass = 0; pass < 2; pass++) m = blurMap(m);
  gmap = m;
}

function drawLightning(g) {
  g.strokeCap(ROUND);
  g.blendMode(LIGHTEST);
  for (let b = 0; b < BOLTS; b++) {
    const x = cols * random(0.15, 0.85);
  
    const len = rows * (b === 0 ? random(0.95, 1.1) : random(0.5, 0.85));
    bolt(g, x, -2, HALF_PI + random(-0.25, 0.25), len, b === 0 ? 3.2 : 2.2, 0);
  }
}

function bolt(g, x, y, a, len, w, depth) {
  const home = a;
  let travelled = 0;
  while (travelled < len && w > 0.4) {
  
    a = home + random(-0.7, 0.7);
    const step = random(2, 5);
    const nx = x + cos(a) * step, ny = y + sin(a) * step;
  
    g.stroke(45);
    g.strokeWeight(w * 5);
    g.line(x, y, nx, ny);
    g.stroke(255 * min(1, 0.45 + w / 3));
    g.strokeWeight(w);
    g.line(x, y, nx, ny);
    x = nx;
    y = ny;
    travelled += step;
  
    if (depth < 3 && random() < 0.09) {
      const side = random() < 0.5 ? -1 : 1;
      bolt(g, x, y, home + side * random(0.4, 0.9), (len - travelled) * random(0.3, 0.7), w * 0.6, depth + 1);
    }
    w *= 0.997;
  }
}

function blurMap(src) {
  const out = new Float32Array(src.length);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      let sum = 0, n = 0;
      for (let j = -1; j <= 1; j++) {
        for (let i = -1; i <= 1; i++) {
          const gx = x + i, gy = y + j;
          if (gx >= 0 && gy >= 0 && gx < cols && gy < rows) {
            sum += src[gy * cols + gx];
            n++;
          }
        }
      }
      out[y * cols + x] = sum / n;
    }
  }
  return out;
}

function mapAt(x, y) {
  const cx = floor(x / CELL), cy = floor(y / CELL);
  if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) return 0;
  return gmap[cy * cols + cx];
}

function addTip(x, y, a, w, feather = false, sprout = false) {
  if (tips.length >= MAX_TIPS) return;
  tips.push({
    x, y, a, home: a, w, id: nextId++, steps: 0, grow: random(),
    feather, life: feather ? floor(random(3, 10)) : Infinity, sprout,
  });
}

function updatePeople() {
  const now = [];
  const blobs = poster.blobs;
  if (blobs && blobs.length) {
    for (const b of blobs) {
      let x = b.x <= 1.5 ? b.x * width : b.x;
      let y = b.y <= 1.5 ? b.y * height : b.y;
      if (FLIP_X) x = width - x;
      if (FLIP_Y) y = height - y;
      now.push({ x, y });
    }
  } else {
    now.push({ x: poster.position.x, y: poster.position.y });
  }
  for (const p of now) {
    let best = null, bd = (120 * U) ** 2;
    for (const o of people) {
      const d = (o.x - p.x) ** 2 + (o.y - p.y) ** 2;
      if (d < bd) { bd = d; best = o; }
    }
    p.speed = best ? lerp(best.speed, dist(p.x, p.y, best.x, best.y), 0.3) : 0;
    p.close = constrain(NEAR_IS_TOP ? 1 - p.y / height : p.y / height, 0, 1);
    if (best && dist(p.x, p.y, best.ax, best.ay) < DWELL_RADIUS * U) {
      p.ax = best.ax; p.ay = best.ay;
      p.dwell = best.dwell + deltaTime;
    } else {
      p.ax = p.x; p.ay = p.y;
      p.dwell = 0;
    }
  }
  people = now;
}

function wake() {
  idleFrames = 0;
}

function walkGrow() {
  if (sporing || returning) return;              
  for (const p of people) {
  
    const pace = constrain(p.speed / WALK_FULL, 0, 1);
    if (random() < WALK_SPROUT * pace * (0.4 + 0.6 * p.close)) {
      const b = toSheet(p.x + random(-WALK_COLUMN, WALK_COLUMN) * U, random(0.05, 0.95) * height);
      branchToward(b.x, b.y, random(2, 5) * (0.6 + 0.8 * p.close));
      wake();
    }

  
    if (p.dwell < DWELL_START) continue;
    const held = p.dwell - DWELL_START;
    const sx = p.ax, sy = EYE_Y * height;
    if (random() < min(0.6, 0.08 + held / 5000)) {
      const b = toSheet(sx, sy);
      const w = min(DWELL_MAX_W, 2 + held / 500);
      branchToward(b.x + random(-4, 4), b.y + random(-4, 4), w);
      wake();
    }
  }
}

function growMycelium() {
  if (sporing) return;
  cullDeadRoots();

  if (tips.length === 0 && segCount === 0 && !returning) idleFrames++;
  if (idleFrames > 240 || millis() - lifeStart > LIFE_TIME * 1000) {
    releaseSpores();
    return;
  }


  const lanes = people.map((p) => {
    const e = toSheet(p.x, EYE_Y * height);
    return { x: e.x, y: e.y, half: WALK_COLUMN * U * 1.5 };
  });




  const full = segCount > MAX_SEGS * 0.85;

  const ramp = lerp(GROW_START, GROW_END, Math.pow(min(1, (millis() - lifeStart) / (GROW_RAMP * 1000)), GROW_CURVE));




  const lived = (millis() - lifeStart) / 1000;
  const cycle = RETURN_AFTER + RETURN_FOR;
  const wasReturning = returning;
  returning = lived > RETURN_AFTER && lived % cycle > RETURN_AFTER;
  if (returning && !wasReturning) {
    tips = [];                                     
    gaps = [];
    retractMax = 1;
    for (let k = 0; k < segCount; k++) retractMax = max(retractMax, Math.hypot(segGX[k] - ox, segGY[k] - oy));
  }
  if (!returning && wasReturning) {
    anchors = [];
    seedOrigin();                                  
  }
  if (returning) {
  
  
    const p = ((lived % cycle) - RETURN_AFTER) / RETURN_FOR;
    const reach = retractMax * max(0, 1 - Math.pow(p / 0.7, 0.8));
    const now = millis();
    for (let k = 0; k < segCount; k++) {
      if (segDie[k] > now && Math.hypot(segGX[k] - ox, segGY[k] - oy) > reach) segDie[k] = now;
    }
    anchors = anchors.filter((an) => an.die === Infinity || Math.hypot(an.x - ox, an.y - oy) <= reach);
    return;                                        
  }
  if (!full && tips.length < 40 && anchors.length > 0 && random() < ramp / GROW_END) {
    let an = random(anchors);
    for (let k = 0; k < 3; k++) {
      const o = random(anchors);
      if (mapAt(o.x, o.y) > mapAt(an.x, an.y)) an = o;
    }
    const side = random() < 0.5 ? -1 : 1;
    if (segCount > 2000 && random() < INWARD_SHARE * 0.5) growInward(max(1.5, an.w * 0.6));
    else addTip(an.x, an.y, an.a + side * random(BRANCH_MIN, BRANCH_MAX), max(1.5, an.w * 0.6));
  }



  if (!full && gaps.length) {
    const now = millis();
    for (let born = REGROW_RATE * (ramp / GROW_END + 0.5); born > 0; born -= 1) {
      if (random() >= born || tips.length >= REGROW_TIPS) break;
      const gi = floor(random(gaps.length));
      const g = gaps[gi];
      if (now < g.at) continue;                      
      gaps[gi] = gaps[gaps.length - 1];
      gaps.pop();
    
      if (random() < INWARD_SHARE) growInward(random(2, 5));
      else branchToward(g.x, g.y, random(2, 5));
    }
  }

  for (let i = tips.length - 1; i >= 0; i--) {
    const t = tips[i];
    let lane = null;
    for (const l of lanes) if (abs(t.x - l.x) < l.half) { lane = l; break; }
    const near = lane !== null;
  
  
    const pace = GROW_SPEED * ramp * growBoost * (0.6 + 0.8 * mapAt(t.x, t.y)) * (near ? 3 : 1);
    t.grow += pace;
    const steps = floor(t.grow);
    t.grow -= steps;

    for (let s = 0; s < steps; s++) {
      if (!growTip(t, near && !t.sprout ? atan2(lane.y - t.y, lane.x - t.x) : null)) {
        tips.splice(i, 1);
        break;
      }
    }
  }
}

function growTip(t, target) {

  t.a += (noise(t.x * 0.01, t.y * 0.01, t.id * 0.37) - 0.5) * 0.35;
  let back = t.home - t.a;
  back = atan2(sin(back), cos(back));
  t.a += back * 0.025;


  const PROBE = 14;
  const mL = mapAt(t.x + cos(t.a - 0.6) * PROBE, t.y + sin(t.a - 0.6) * PROBE);
  const mR = mapAt(t.x + cos(t.a + 0.6) * PROBE, t.y + sin(t.a + 0.6) * PROBE);
  t.a += (mR - mL) * MAP_STEER;



  const own = (gx, gy) => {
    const cx = floor(gx / CELL), cy = floor(gy / CELL);
    if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) return 0;
    const o = grid[cy * cols + cx];
    return o !== 0 && o !== t.id ? 1 : 0;
  };
  const FEEL = 10;
  const oL = own(t.x + cos(t.a - 0.5) * FEEL, t.y + sin(t.a - 0.5) * FEEL);
  const oR = own(t.x + cos(t.a + 0.5) * FEEL, t.y + sin(t.a + 0.5) * FEEL);
  t.a += (oL - oR) * AVOID * 0.2;


  if (t.inward) {
    let back = atan2(oy - t.y, ox - t.x) - t.a;
    back = atan2(sin(back), cos(back));
    t.a += back * INWARD_PULL;
    if (Math.hypot(t.x - ox, t.y - oy) < 10) return false;
  } else if (!t.sprout) {
  
    let out = atan2(t.y - oy, t.x - ox) - t.a;
    out = atan2(sin(out), cos(out));
    t.a += out * RADIAL;
  }


  if (target !== null) {
    let diff = target - t.a;
    diff = atan2(sin(diff), cos(diff));
    t.a += diff * 0.06;
  }

  const step = 3;
  const nx = t.x + cos(t.a) * step;
  const ny = t.y + sin(t.a) * step;

  const cx = floor(nx / CELL), cy = floor(ny / CELL);
  if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) return false;


  const owner = grid[cy * cols + cx];
  const fused = t.steps > 10 && owner !== 0 && owner !== t.id && random() < (t.inward ? 0.05 : 0.5);

  if (!drawSegment(t.x, t.y, nx, ny, t.w, t.id)) return false;
  markGrid(nx, ny, t.w, t.id);

  t.x = nx;
  t.y = ny;
  t.steps++;
  t.w *= 0.998;
  totalSteps++;
  if (fused) return false;


  if (t.feather) return t.steps < t.life;

  if (t.steps % 8 === 0) anchors.push({ x: t.x, y: t.y, a: t.a, w: t.w, die: millis() + rootLife(t.w) });


  const here = mapAt(t.x, t.y);
  if (t.steps > 20 && here < 0.12 && random() < 0.04) return false;



  if (t.w > 1.1 && t.steps > 6 && random() < 0.03 + 0.06 * here) {
    const side = random() < 0.5 ? -1 : 1;
    addTip(t.x, t.y, t.a + side * random(BRANCH_MIN, BRANCH_MAX), t.w * 0.7, false, t.sprout);
    t.w *= 0.93;
  }


  if (t.w < 2.2 && random() < FEATHER) {
    const side = random() < 0.5 ? -1 : 1;
    addTip(t.x, t.y, t.a + side * random(0.5, 1.1), max(0.7, t.w * 0.7), true);
  }
  return t.w > 0.6;
}

function markGrid(x, y, w, id) {
  const r = max(0, floor(w / 2 / CELL));
  const cx = floor(x / CELL), cy = floor(y / CELL);
  for (let j = -r; j <= r; j++) {
    for (let i = -r; i <= r; i++) {
      const gx = cx + i, gy = cy + j;
      if (gx >= 0 && gy >= 0 && gx < cols && gy < rows) grid[gy * cols + gx] = id;
    }
  }
}

const W = { x: 0, y: 0, z: 0 };
function toWorld(x, y) {
  const fx = x - M - width / 2, fy = y - M - height / 2;
  const f = FOCAL * U;
  const rMin = f / (f + ROOM_DEPTH * U);            // the far end of the corridor

  const r = max(abs(fx) / (width / 2), abs(fy) / (height / 2), rMin);
  if (r <= R_RIM) {
    W.x = (fx / r) * ROOT_INSET;
    W.y = (fy / r) * ROOT_INSET;
    W.z = f * (1 - 1 / r);                         
  } else {
  
  
    W.x = (fx / R_RIM) * ROOT_INSET;
    W.y = (fy / R_RIM) * ROOT_INSET;
    W.z = f * (1 - 1 / R_RIM);
  }
}

function drawSegment(x0, y0, x1, y1, w, id = 0) {
  if (segCount >= MAX_SEGS) return false;
  const i = segCount * 7;
  toWorld(x0, y0);
  segs[i] = W.x; segs[i + 1] = W.y; segs[i + 2] = W.z;
  toWorld(x1, y1);
  segs[i + 3] = W.x; segs[i + 4] = W.y; segs[i + 5] = W.z;
  segs[i + 6] = w;
  segBorn[segCount] = millis();
  segDie[segCount] = millis() + rootLife(w);
  segGX[segCount] = x1; segGY[segCount] = y1;
  segId[segCount] = id;
  segSeed[segCount] = random(100000);
  segCount++;
  return true;
}

function rootLife(w) {
  return ROOT_LIFETIME * 1000 * random(0.6, 1.4) * (1 + CORD_LIFE * min(1, w / 8));
}

function cullDeadRoots() {
  const now = millis();
  if (now - lastCull < 1000) return;
  lastCull = now;
  const gone = ROOT_FADE * 1000;
  let n = 0;
  for (let k = 0; k < segCount; k++) {
    if (now > segDie[k] + gone) {                  
      if (!returning && gaps.length < 600 && random() < REGROW_SPOTS) {
        gaps.push({ x: segGX[k], y: segGY[k], at: now + REGROW_DELAY * 1000 * random(0.5, 1.5) });
      }
      continue;
    }
    if (n !== k) {
      segs.copyWithin(n * 7, k * 7, k * 7 + 7);
      segBorn[n] = segBorn[k]; segDie[n] = segDie[k];
      segGX[n] = segGX[k]; segGY[n] = segGY[k];
      segId[n] = segId[k]; segSeed[n] = segSeed[k];
    }
    n++;
  }
  if (n === segCount) return;                      
  segCount = n;
  grid.fill(0);
  for (let k = 0; k < segCount; k++) markGrid(segGX[k], segGY[k], segs[k * 7 + 6], segId[k]);
  for (const t of tips) markGrid(t.x, t.y, t.w, t.id);
  anchors = anchors.filter((an) => now < an.die);
}

function hash(n) {
  const v = Math.sin(n * 12.9898) * 43758.5453;
  return v - Math.floor(v);
}

function drawRoots() {
  const ctx = drawingContext;
  const paths = new Map();
  const cores = new Map();                         
  const wave = ROOT_BREATH * U;
  const now = millis();

  const slow = deltaTime > 1000 / TARGET_FPS * 1.15;
  perfScale = slow ? max(0.15, perfScale * 0.96) : min(1, perfScale * 1.01);
  let wanted = 0;                                  

  for (let k = 0; k < segCount; k++) {
    const i = k * 7;
  
    const z0 = segs[i + 2] + wave * sin(breathPhase * 0.7 + segs[i + 1] * 0.01);
    const z1 = segs[i + 5] + wave * sin(breathPhase * 0.7 + segs[i + 4] * 0.01);
    project(segs[i], segs[i + 1], z0);
    const x0 = P.x, y0 = P.y, s0 = P.s;
    project(segs[i + 3], segs[i + 4], z1);
    const x1 = P.x, y1 = P.y, sm = (s0 + P.s) * 0.5;

  
    const age = min(1, (now - segBorn[k]) / (CORD_TIME * 1000));
    const cord = 1 + CORD_THICKEN * age * min(1, segs[i + 6] / 6);
    const w = segs[i + 6] * cord * sm * ROOT_THICK; 
    const near = sm / zoom;                        
  
  
    const fade = constrain(1 - (now - segDie[k]) / (ROOT_FADE * 1000), 0, 1);
    if (fade <= 0) continue;
  
    const fresh = constrain(1 - (now - segBorn[k]) / (NEW_GLOW * 1000), 0, 1);
    let bright = lerp(HALL_END, 255, Math.pow(constrain(near, 0, 1), HALL_FADE));
    bright = lerp(bright, 255, fresh * 0.85) * fade;
    const shade = round((bright / 255) * (HALL_STEPS - 1));
    const size = max(0.5, POINT_SIZE * Math.sqrt(sm) * (1 + 0.6 * fresh));
    const si = min(99, round(size * 4));           
    const key = shade * 100 + si;

    let path = paths.get(key);
    if (!path) { path = new Path2D(); paths.set(key, path); }

  
    if (CORE_WIDTH > 0) {
      const cs = round(shade * CORE_BRIGHT);
      const cw = min(40, max(1, round(w * CORE_WIDTH * 2))); 
      const ck = cs * 100 + cw;
      let core = cores.get(ck);
      if (!core) { core = new Path2D(); cores.set(ck, core); }
      core.moveTo(x0, y0);
      core.lineTo(x1, y1);
    }
  
    const dx = x1 - x0, dy = y1 - y0;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    const nAll = constrain(round(w * POINT_DENSITY), 1, POINT_MAX) * Math.sqrt(fade);
    wanted += nAll;
  
  
    const n = floor(nAll * dotScale + hash(segSeed[k] + 99));
    const half = size / 2;
    for (let j = 0; j < n; j++) {
      const seed = segSeed[k] + j * 5;
      const u = hash(seed);
    
      const v = (hash(seed + 1) + hash(seed + 2) - 1) * w * POINT_SPREAD;
      path.rect(x0 + dx * u + nx * v - half, y0 + dy * u + ny * v - half, size, size);
    }
  }

  dotScale = min(MAX_DOTS / max(wanted, 1), 1) * perfScale; 

  ctx.save();
  ctx.globalAlpha = rootAlpha;
  ctx.lineCap = 'round';
  for (const [key, core] of cores) {
    const g = round((255 * floor(key / 100)) / (HALL_STEPS - 1));
    ctx.strokeStyle = `rgb(${g},${g},${g})`;
    ctx.lineWidth = (key % 100) / 2;
    ctx.stroke(core);
  }
  for (const [key, path] of paths) {
    const shade = floor(key / 100), si = key % 100;
    const g = round((255 * shade) / (HALL_STEPS - 1));
    ctx.fillStyle = `rgb(${g},${g},${g})`;
    ctx.fill(path);
  }


  for (const t of tips) {
    toWorld(t.x, t.y);
    project(W.x, W.y, W.z + wave * sin(breathPhase * 0.7 + W.y * 0.01));
  
    const tg = t.sprout ? 255 : hallShade(constrain(P.s / zoom, 0, 1));
    ctx.fillStyle = `rgb(${tg},${tg},${tg})`;
    const r = (t.feather ? 0.6 : 0.8 + t.w * 0.15) * POINT_SIZE * Math.sqrt(P.s) * (t.sprout ? 1.8 : 1);
    ctx.beginPath();
    ctx.arc(P.x, P.y, r, 0, TWO_PI);
    ctx.fill();
  }
  ctx.restore();
}

function hallShade(near) {
  return round(lerp(HALL_END, 255, Math.pow(near, HALL_FADE)));
}

// ─────────────────────────────────────────────
// SPORES — the end of a life: the roots break up into spores that drift off
// down the hall into the distance, then everything starts from the beginning
// ─────────────────────────────────────────────

function checkCrowd() {
  const now = millis();
  if (people.length >= 2) {
    loneSince = 0;
    if (!crowdSince) crowdSince = now;
    if (crowdArmed && !sporing && now - crowdSince > SECOND_HOLD) {
      releaseSpores();
      crowdArmed = false;
    }
  } else {
    crowdSince = 0;
    if (!loneSince) loneSince = now;
    if (now - loneSince > SECOND_REARM) crowdArmed = true;
  }
}

function releaseSpores() {
  sporing = true;
  sporeStart = millis();
  tips = [];
  spores = [];
  if (segCount === 0) { startMycelium(); return; }
  const n = min(SPORE_COUNT, segCount);
  for (let k = 0; k < n; k++) {
    const i = floor(random(segCount)) * 7, u = random();
    spores.push({
      x: lerp(segs[i], segs[i + 3], u),
      y: lerp(segs[i + 1], segs[i + 4], u),
      z: lerp(segs[i + 2], segs[i + 5], u),
      vx: random(-0.5, 0.5) * U, vy: random(-0.5, 0.5) * U, vz: 0,
      delay: random(ROOT_DISSOLVE),
      seed: random(1000),
      size: random(0.5, 1.3),
    });
  }
}

function drawSpores() {
  if (!sporing) return;
  const age = (millis() - sporeStart) / 1000;
  rootAlpha = max(0, 1 - age / ROOT_DISSOLVE);   
  if (age > SPORE_TIME) { startMycelium(); return; }

  const far = ROOM_DEPTH * U;
  const BANDS = 6;
  const paths = [];
  for (let b = 0; b < BANDS; b++) paths.push(new Path2D());
  for (const s of spores) {
    if (age < s.delay) continue;
    const t = age - s.delay;
    s.vx += (noise(s.seed, t * 0.6) - 0.5) * 0.8 * U - s.x * 0.0015;
    s.vy += (noise(s.seed + 50, t * 0.6) - 0.5) * 0.8 * U - s.y * 0.0015;
    s.vz -= SPORE_PULL * U * (0.5 + s.size);
    s.vx *= 0.96; s.vy *= 0.96;
    s.x += s.vx; s.y += s.vy; s.z += s.vz;
    if (s.z < -far) continue;
    project(s.x, s.y, s.z);
    const r = max(0.5, SPORE_SIZE * s.size * P.s);
    const d = constrain(-s.z / far, 0, 1);
    const a = (1 - d) * min(1, t * 3);
    const b = min(BANDS - 1, floor(a * BANDS));
    paths[b].rect(P.x - r / 2, P.y - r / 2, r, r);
  }
  const ctx = drawingContext;
  ctx.save();
  for (let b = 0; b < BANDS; b++) {
    ctx.fillStyle = `rgba(255,255,255,${(b + 0.5) / BANDS})`;
    ctx.fill(paths[b]);
  }
  ctx.restore();
}
