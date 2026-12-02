// noprotect
// ─────────────────────────────────────────────────────────────
// 몽표 夢標 · 간판 안 감정 그래픽 인터랙션 — 03 희망 (내일의 약속)
// 형태소 = 원 · 리듬 연산 = 반복 · 응용 연산 = 겹치기 · 시간 = 미래
//   · 원과 삼각형이 화면 곳곳을 천천히 떠다님 (살짝 위로 흐르는 공기)
//   · 길게 누르면 그 자리에 작은 빛이 생겨, 누르는 만큼 끝없이 커짐 (희망은 한계 없이 자라남)
//     — 오래 누르면 화면 전체가 따뜻한 빛으로 차오름
//   · 빛이 커지는 동안 일정한 숨결마다 빛의 물결이 한 겹씩 퍼져 나가며 겹침 (반복 · 겹치기)
//   · 가까이 떠다니던 원·삼각형이 하나둘 느슨하게 모여들어 서로 겹치고,
//     빛에서 작은 원이 이따금 하나씩 피어나 둥실 나옴 (반복)
//   · 손을 떼면 빛이 모인 것들을 데리고 천천히 위로 떠오르다가 (희망 = 미래)
//     위에서 옅어지고, 함께 오른 원·삼각형은 다시 자유롭게 흩어져 떠다님
// 그래픽은 일러스트에서 내보낸 PNG 그대로 사용 (새로 그리지 않음)
// 화면 비율 16:10 (와이어프레임 960×600) · p5.js 2.x용
// ─────────────────────────────────────────────────────────────

// ① 파일 — 코드에 이름을 그대로 적어야 웹 에디터가 업로드 파일과 연결함
const FILES = [
  'huimang_01.png',   // 주황 빛
  'huimang_02.png',   // 초록 삼각형
  'huimang_03.png'    // 초록 원
];

// ② 조절값
const P = {
  ratio: 16 / 10,     // 화면 비율 (와이어프레임 1330×900)
  // 떠다니는 원·삼각형
  count: 26,          // 개수
  sizeMin: 18,        // 크기 범위 (px, 960 기준)
  sizeMax: 52,
  drift: 0.35,        // 떠다니는 속도
  lift: 0.08,         // 살짝 위로 흐르는 정도
  alphaMin: 110,      // 진하기 범위 (0~255)
  alphaMax: 200,
  // 누르고 있을 때
  glowStart: 90,      // 빛 처음 크기 (px, 960 기준)
  glowGrow: 85,       // 빛이 1초에 커지는 정도 (px, 960 기준) — 한계 없이 계속 커짐
  glowAlpha: 150,     // 빛 진하기 (0~255)
  reachStart: 120,    // 모여드는 범위 처음 크기 (px, 960 기준) — 빛과 함께 계속 넓어짐
  reachGrow: 110,     // 모여드는 범위가 1초에 넓어지는 정도
  echoEvery: 1.3,     // 빛의 물결이 한 겹 퍼지는 간격 (초) — 숨결처럼 반복
  echoLife: 3.2,      // 물결 하나가 퍼지며 사라지는 시간 (초)
  echoSpread: 1.9,    // 물결이 퍼지는 크기 (빛 크기 대비 배수)
  echoAlpha: 70,      // 물결 진하기 (0~255) — 여러 겹이 겹치며 짙어짐
  gather: 0.018,      // 모여드는 부드러움 (클수록 빨리 모임)
  huddle: 0.55,       // 모여서 머무는 둘레 (빛 크기 대비) — 빛이 커지면 함께 넓어짐
  budEvery: 0.55,     // 빛에서 작은 원이 피어나는 간격 (초) — 누르는 동안 계속
  budMax: 40,         // 화면에 남아 있는 피어난 원 최대 개수 (넘으면 오래된 것부터 스르르 사라짐)
  // 손을 뗀 뒤
  rise: 0.7,          // 빛이 떠오르는 속도
  follow: 3.2,        // 모였던 것들이 빛을 따라 오르는 시간 (초)
  // 배경
  bgInner: '#F7FCF5',
  bgOuter: '#E9F5E6',
  bgGlows: 3,         // 배경에 천천히 떠도는 큰 빛 개수 (huimang_01 사용)
  bgGlowAlpha: 40     // 배경 빛 진하기 (0~255)
};

