// noprotect
// ─────────────────────────────────────────────────────────────
// 몽표 夢標 · 간판 안 감정 그래픽 인터랙션 — 07 그리움 (가장 기다리는 사람)
// 형태소 = 비정형 · 리듬 연산 = 흐리게 · 응용 연산 = 겹치기 · 시간 = 과거
//   · 흐릿한 빛 방울들이 아주 천천히 왼쪽(지나간 쪽)으로 흘러감
//   · 커서가 지나간 자리에는 방울의 잔상이 겹겹이 남아, 번지며 옅어지고 과거 쪽으로 흘러감
//     — 같은 자리를 여러 번 지나면 겹친 만큼 진하게 오래 남음 (자주 떠올린 기억)
//   · 한 자리에 가만히 머물러 기다리면, 흩어져 있던 진한 파란 방울들이
//     여러 겹으로 어긋나 흐릿하게 모여들었다가 기다릴수록 하나로 포개지며 또렷해짐
//   · 다시 움직이면 그 기억은 붙잡히지 않고 흐려지며 왼쪽으로 멀어져 감
// 그래픽은 일러스트에서 내보낸 PNG 그대로 사용 (새로 그리지 않음)
// 화면 비율 16:10 (와이어프레임 960×600) · p5.js 2.x용
// ─────────────────────────────────────────────────────────────

// ① 파일 — 코드에 이름을 그대로 적어야 웹 에디터가 업로드 파일과 연결함
const FILES = [
  'geurium_01.png',   // 보랏빛 방울
  'geurium_02.png',   // 하늘빛 방울
  'geurium_03.png',   // 큰 옅은 방울
  'geurium_04.png',   // 작은 보랏빛 방울
  'geurium_06.png',   // 진한 파란 방울 (비정형 조각의 진한 파랑으로 만든 방울)
  'geurium_sign.png'  // 원래 그리움 간판 그래픽 (memSign: true 일 때만 사용)
];

// ② 조절값
const P = {
  ratio: 16 / 10,     // 화면 비율 (와이어프레임 1330×900)
  // 흘러가는 방울 · 조각
  orbs: 11,           // 빛 방울 개수
  orbMin: 110,        // 방울 크기 범위 (px, 960 기준)
  orbMax: 380,
  deep: 4,            // 진한 파란 방울 개수
  deepMin: 120,
  deepMax: 240,
  flow: 0.16,         // 왼쪽(과거)으로 흘러가는 속도
  // 커서 잔상
  trailGap: 24,       // 이만큼 움직일 때마다 잔상 하나 (px, 960 기준)
  trailLife: 5.5,     // 잔상이 사라지기까지 (초)
  trailAlpha: 95,     // 잔상 진하기 (0~255) — 겹칠수록 짙어짐
  trailSpread: 1.8,   // 사라지며 번지는 크기 (처음 대비 배수)
  trailMax: 160,      // 화면에 남는 잔상 최대 개수
  // 기다리면 떠오르는 기억
  waitStart: 0.6,     // 이만큼 가만히 있으면 떠오르기 시작 (초)
  waitFull: 4.5,      // 이만큼 기다리면 가장 또렷해짐 (초)
  memSign: false,     // true면 원래 간판 그래픽이 떠오름 / false면 진한 파란 방울들이 모여 포개짐
  memSize: 300,       // 떠오르는 기억 크기 (px, 960 기준)
  memGhost: 34,       // 처음에 여러 겹으로 어긋난 정도 (px, 960 기준)
  memAlpha: 190,      // 가장 또렷할 때 진하기 (0~255)
  memFade: 0.0035,    // 움직인 뒤 기억이 옅어지는 속도 (프레임당)
  // 배경
  bgInner: '#F6F8FD',
  bgOuter: '#E8EDF8'
};

let parts = [], ORBS = [], DEEP = null, SIGN = null, bgG, U = 1;
let drifters = [], trail = [], memories = [];
let lastX = -1, lastY = -1, still = 0, curMem = null, pmx = 0, pmy = 0;

async function setup() {
  const [w, h] = fitSize();
  createCanvas(w, h);
  pixelDensity(1);   // 웹사이트: 고해상도 화면에서도 가볍게
  U = width / 960;
  imageMode(CENTER);
  const results = await Promise.allSettled(FILES.map(n => loadImage(n)));
  results.forEach((r, k) => {
    if (r.status === 'fulfilled') parts[k] = makePart(r.value);
    else console.log('불러오지 못한 파일: ' + FILES[k]);
  });
  ORBS = parts.slice(0, 4).filter(Boolean);
  DEEP = parts[4];
  SIGN = parts[5];
  makeBackground();
  scatter();
}