let parts = [], GLOW, TRI, CIRC, bgG, U = 1;
let floaters = [], suns = [], echoes = [], cur = null, bgLights = [];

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
  [GLOW, TRI, CIRC] = parts;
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
  const g = ctx.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0, P.bgInner); g.addColorStop(0.7, P.bgOuter); g.addColorStop(1, P.bgOuter);
  ctx.fillStyle = g; ctx.fillRect(0, 0, width, height);
  // 위쪽(미래)이 살짝 더 밝게
  const r = ctx.createRadialGradient(width / 2, 0, 10, width / 2, 0, width * 0.6);
  r.addColorStop(0, 'rgba(255,255,250,0.7)'); r.addColorStop(1, 'rgba(255,255,250,0)');
  ctx.fillStyle = r; ctx.fillRect(0, 0, width, height);
  bgLights = [];
  for (let i = 0; i < P.bgGlows; i++) {
    bgLights.push({ seed: random(1000), size: random(0.55, 0.9) * width });
  }
}

// 원·삼각형을 화면 곳곳에 흩어 놓기
function scatter() {
  floaters = [];
  for (let i = 0; i < P.count; i++) {
    const part = (i % 3 === 1) ? (TRI || CIRC) : CIRC;
    if (part) floaters.push(newFloater(part, random(width), random(height), random(P.sizeMin, P.sizeMax) * U));
  }
}
function newFloater(part, x, y, size) {
  return {
    part, x, y, size, vx: 0, vy: 0,
    ang: random(TWO_PI), spin: random(-0.003, 0.003),
    seed: random(1000), alpha: random(P.alphaMin, P.alphaMax),
    orbit: random(TWO_PI), orbitR: random(0.45, 1),   // 모였을 때 자리 (빛 둘레 어디쯤)
    owner: null, until: 0, life: 1, bud: false
  };
}

// 누르기: 그 자리에 빛이 생김
function mousePressed() {
  if (!CIRC) return;
  cur = { x: mouseX, y: mouseY, t0: millis() / 1000, held: true, age: 0, vy: 0, alpha: 1, lastBud: millis() / 1000, lastEcho: millis() / 1000, seed: random(1000) };
  suns.push(cur);
}
// 떼기: 빛이 모인 것들을 데리고 위로
function mouseReleased() {
  if (!cur) return;
  const t = millis() / 1000;
  cur.held = false; cur.vy = -P.rise * U;
  for (const f of floaters) {
    if (f.owner === cur) f.until = t + P.follow;
  }
  cur = null;
}

function draw() {
  if (bgG) image(bgG, width / 2, height / 2, width, height); else background(P.bgOuter);
  if (!CIRC) return;
  const t = millis() / 1000, dt = min(deltaTime / 1000, 0.05);

  // 배경: 큰 주황 빛이 아주 천천히 떠돎
  if (GLOW) {
    for (const L of bgLights) {
      const x = width * noise(L.seed, t * 0.02), y = height * (0.2 + 0.7 * noise(L.seed + 40, t * 0.02));
      tint(255, P.bgGlowAlpha * (0.6 + 0.4 * noise(L.seed + 80, t * 0.05)));
      drawPart(GLOW, x, y, L.size, 0);
    }
  }

  // 1) 빛: 누르는 동안 숨 쉬듯 자라고, 뗀 뒤엔 천천히 떠올라 옅어짐
  for (let i = suns.length - 1; i >= 0; i--) {
    const L = suns[i];
    if (L.held) {
      L.age += dt;                                              // 누른 시간만큼 계속 자람 (한계 없음)
      L.x = lerp(L.x, mouseX, 0.05); L.y = lerp(L.y, mouseY, 0.05);
      // 숨결마다 빛의 물결이 한 겹씩 퍼져 나감
      if (t - L.lastEcho > P.echoEvery) { L.lastEcho = t; echoes.push({ L, x: L.x, y: L.y, size: glowSize(L), t0: t }); }
      // 이따금 작은 원이 하나씩 피어남
      if (t - L.lastBud > P.budEvery * random(0.7, 1.4) && L.age > 0.4) {
        L.lastBud = t;
        const b = newFloater(CIRC, L.x, L.y, random(P.sizeMin * 0.6, P.sizeMax * 0.7) * U);
        const a = random(TWO_PI);
        b.vx = cos(a) * 0.8 * U; b.vy = sin(a) * 0.8 * U - 0.3 * U;
        b.owner = L; b.bud = true; b.alpha = 0; b.grow = 0;
        floaters.push(b);
      }
    } else {
      L.y += L.vy; L.vy = lerp(L.vy, -P.rise * U * 1.3, 0.01);
      L.x += (noise(L.seed, t * 0.3) - 0.5) * 1.2 * U;
      if (L.y < height * 0.35 || glowSize(L) > width) L.alpha -= 0.008;   // 위로 갈수록 옅어짐
      if (L.alpha <= 0 || L.y < -200 * U) { suns.splice(i, 1); continue; }
    }
  }

  // 빛의 물결: 퍼지면서 옅어지고, 여러 겹이 겹쳐 따뜻하게 쌓임
  if (GLOW) {
    for (let i = echoes.length - 1; i >= 0; i--) {
      const e = echoes[i], k = (t - e.t0) / P.echoLife;
      if (k >= 1) { echoes.splice(i, 1); continue; }
      const ease = 1 - (1 - k) ** 2;
      const alive = suns.includes(e.L);
      const lx = alive ? e.L.x : e.x, ly = alive ? e.L.y : e.y;
      tint(255, P.echoAlpha * (1 - k) * (alive ? e.L.alpha : 1));
      drawPart(GLOW, lx, ly, e.size * (1 + (P.echoSpread - 1) * ease), 0);
    }
  }
  // 빛은 원·삼각형 뒤에 은은하게 번짐 (모인 것들이 빛 위에 겹쳐 보이게)
  if (GLOW) {
    for (const L of suns) {
      const size = glowSize(L) * (1 + sin(t * 1.8 + L.seed) * 0.05);
      tint(255, P.glowAlpha * L.alpha * min(1, 0.4 + L.age * 0.4));
      drawPart(GLOW, L.x, L.y, size, 0);
    }
  }

  // 2) 원·삼각형
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i];
    // 기본: 바람에 실린 듯 천천히 떠다님 + 살짝 위로
    const a = noise(f.seed, t * 0.05) * TWO_PI * 2;
    let tx = cos(a) * P.drift * U, ty = sin(a) * P.drift * U - P.lift * U;
    let ease = 0.02;

    // 누르는 중인 빛 가까이에 있으면 느슨하게 모여듦
    if (cur && f.owner !== cur) {
      const reach = (P.reachStart + P.reachGrow * cur.age) * U;
      if (dist(f.x, f.y, cur.x, cur.y) < reach) f.owner = cur;
    }
    const L = f.owner;
    if (L && suns.includes(L) && (L.held || t < f.until)) {
      // 빛 둘레의 제자리(조금씩 일렁임)로 천천히 다가감 → 서로 자연스럽게 겹침
      const rr = glowSize(L) * P.huddle * f.orbitR;
      const oa = f.orbit + t * 0.15 + sin(t * 0.7 + f.seed) * 0.3;
      const gx = L.x + cos(oa) * rr, gy = L.y + sin(oa) * rr * 0.8;
      tx = (gx - f.x) * P.gather * 3; ty = (gy - f.y) * P.gather * 3;
      ease = P.gather * 2.5;
    } else if (L) {
      f.owner = null;                                            // 다시 자유롭게
    }
    f.vx = lerp(f.vx, tx, ease); f.vy = lerp(f.vy, ty, ease);
    f.x += f.vx; f.y += f.vy;
    f.ang += f.spin;

    // 피어난 작은 원: 천천히 나타남, 너무 많아지면 오래된 것부터 스르르 사라짐
    if (f.bud) f.alpha = min(f.alpha + 2.5, 170);
    if (f.dying) { f.life -= 0.01; if (f.life <= 0) { floaters.splice(i, 1); continue; } }

    // 화면 밖으로 나가면 반대편에서 다시 (위로 흐르므로 위 → 아래)
    const m = f.size;
    if (!f.owner) {
      if (f.y < -m) f.y = height + m; else if (f.y > height + m) f.y = -m;
      if (f.x < -m) f.x = width + m; else if (f.x > width + m) f.x = -m;
    }

    tint(255, f.alpha * f.life);
    drawPart(f.part, f.x, f.y, f.size, f.ang);
  }
  // 피어난 원이 쌓이면 오래된 것부터 정리
  const buds = floaters.filter(f => f.bud && !f.dying);
  if (buds.length > P.budMax) buds[0].dying = true;

  noTint();
}

// 빛 크기: 누른 시간에 비례해 계속 커짐
function glowSize(L) { return (P.glowStart + P.glowGrow * L.age) * U; }

function drawPart(p, x, y, size, ang) {
  if (!p) return;
  const w = size, h = size * p.sh / p.sw;
  push();
  translate(x, y);
  rotate(ang);
  image(p.img, 0, 0, w, h, p.sx, p.sy, p.sw, p.sh);
  pop();
}

function keyPressed() {
  if (key === 's' || key === 'S') {
    saveCanvas('몽표_희망', 'png');
  }
}

function windowResized() {
  const [w, h] = fitSize();
  resizeCanvas(w, h);
  U = width / 960;
  makeBackground();
  scatter();
  suns = []; echoes = []; cur = null;
}