// 웹사이트에서는 간판 안 화면 전체를 채움 (p5 에디터에서는 16:10으로 맞췄던 부분)
function fitSize() {
  return [Math.floor(windowWidth), Math.floor(windowHeight)];
}

// 레이어에서 실제로 그려진 부분만 잘라 쓰기 위해 범위(bbox)를 계산 (설렘과 같은 방식)
function makePart(img) {
  const src = img.canvas || img.elt || img;
  const sw = 160, sh = Math.max(1, Math.round(160 * img.height / img.width));
  const c = document.createElement('canvas');
  c.width = sw; c.height = sh;
  const ctx = c.getContext('2d');
  ctx.drawImage(src, 0, 0, sw, sh);
  let x0 = 0, y0 = 0, x1 = sw, y1 = sh;
  try {
    const d = ctx.getImageData(0, 0, sw, sh).data;
    x0 = sw; y0 = sh; x1 = 0; y1 = 0;
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        if (d[(y * sw + x) * 4 + 3] > 12) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
      }
    }
    if (x1 <= x0) { x0 = 0; y0 = 0; x1 = sw; y1 = sh; }
  } catch (e) {
    // 픽셀을 읽을 수 없으면 레이어 전체를 사용
  }
  const fx = img.width / sw, fy = img.height / sh;
  return { img, sx: x0 * fx, sy: y0 * fy, sw: (x1 - x0 + 1) * fx, sh: (y1 - y0 + 1) * fy };
}

function makeBackground() {
  bgG = createGraphics(width, height);
  const ctx = bgG.drawingContext;
  const g = ctx.createRadialGradient(width * 0.55, height * 0.45, 10, width / 2, height / 2, max(width, height) * 0.75);
  g.addColorStop(0, P.bgInner); g.addColorStop(1, P.bgOuter);
  ctx.fillStyle = g; ctx.fillRect(0, 0, width, height);
}

// 흘러가는 방울 · 조각 흩어 놓기
function scatter() {
  drifters = []; trail = []; memories = []; curMem = null;
  for (let i = 0; i < P.orbs; i++) {
    if (!ORBS.length) break;
    drifters.push(newDrifter(ORBS[i % ORBS.length], random(P.orbMin, P.orbMax) * U, random(-0.2, 1.1) * width));
  }
  for (let i = 0; i < P.deep; i++) {
    if (!DEEP) break;
    drifters.push(newDrifter(DEEP, random(P.deepMin, P.deepMax) * U, random(-0.2, 1.1) * width));
  }
  drifters.sort((a, b) => b.size - a.size);   // 큰 것이 뒤로
}
function newDrifter(part, size, x) {
  return {
    part, size, x, y: random(height * 0.08, height * 0.92),
    speed: random(0.6, 1.4), seed: random(1000),
    ang: random(TWO_PI),
    alpha: part === DEEP ? random(90, 150) : random(120, 210)
  };
}

function draw() {
  if (bgG) image(bgG, width / 2, height / 2, width, height); else background(P.bgOuter);
  if (!ORBS.length && !DEEP) return;
  const t = millis() / 1000, dt = min(deltaTime / 1000, 0.05);
  const mIn = mouseX > 0 && mouseX < width && mouseY > 0 && mouseY < height;
  const mv = dist(mouseX, mouseY, pmx, pmy);
  pmx = mouseX; pmy = mouseY;

  // 1) 흘러가는 방울 · 조각 (왼쪽 = 지나간 쪽으로)
  for (const d of drifters) {
    d.x -= P.flow * U * d.speed;
    d.y += sin(t * 0.25 + d.seed) * 0.12 * U;
    if (d.x < -d.size) { d.x = width + d.size; d.y = random(height * 0.08, height * 0.92); }
    tint(255, d.alpha * (0.75 + 0.25 * sin(t * 0.4 + d.seed)));   // 숨 쉬듯 옅어졌다 짙어짐
    drawPart(d.part, d.x, d.y, d.size, d.ang, 1);
  }

  // 2) 커서 잔상: 지나간 자리에 겹겹이 남아 번지며 과거로 흘러감
  if (mIn) {
    if (lastX < 0) { lastX = mouseX; lastY = mouseY; }
    const gap = dist(mouseX, mouseY, lastX, lastY);
    if (gap > P.trailGap * U) {
      const useDeep = DEEP && random() < 0.45;
      trail.push({
        part: useDeep ? DEEP : random(ORBS), x: mouseX, y: mouseY,
        size: (useDeep ? random(70, 130) : random(50, 100)) * U,
        ang: random(TWO_PI), born: t
      });
      lastX = mouseX; lastY = mouseY;
      while (trail.length > P.trailMax) {
        trail.shift();
      }
    }
  } else {
    lastX = -1;
  }
  for (let i = trail.length - 1; i >= 0; i--) {
    const e = trail[i], k = (t - e.born) / P.trailLife;
    if (k >= 1) { trail.splice(i, 1); continue; }
    e.x -= P.flow * U * 1.6;
    const fade = k < 0.08 ? k / 0.08 : 1 - (k - 0.08) / 0.92;        // 스르르 나타났다 천천히 사라짐
    tint(255, P.trailAlpha * fade * fade);
    drawPart(e.part, e.x, e.y + sin(t * 0.6 + e.born) * 3 * U, e.size * (1 + (P.trailSpread - 1) * k), e.ang, 1);
  }

  // 3) 기다리면 떠오르는 기억
  if (mIn && mv < 1.2 * U) still += dt; else still = 0;
  if (still > P.waitStart && (P.memSign ? SIGN : DEEP)) {
    if (!curMem) { curMem = { x: mouseX, y: mouseY, v: 0, leaving: false, seed: random(1000) }; memories.push(curMem); }
    const target = constrain((still - P.waitStart) / (P.waitFull - P.waitStart), 0, 1);
    curMem.v = lerp(curMem.v, target, 0.03);
  } else if (curMem && still === 0) {
    curMem.leaving = true; curMem = null;           // 움직이면 붙잡히지 않고 멀어져 감
  }
  for (let i = memories.length - 1; i >= 0; i--) {
    const m = memories[i];
    if (m.leaving) {
      m.v -= P.memFade;
      m.x -= P.flow * U * 2.2;
      if (m.v <= 0) { memories.splice(i, 1); continue; }
    }
    drawMemory(m, t);
  }
  noTint();
}

// 기억: 처음엔 여러 겹으로 어긋나 흐릿하고, 기다릴수록 하나로 모여 또렷해짐 (흐리게 · 겹치기)
function drawMemory(m, t) {
  const v = m.v * m.v * (3 - 2 * m.v);
  if (!P.memSign) { drawOrbMemory(m, v, t); return; }
  const spread = P.memGhost * U * (1 - v) + 4 * U;
  const size = P.memSize * U * (1.15 - 0.15 * v);
  const ghosts = 5;
  for (let g = 0; g < ghosts; g++) {
    const a = g / ghosts * TWO_PI + t * 0.15 + m.seed;
    tint(255, P.memAlpha * v * 0.28);
    drawPart(SIGN, m.x + cos(a) * spread, m.y + sin(a) * spread * 0.8, size * (1 + (1 - v) * 0.06 * g), sin(t * 0.2 + g) * 0.04 * (1 - v), 1);
  }
  tint(255, P.memAlpha * v * v * 0.6);
  drawPart(SIGN, m.x, m.y, size, 0, 1);
}

// 기억 (방울): 진한 파란 방울과 빛 방울들이 멀리서 어긋나 모여들어, 기다릴수록 한 자리에 포개짐
function drawOrbMemory(m, v, t) {
  if (!m.bits) {
    m.bits = [];
    for (let i = 0; i < 7; i++) {
      m.bits.push({ part: i % 2 === 0 ? DEEP : random(ORBS), a: random(TWO_PI), far: random(0.7, 1.3), near: random(0.05, 0.28), s: random(0.45, 1), w: random(0.2, 0.5) });
    }
  }
  const R = P.memSize * U;
  for (const b of m.bits) {
    const r = R * lerp(b.far, b.near, v) * (1 + sin(t * b.w + b.a) * 0.06);
    const a = b.a + t * 0.05 * (1 - v);
    tint(255, P.memAlpha * (0.15 + 0.85 * v) * v);
    drawPart(b.part || DEEP, m.x + cos(a) * r, m.y + sin(a) * r * 0.8, R * b.s * (1.25 - 0.35 * v), 0, 1);
  }
  // 가운데 가장 진한 방울: 다 기다렸을 때 또렷하게
  tint(255, P.memAlpha * v * v);
  drawPart(DEEP, m.x, m.y, R * 0.8, 0, 1);
}

function drawPart(p, x, y, size, ang, s) {
  if (!p) return;
  const k = size / max(p.sw, p.sh), w = p.sw * k * s, h = p.sh * k * s;   // size = 그래픽의 긴 쪽 길이
  push();
  translate(x, y);
  rotate(ang);
  image(p.img, 0, 0, w, h, p.sx, p.sy, p.sw, p.sh);
  pop();
}

function keyPressed() {
  if (key === 's' || key === 'S') {
    saveCanvas('몽표_그리움', 'png');
  }
}

function windowResized() {
  const [w, h] = fitSize();
  resizeCanvas(w, h);
  U = width / 960;
  makeBackground();
  scatter();
}
